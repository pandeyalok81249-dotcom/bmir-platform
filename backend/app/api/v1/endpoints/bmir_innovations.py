import mimetypes
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_bmir_user, get_optional_bmir_user, require_bmir_role
from app.core.database import get_db
from app.models.bmir import BMIRUser, Innovation, PatentRecord, FeasibilityEvaluation, InnovationRoadmap, AuditLog
from app.services.storage_service import StorageService

router = APIRouter(prefix="/bmir/innovations", tags=["bmir-innovations"])
storage_service = StorageService()

ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_DOC_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

EDITOR_ROLES = {"super_admin", "founder", "research_admin"}


def _is_editor(user: Optional[BMIRUser]) -> bool:
    return bool(user and user.role in EDITOR_ROLES)


def _validate_upload_bytes(ext: str, content: bytes) -> None:
    if len(content) == 0 or len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File must be between 1 byte and 10 MB.")
    if ext == ".png" and not content.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=400, detail="Invalid PNG file signature.")
    if ext in {".jpg", ".jpeg"} and not content.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=400, detail="Invalid JPEG file signature.")
    if ext == ".webp" and not (content[:4] == b"RIFF" and content[8:12] == b"WEBP"):
        raise HTTPException(status_code=400, detail="Invalid WEBP file signature.")
    if ext == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file signature.")
    if ext == ".docx" and not content.startswith(b"PK\x03\x04"):
        raise HTTPException(status_code=400, detail="Invalid DOCX archive signature.")
    if ext in {".txt", ".md"}:
        try:
            content.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(status_code=400, detail="Text or Markdown upload must be valid UTF-8.")


class InnovationCreateUpdate(BaseModel):
    project_code: str
    title: str
    title_hi: Optional[str] = None
    domain: str
    summary: str
    summary_hi: Optional[str] = None
    problem_statement: str
    problem_statement_hi: Optional[str] = None
    proposed_solution: str
    proposed_solution_hi: Optional[str] = None
    technical_description: Optional[str] = None
    technical_description_hi: Optional[str] = None
    development_stage: str = "Concept"
    prototype_status: str = "Unverified Concept"
    validation_required: Optional[str] = None
    validation_required_hi: Optional[str] = None
    collaboration_sought: Optional[str] = None
    collaboration_sought_hi: Optional[str] = None
    patent_application_no: Optional[str] = None
    patent_status: str = "Not filed / unverified"
    co_inventors: Optional[str] = None
    verification_status: Optional[str] = None
    is_published: bool = True
    is_confidential: bool = False
    research_domain: Optional[str] = None
    visual_url: Optional[str] = None
    visual_caption: Optional[str] = None
    key_features: Optional[List[str]] = None
    scientific_significance: Optional[str] = None
    industrial_applications: Optional[str] = None
    social_economic_impact: Optional[str] = None
    patent_dossier_summary: Optional[str] = None
    future_development: Optional[str] = None


class InnovationPartialUpdate(BaseModel):
    project_code: Optional[str] = None
    title: Optional[str] = None
    title_hi: Optional[str] = None
    domain: Optional[str] = None
    summary: Optional[str] = None
    summary_hi: Optional[str] = None
    problem_statement: Optional[str] = None
    problem_statement_hi: Optional[str] = None
    proposed_solution: Optional[str] = None
    proposed_solution_hi: Optional[str] = None
    technical_description: Optional[str] = None
    technical_description_hi: Optional[str] = None
    development_stage: Optional[str] = None
    prototype_status: Optional[str] = None
    validation_required: Optional[str] = None
    validation_required_hi: Optional[str] = None
    collaboration_sought: Optional[str] = None
    collaboration_sought_hi: Optional[str] = None
    patent_application_no: Optional[str] = None
    patent_status: Optional[str] = None
    co_inventors: Optional[str] = None
    verification_status: Optional[str] = None
    is_published: Optional[bool] = None
    is_confidential: Optional[bool] = None
    research_domain: Optional[str] = None
    visual_url: Optional[str] = None
    visual_caption: Optional[str] = None
    key_features: Optional[List[str]] = None
    scientific_significance: Optional[str] = None
    industrial_applications: Optional[str] = None
    social_economic_impact: Optional[str] = None
    patent_dossier_summary: Optional[str] = None
    future_development: Optional[str] = None
    save_mode: Optional[str] = "publish"  # "draft" | "publish"
    version_note: Optional[str] = None


METADATA_DOSSIER_KEYS = (
    "key_features",
    "research_domain",
    "scientific_significance",
    "industrial_applications",
    "social_economic_impact",
    "patent_dossier_summary",
    "future_development",
    "visual_url",
    "visual_caption",
)

SNAPSHOT_COLUMN_KEYS = (
    "title",
    "domain",
    "summary",
    "problem_statement",
    "proposed_solution",
    "technical_description",
    "development_stage",
    "prototype_status",
    "validation_required",
    "collaboration_sought",
    "patent_application_no",
    "patent_status",
    "co_inventors",
    "verification_status",
    "is_published",
)


def _capture_snapshot(inv: Innovation, meta: Dict[str, Any]) -> Dict[str, Any]:
    snap: Dict[str, Any] = {k: getattr(inv, k, None) for k in SNAPSHOT_COLUMN_KEYS}
    for m_key in METADATA_DOSSIER_KEYS:
        snap[m_key] = meta.get(m_key)
    snap["attachments"] = list(meta.get("attachments") or [])
    return snap


def serialize_innovation(
    inv: Innovation,
    include_relations: bool = False,
    include_admin_cms: bool = False,
) -> Dict[str, Any]:
    """Serializes an Innovation row together with its structured research dossier metadata."""
    raw_meta = dict(inv.metadata_json or {})
    # Strip internal draft/history blobs from public metadata payload
    public_meta = {
        k: v
        for k, v in raw_meta.items()
        if include_admin_cms or k not in ("draft_revision", "version_history")
    }
    data: Dict[str, Any] = {
        "id": inv.id,
        "project_code": inv.project_code,
        "title": inv.title,
        "title_hi": inv.title_hi,
        "domain": inv.domain,
        "research_domain": raw_meta.get("research_domain"),
        "summary": inv.summary,
        "summary_hi": inv.summary_hi,
        "problem_statement": inv.problem_statement,
        "problem_statement_hi": inv.problem_statement_hi,
        "proposed_solution": inv.proposed_solution,
        "proposed_solution_hi": inv.proposed_solution_hi,
        "technical_description": inv.technical_description,
        "technical_description_hi": inv.technical_description_hi,
        "development_stage": inv.development_stage,
        "prototype_status": inv.prototype_status,
        "validation_required": inv.validation_required,
        "validation_required_hi": inv.validation_required_hi,
        "collaboration_sought": inv.collaboration_sought,
        "collaboration_sought_hi": inv.collaboration_sought_hi,
        "patent_application_no": inv.patent_application_no,
        "patent_status": inv.patent_status,
        "co_inventors": inv.co_inventors,
        "is_published": inv.is_published,
        "is_confidential": inv.is_confidential,
        "verification_status": inv.verification_status,
        "key_features": raw_meta.get("key_features") or [],
        "scientific_significance": raw_meta.get("scientific_significance"),
        "industrial_applications": raw_meta.get("industrial_applications"),
        "social_economic_impact": raw_meta.get("social_economic_impact"),
        "patent_dossier_summary": raw_meta.get("patent_dossier_summary"),
        "future_development": raw_meta.get("future_development"),
        "visual_url": raw_meta.get("visual_url"),
        "visual_caption": raw_meta.get("visual_caption"),
        "attachments": raw_meta.get("attachments") or [],
        "draft_revision": raw_meta.get("draft_revision") if include_admin_cms else None,
        "version_history": raw_meta.get("version_history") or [] if include_admin_cms else [],
        "last_edited_by": raw_meta.get("last_edited_by"),
        "last_edited_at": raw_meta.get("last_edited_at"),
        "metadata_json": public_meta,
        "created_at": inv.created_at.isoformat() if inv.created_at else None,
        "updated_at": inv.updated_at.isoformat() if inv.updated_at else None,
    }
    if include_relations:
        data["patent_records"] = [
            {
                "id": p.id,
                "title": p.title,
                "application_number": p.application_number,
                "provisional_application_number": p.provisional_application_number,
                "filing_date": p.filing_date,
                "publication_date": p.publication_date,
                "journal_issue": p.journal_issue,
                "journal_page": p.journal_page,
                "patent_type": p.patent_type,
                "legal_status": p.legal_status,
                "verification_notes": p.verification_notes,
            }
            for p in inv.patent_records
        ]
        data["feasibility_evaluations"] = [
            {
                "id": f.id,
                "title": f.title,
                "overall_score": f.overall_score,
                "scientific_feasibility": f.scientific_feasibility,
                "engineering_feasibility": f.engineering_feasibility,
                "material_availability": f.material_availability,
                "manufacturing_readiness": f.manufacturing_readiness,
                "energy_efficiency": f.energy_efficiency,
                "economic_viability": f.economic_viability,
                "environmental_impact": f.environmental_impact,
                "safety_compliance": f.safety_compliance,
                "confidence_level": f.confidence_level,
                "limitations_and_risks": f.limitations_and_risks,
            }
            for f in inv.feasibility_evaluations
        ]
        data["roadmaps"] = [
            {
                "id": r.id,
                "title": r.title,
                "phases": r.phases_json,
                "estimated_timeline_months": r.estimated_timeline_months,
                "status": r.status,
            }
            for r in inv.roadmaps
        ]
    return data


@router.get("")
async def list_innovations(
    q: Optional[str] = Query(None, description="Search keyword in title, summary, or problem"),
    domain: Optional[str] = Query(None, description="Filter by research domain"),
    stage: Optional[str] = Query(None, description="Filter by development stage"),
    patent_status: Optional[str] = Query(None, description="Filter by patent status"),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[BMIRUser] = Depends(get_optional_bmir_user),
):
    stmt = select(Innovation)

    # If unauthenticated or regular viewer, only show non-confidential published innovations
    if not current_user or current_user.role in ["viewer", "external_collaborator"]:
        stmt = stmt.where(Innovation.is_confidential == False, Innovation.is_published == True)

    if domain:
        stmt = stmt.where(func.lower(Innovation.domain) == domain.lower())

    if stage:
        stmt = stmt.where(func.lower(Innovation.development_stage) == stage.lower())

    if patent_status:
        stmt = stmt.where(Innovation.patent_status.ilike(f"%{patent_status}%"))

    if q:
        search_pattern = f"%{q.lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Innovation.title).like(search_pattern),
                func.lower(Innovation.summary).like(search_pattern),
                func.lower(Innovation.problem_statement).like(search_pattern),
                func.lower(Innovation.project_code).like(search_pattern),
                func.lower(Innovation.domain).like(search_pattern),
            )
        )

    stmt = stmt.order_by(Innovation.project_code.asc())
    result = await db.execute(stmt)
    items = result.scalars().all()

    is_editor = _is_editor(current_user)
    return [serialize_innovation(inv, include_relations=False, include_admin_cms=is_editor) for inv in items]


@router.get("/domains/list")
async def get_domains_summary(db: AsyncSession = Depends(get_db)):
    stmt = (
        select(Innovation.domain, func.count(Innovation.id))
        .where(Innovation.is_published == True)
        .group_by(Innovation.domain)
    )
    result = await db.execute(stmt)
    rows = result.all()
    return [{"domain": r[0], "count": r[1]} for r in rows]


@router.get("/media/{inv_id}/{file_id}")
async def serve_innovation_attachment(
    inv_id: str,
    file_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[BMIRUser] = Depends(get_optional_bmir_user),
):
    """Serves an uploaded image or research document attachment associated with an innovation."""
    stmt = select(Innovation).where(or_(Innovation.id == inv_id, Innovation.project_code == inv_id))
    inv = (await db.execute(stmt)).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")
    if inv.is_confidential and not _is_editor(current_user):
        raise HTTPException(status_code=403, detail="Access to confidential attachment restricted")

    attachments = list((inv.metadata_json or {}).get("attachments") or [])
    att = next((a for a in attachments if a.get("id") == file_id), None)
    if not att or not att.get("storage_key"):
        raise HTTPException(status_code=404, detail="Attachment not found")

    file_bytes = storage_service.read_file(att["storage_key"])
    if file_bytes is None:
        raise HTTPException(status_code=404, detail="Attachment file missing on disk")

    media_type = att.get("content_type") or mimetypes.guess_type(att.get("filename", ""))[0] or "application/octet-stream"
    headers = {}
    if att.get("kind") != "image":
        headers["Content-Disposition"] = f'inline; filename="{att.get("filename", "document")}"'
    return Response(content=file_bytes, media_type=media_type, headers=headers)


@router.get("/{id}")
async def get_innovation_detail(
    id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[BMIRUser] = Depends(get_optional_bmir_user),
):
    stmt = (
        select(Innovation)
        .options(
            selectinload(Innovation.patent_records),
            selectinload(Innovation.feasibility_evaluations),
            selectinload(Innovation.roadmaps),
        )
        .where(or_(Innovation.id == id, Innovation.project_code == id))
    )
    result = await db.execute(stmt)
    inv = result.scalar_one_or_none()

    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")

    if inv.is_confidential and (not current_user or current_user.role in ["viewer", "external_collaborator"]):
        raise HTTPException(status_code=403, detail="Access to confidential innovation restricted")

    return serialize_innovation(inv, include_relations=True, include_admin_cms=_is_editor(current_user))


def _apply_dossier_payload(
    target_meta: Optional[Dict[str, Any]],
    payload_dict: Dict[str, Any],
    editor_name: str,
    mark_admin_edited: bool,
) -> Dict[str, Any]:
    """Extracts structured dossier keys into a fresh metadata_json dictionary."""
    meta = dict(target_meta or {})
    for m_key in METADATA_DOSSIER_KEYS:
        if m_key in payload_dict and payload_dict[m_key] is not None:
            meta[m_key] = payload_dict.pop(m_key)
        else:
            payload_dict.pop(m_key, None)
    meta["content_version"] = meta.get("content_version") or "2.1"
    if mark_admin_edited:
        meta["admin_edited"] = True
        meta["last_edited_by"] = editor_name
        meta["last_edited_at"] = datetime.now(timezone.utc).isoformat()
    return meta


@router.post("", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin", "research_scientist"]))])
async def create_innovation(
    payload: InnovationCreateUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: BMIRUser = Depends(get_current_bmir_user),
):
    data = payload.model_dump()
    meta = _apply_dossier_payload(None, data, current_user.full_name, mark_admin_edited=True)
    data["metadata_json"] = meta
    if not data.get("verification_status"):
        data["verification_status"] = "Draft"

    inv = Innovation(**data)
    db.add(inv)
    await db.flush()

    log = AuditLog(
        user_id=current_user.id,
        action="CREATE_INNOVATION",
        resource_type="Innovation",
        resource_id=inv.id,
        details={"code": inv.project_code, "title": inv.title},
    )
    db.add(log)
    await db.commit()
    return {"id": inv.id, "project_code": inv.project_code, "message": "Innovation created successfully"}


@router.put("/{id}", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin"]))])
@router.patch("/{id}", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin"]))])
async def update_innovation(
    id: str,
    payload: InnovationPartialUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: BMIRUser = Depends(get_current_bmir_user),
):
    stmt = (
        select(Innovation)
        .options(
            selectinload(Innovation.patent_records),
            selectinload(Innovation.feasibility_evaluations),
            selectinload(Innovation.roadmaps),
        )
        .where(or_(Innovation.id == id, Innovation.project_code == id))
    )
    result = await db.execute(stmt)
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")

    raw_update = payload.model_dump(exclude_unset=True)
    save_mode = (raw_update.pop("save_mode", None) or "publish").lower()
    version_note = raw_update.pop("version_note", None)
    now_iso = datetime.now(timezone.utc).isoformat()
    meta = dict(inv.metadata_json or {})

    if save_mode == "draft":
        # Store draft changes cleanly without overwriting live published columns
        meta["draft_revision"] = {
            "data": raw_update,
            "saved_by": current_user.full_name,
            "saved_at": now_iso,
        }
        inv.metadata_json = meta
        log = AuditLog(
            user_id=current_user.id,
            action="SAVE_INNOVATION_DRAFT",
            resource_type="Innovation",
            resource_id=inv.id,
            details={"title": inv.title, "project_code": inv.project_code, "editor": current_user.email},
        )
        db.add(log)
        await db.commit()
        await db.refresh(inv)
        return {
            "message": "Draft revision saved permanently without altering live published view.",
            "id": inv.id,
            "save_mode": "draft",
            "innovation": serialize_innovation(inv, include_relations=True, include_admin_cms=True),
        }

    # Publish workflow: archive current published state into version_history before applying changes
    history = list(meta.get("version_history") or [])
    history.append(
        {
            "version_id": str(uuid.uuid4())[:8],
            "saved_at": now_iso,
            "editor": meta.get("last_edited_by") or current_user.full_name,
            "summary_note": version_note or f"Snapshot before publish by {current_user.full_name}",
            "snapshot": _capture_snapshot(inv, meta),
        }
    )
    meta["version_history"] = history[-20:]
    meta.pop("draft_revision", None)

    inv.metadata_json = _apply_dossier_payload(
        meta,
        raw_update,
        current_user.full_name,
        mark_admin_edited=True,
    )

    for key, value in raw_update.items():
        if hasattr(inv, key):
            setattr(inv, key, value)

    log = AuditLog(
        user_id=current_user.id,
        action="PUBLISH_INNOVATION_UPDATE",
        resource_type="Innovation",
        resource_id=inv.id,
        details={"title": inv.title, "project_code": inv.project_code, "editor": current_user.email},
    )
    db.add(log)
    await db.commit()
    await db.refresh(inv)
    return {
        "message": "Innovation changes published permanently to database.",
        "id": inv.id,
        "save_mode": "publish",
        "innovation": serialize_innovation(inv, include_relations=True, include_admin_cms=True),
    }


@router.post("/{id}/restore/{version_id}", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin"]))])
async def restore_innovation_version(
    id: str,
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: BMIRUser = Depends(get_current_bmir_user),
):
    stmt = (
        select(Innovation)
        .options(
            selectinload(Innovation.patent_records),
            selectinload(Innovation.feasibility_evaluations),
            selectinload(Innovation.roadmaps),
        )
        .where(or_(Innovation.id == id, Innovation.project_code == id))
    )
    inv = (await db.execute(stmt)).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")

    meta = dict(inv.metadata_json or {})
    history = list(meta.get("version_history") or [])
    target = next((h for h in history if h.get("version_id") == version_id), None)
    if not target or not isinstance(target.get("snapshot"), dict):
        raise HTTPException(status_code=404, detail="Requested version snapshot not found")

    now_iso = datetime.now(timezone.utc).isoformat()
    # Record current state in history so restore can always be undone
    history.append(
        {
            "version_id": str(uuid.uuid4())[:8],
            "saved_at": now_iso,
            "editor": current_user.full_name,
            "summary_note": f"Auto-backup prior to restoring version {version_id}",
            "snapshot": _capture_snapshot(inv, meta),
        }
    )

    snap = dict(target["snapshot"])
    for col_key in SNAPSHOT_COLUMN_KEYS:
        if col_key in snap and snap[col_key] is not None:
            setattr(inv, col_key, snap[col_key])
    for m_key in METADATA_DOSSIER_KEYS:
        if m_key in snap:
            meta[m_key] = snap[m_key]
    if "attachments" in snap:
        meta["attachments"] = snap["attachments"]

    meta["version_history"] = history[-20:]
    meta["admin_edited"] = True
    meta["last_edited_by"] = current_user.full_name
    meta["last_edited_at"] = now_iso
    inv.metadata_json = meta

    log = AuditLog(
        user_id=current_user.id,
        action="RESTORE_INNOVATION_VERSION",
        resource_type="Innovation",
        resource_id=inv.id,
        details={"project_code": inv.project_code, "restored_version_id": version_id},
    )
    db.add(log)
    await db.commit()
    await db.refresh(inv)
    return {
        "message": f"Restored version {version_id} successfully.",
        "innovation": serialize_innovation(inv, include_relations=True, include_admin_cms=True),
    }


@router.post("/{id}/media", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin"]))])
async def upload_innovation_media(
    id: str,
    file: UploadFile = File(...),
    caption: str = Form(""),
    set_as_cover: bool = Form(False),
    db: AsyncSession = Depends(get_db),
    current_user: BMIRUser = Depends(get_current_bmir_user),
):
    stmt = (
        select(Innovation)
        .options(
            selectinload(Innovation.patent_records),
            selectinload(Innovation.feasibility_evaluations),
            selectinload(Innovation.roadmaps),
        )
        .where(or_(Innovation.id == id, Innovation.project_code == id))
    )
    inv = (await db.execute(stmt)).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")

    orig_name = (file.filename or "attachment").strip()
    ext = ("." + orig_name.rsplit(".", 1)[-1].lower()) if "." in orig_name else ""
    if ext not in ALLOWED_IMAGE_EXTENSIONS and ext not in ALLOWED_DOC_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed images: png/jpg/webp; docs: pdf/docx/txt/md.",
        )

    content = await file.read()
    _validate_upload_bytes(ext, content)

    file_id = str(uuid.uuid4())[:12]
    safe_name = "".join(c for c in orig_name if c.isalnum() or c in "._- ").strip() or f"file{ext}"
    storage_key = storage_service.save_file(f"innovation_{inv.id}", f"{file_id}_{safe_name}", content)

    kind = "image" if ext in ALLOWED_IMAGE_EXTENSIONS else "document"
    url = f"/api/v1/bmir/innovations/media/{inv.id}/{file_id}"
    attachment_entry = {
        "id": file_id,
        "filename": safe_name,
        "kind": kind,
        "content_type": file.content_type or mimetypes.guess_type(safe_name)[0] or "application/octet-stream",
        "size_bytes": len(content),
        "caption": caption.strip() or safe_name,
        "storage_key": storage_key,
        "url": url,
        "uploaded_by": current_user.full_name,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
    }

    meta = dict(inv.metadata_json or {})
    attachments = list(meta.get("attachments") or [])
    attachments.append(attachment_entry)
    meta["attachments"] = attachments
    if kind == "image" and set_as_cover:
        meta["visual_url"] = url
        if caption.strip():
            meta["visual_caption"] = caption.strip()
    meta["admin_edited"] = True
    meta["last_edited_by"] = current_user.full_name
    meta["last_edited_at"] = datetime.now(timezone.utc).isoformat()
    inv.metadata_json = meta

    log = AuditLog(
        user_id=current_user.id,
        action="UPLOAD_INNOVATION_MEDIA",
        resource_type="Innovation",
        resource_id=inv.id,
        details={"project_code": inv.project_code, "filename": safe_name, "kind": kind},
    )
    db.add(log)
    await db.commit()
    await db.refresh(inv)
    return {
        "message": f"Uploaded {safe_name} successfully.",
        "attachment": attachment_entry,
        "innovation": serialize_innovation(inv, include_relations=True, include_admin_cms=True),
    }


@router.delete("/{id}/media/{file_id}", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin"]))])
async def delete_innovation_media(
    id: str,
    file_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: BMIRUser = Depends(get_current_bmir_user),
):
    stmt = (
        select(Innovation)
        .options(
            selectinload(Innovation.patent_records),
            selectinload(Innovation.feasibility_evaluations),
            selectinload(Innovation.roadmaps),
        )
        .where(or_(Innovation.id == id, Innovation.project_code == id))
    )
    inv = (await db.execute(stmt)).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")

    meta = dict(inv.metadata_json or {})
    attachments = list(meta.get("attachments") or [])
    target = next((a for a in attachments if a.get("id") == file_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Attachment not found")

    if target.get("storage_key"):
        storage_service.delete_file(target["storage_key"])

    meta["attachments"] = [a for a in attachments if a.get("id") != file_id]
    if meta.get("visual_url") == target.get("url"):
        meta["visual_url"] = "/assets/bhavishya_nirman_concept.png" if inv.project_code == "BMIR-EDU-027" else None
    meta["admin_edited"] = True
    meta["last_edited_by"] = current_user.full_name
    meta["last_edited_at"] = datetime.now(timezone.utc).isoformat()
    inv.metadata_json = meta

    log = AuditLog(
        user_id=current_user.id,
        action="DELETE_INNOVATION_MEDIA",
        resource_type="Innovation",
        resource_id=inv.id,
        details={"project_code": inv.project_code, "file_id": file_id},
    )
    db.add(log)
    await db.commit()
    await db.refresh(inv)
    return {
        "message": "Attachment removed successfully.",
        "innovation": serialize_innovation(inv, include_relations=True, include_admin_cms=True),
    }


class InnovationVerificationUpdate(BaseModel):
    verification_status: str


@router.put("/{id}/verification", dependencies=[Depends(require_bmir_role(["super_admin", "founder", "research_admin"]))])
async def update_innovation_verification(
    id: str,
    req: InnovationVerificationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: BMIRUser = Depends(get_current_bmir_user),
):
    inv = await db.get(Innovation, id)
    if not inv:
        raise HTTPException(status_code=404, detail="Innovation not found")

    allowed = ["Verified", "Pending verification", "Draft", "Unpublished", "Archived"]
    if req.verification_status not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid verification status. Allowed: {allowed}")

    inv.verification_status = req.verification_status
    log = AuditLog(
        user_id=current_user.id,
        action="UPDATE_VERIFICATION_STATUS",
        resource_type="Innovation",
        resource_id=inv.id,
        details={"status": req.verification_status},
    )
    db.add(log)
    await db.commit()
    return {"message": "Verification status updated", "id": inv.id, "verification_status": inv.verification_status}


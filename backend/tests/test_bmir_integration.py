import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    res = client.get("/health")
    assert res.status_code == 200
    assert "BMIR" in res.json().get("service", "")


def test_public_innovations_endpoint():
    res = client.get("/api/v1/bmir/innovations")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 27
    assert data[0]["title"] == "KRISHI-BODH ONE"
    assert data[0]["project_code"] == "BMIR-AGR-001"


def test_innovations_filtering_and_search():
    # Filter by domain
    res = client.get("/api/v1/bmir/innovations?domain=Agriculture")
    assert res.status_code == 200
    agri_items = res.json()
    assert len(agri_items) > 0
    assert all(item["domain"] == "Agriculture" for item in agri_items)

    # Search keyword
    res = client.get("/api/v1/bmir/innovations?q=Hydrogen")
    assert res.status_code == 200
    assert len(res.json()) >= 2


def test_patents_records():
    res = client.get("/api/v1/bmir/patents")
    assert res.status_code == 200
    patents = res.json()
    assert len(patents) >= 10
    # Check published gazette records
    published = [p for p in patents if p["patent_type"] == "Published"]
    assert len(published) == 3
    app_numbers = [p["application_number"] for p in published]
    assert "202631048563" in app_numbers
    assert "202631058488" in app_numbers
    assert "202631065492" in app_numbers


def test_research_projects_endpoint():
    res = client.get("/api/v1/bmir/projects")
    assert res.status_code == 200
    projects = res.json()
    assert len(projects) == 4
    codes = [p["project_code"] for p in projects]
    assert "BMIR-PRJ-01" in codes
    assert "BMIR-PRJ-02" in codes


def test_auth_login_founder_and_admin():
    # Founder login
    res = client.post(
        "/api/v1/bmir/auth/login",
        json={"email": "binod.pandey@bmirresearch.in", "password": "Bmir@2026!Enterprise"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["role"] == "founder"
    assert "access_token" in data
    token = data["access_token"]

    # Check /auth/me with token
    res = client.get("/api/v1/bmir/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["full_name"] == "Binod Pandey"

    # Check dashboard stats
    res = client.get("/api/v1/bmir/dashboard/stats", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    stats = res.json()
    assert stats["metrics"]["total_innovations"] == 27
    assert stats["metrics"]["published_patents"] == 3


def test_collaboration_proposal_submission_and_admin_review():
    # Public submission
    proposal = {
        "full_name": "Prof. S. R. Raman",
        "email": "sr.raman@bihar-agri-univ.ac.in",
        "phone": "+91 94312 00000",
        "organization": "Bihar Agricultural University",
        "organization_type": "University",
        "pathway": "Research Collaboration",
        "project_interest": "Hybrid Maize Seed Production",
        "message": "We propose a collaborative multi-location field evaluation of high-protein maize yield across our Bhagalpur test plots.",
    }
    res = client.post("/api/v1/bmir/collaboration/enquiry", json=proposal)
    assert res.status_code == 200
    enq_number = res.json().get("enquiry_number")
    assert "BMIR-ENQ-" in enq_number

    # Admin review
    admin_login = client.post(
        "/api/v1/bmir/auth/login",
        json={"email": "admin@bmirresearch.in", "password": "Bmir@2026!Enterprise"},
    )
    admin_token = admin_login.json()["access_token"]

    res = client.get(
        "/api/v1/bmir/collaboration/enquiries",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res.status_code == 200
    enquiries = res.json()
    matching = [e for e in enquiries if e["enquiry_number"] == enq_number]
    assert len(matching) == 1


def test_ai_reasoning_and_multi_model():
    founder_login = client.post(
        "/api/v1/bmir/auth/login",
        json={"email": "binod.pandey@bmirresearch.in", "password": "Bmir@2026!Enterprise"},
    )
    token = founder_login.json()["access_token"]

    # AI Chat
    res = client.post(
        "/api/v1/bmir/ai/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "prompt": "Evaluate thermal insulation and air moisture extraction kinetics in maize drying.",
            "module": "assistant",
        },
    )
    assert res.status_code == 200
    assert "conversation_id" in res.json()
    assert len(res.json()["content"]) > 100

    # Multi-Model Comparison
    res = client.post(
        "/api/v1/bmir/ai/multi-model-compare",
        headers={"Authorization": f"Bearer {token}"},
        json={"query": "Burst pressure limits of 200 bar composite hydrogen container", "domain": "Renewable Energy"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "individual_responses" in data
    assert "key_agreements" in data
    assert "key_disagreements" in data
    assert "missing_evidence" in data

    # 8-Step Innovation Discovery
    res = client.post(
        "/api/v1/bmir/ai/innovation-discovery",
        headers={"Authorization": f"Bearer {token}"},
        json={"problem_statement": "Post-harvest grain mold in humid monsoons", "target_sector": "Agriculture & Smart Farming"},
    )
    assert res.status_code == 200
    disc = res.json()
    assert "step_1_problem_analysis" in disc
    assert "step_6_innovation_directions" in disc
    assert len(disc["step_6_innovation_directions"]) >= 2


def test_krishi_bodh_one_and_portfolio_v2_authenticity():
    # Ensure KRISHI-BODH ONE reflects exact requested authentic v2.0 research dossier
    res = client.get("/api/v1/bmir/innovations/BMIR-AGR-001")
    assert res.status_code == 200
    k = res.json()
    assert k["project_code"] == "BMIR-AGR-001"
    assert k["title"] == "KRISHI-BODH ONE"
    assert k["domain"] == "Agriculture"
    assert k["development_stage"] == "Concept"
    assert k["verification_status"] == "Draft"
    assert "intelligent agricultural rover designed to assess soil conditions" in k["summary"]
    assert "flood exposure can lead to unsuitable crop selection" in k["problem_statement"]
    assert len(k["key_features"]) == 10
    assert k["prototype_status"] == "Research concept formulation; prototype not independently verified."
    assert k["patent_application_no"] is None

    # Verify all 27 innovations have unique non-duplicated summaries and all required dossier fields
    all_res = client.get("/api/v1/bmir/innovations")
    assert all_res.status_code == 200
    items = all_res.json()
    assert len(items) == 27
    summaries = [item["summary"] for item in items]
    assert len(set(summaries)) == 27
    for item in items:
        assert item["scientific_significance"]
        assert item["industrial_applications"]
        assert item["social_economic_impact"]
        assert item["patent_dossier_summary"]
        assert item["future_development"]
        assert len(item["key_features"]) >= 3


def test_admin_only_innovation_edit_and_persistence():
    # 1. Anonymous user cannot edit (401)
    anon_res = client.put(
        "/api/v1/bmir/innovations/BMIR-AGR-001",
        json={"social_economic_impact": "Unauthorized edit attempt"},
    )
    assert anon_res.status_code == 401

    # 2. Founder/Admin can edit and persist
    login_res = client.post(
        "/api/v1/bmir/auth/login",
        json={"email": "admin@bmirresearch.in", "password": "Bmir@2026!Enterprise"},
    )
    assert login_res.status_code == 200
    admin_token = login_res.json()["access_token"]

    orig = client.get("/api/v1/bmir/innovations/BMIR-AGR-001").json()
    updated_future = f"{orig['future_development']} [Verified Test Update]"

    put_res = client.put(
        f"/api/v1/bmir/innovations/{orig['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"future_development": updated_future},
    )
    assert put_res.status_code == 200
    assert put_res.json()["innovation"]["future_development"] == updated_future

    # Verify persistence on subsequent fresh GET
    after = client.get("/api/v1/bmir/innovations/BMIR-AGR-001").json()
    assert after["future_development"] == updated_future
    assert after["metadata_json"]["admin_edited"] is True

    # Restore original future_development & clean test flag in DB cleanly
    client.put(
        f"/api/v1/bmir/innovations/{orig['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"future_development": orig["future_development"]},
    )


def test_bhavishya_nirman_dossier_and_cms_workflow():
    import uuid

    # 1. Verify BHAVISHYA NIRMAN public dossier
    res = client.get("/api/v1/bmir/innovations/BMIR-EDU-027")
    assert res.status_code == 200
    bn = res.json()
    assert bn["title"] == "BHAVISHYA NIRMAN"
    assert bn["domain"] == "Education & Skill Development"
    assert bn["research_domain"] == "Education, Artificial Intelligence, Robotics, DeepTech and Entrepreneurship"
    assert bn["development_stage"] == "Concept"
    assert bn["verification_status"] == "Draft"
    assert bn["patent_status"] == "Not yet verified"
    assert bn["patent_application_no"] is None
    assert bn["prototype_status"] == "Educational framework concept; implementation and validation pending."
    assert len(bn["key_features"]) == 12
    assert "multidisciplinary Skill Studios" in bn["summary"]
    assert bn["visual_url"] == "/assets/bhavishya_nirman_concept.png"
    # Public visitors must never see draft/history internals
    assert bn["draft_revision"] is None
    assert bn["version_history"] == []

    # 2. Verify regular viewer cannot edit, upload media, or restore versions (403)
    viewer_email = f"viewer_{uuid.uuid4().hex[:8]}@example.com"
    reg = client.post(
        "/api/v1/bmir/auth/register",
        json={"email": viewer_email, "password": "Viewer@2026!", "full_name": "Public Reviewer"},
    )
    assert reg.status_code == 200
    viewer_token = reg.json()["access_token"]

    assert client.put(
        "/api/v1/bmir/innovations/BMIR-EDU-027",
        headers={"Authorization": f"Bearer {viewer_token}"},
        json={"summary": "Forbidden edit"},
    ).status_code == 403

    # 3. Admin Draft -> Publish -> Version Restore -> Media Upload/Serve/Delete workflow
    admin_token = client.post(
        "/api/v1/bmir/auth/login",
        json={"email": "admin@bmirresearch.in", "password": "Bmir@2026!Enterprise"},
    ).json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 3a. Save Draft does NOT alter live published summary
    orig_summary = bn["summary"]
    draft_res = client.put(
        "/api/v1/bmir/innovations/BMIR-EDU-027",
        headers=admin_headers,
        json={"save_mode": "draft", "summary": "Staged draft summary preview"},
    )
    assert draft_res.status_code == 200
    assert draft_res.json()["innovation"]["draft_revision"]["data"]["summary"] == "Staged draft summary preview"
    assert client.get("/api/v1/bmir/innovations/BMIR-EDU-027").json()["summary"] == orig_summary

    # 3b. Publish creates a snapshot of orig_summary and updates live summary
    pub_res = client.put(
        "/api/v1/bmir/innovations/BMIR-EDU-027",
        headers=admin_headers,
        json={"save_mode": "publish", "summary": "Published updated summary", "version_note": "Test update"},
    )
    assert pub_res.status_code == 200
    pub_inv = pub_res.json()["innovation"]
    assert pub_inv["summary"] == "Published updated summary"
    assert pub_inv["draft_revision"] is None
    assert len(pub_inv["version_history"]) >= 1
    prior_vid = pub_inv["version_history"][-1]["version_id"]

    # 3c. Restore previous version recovers orig_summary
    rest_res = client.post(
        f"/api/v1/bmir/innovations/BMIR-EDU-027/restore/{prior_vid}",
        headers=admin_headers,
    )
    assert rest_res.status_code == 200
    assert rest_res.json()["innovation"]["summary"] == orig_summary

    # 3d. Upload image/document attachment and serve cleanly
    fake_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    up_res = client.post(
        "/api/v1/bmir/innovations/BMIR-EDU-027/media",
        headers=admin_headers,
        files={"file": ("concept_test.png", fake_png, "image/png")},
        data={"caption": "Test visual", "set_as_cover": "false"},
    )
    assert up_res.status_code == 200
    att = up_res.json()["attachment"]
    serve_res = client.get(att["url"])
    assert serve_res.status_code == 200
    assert serve_res.content == fake_png

    # Clean up test attachment
    del_res = client.delete(
        f"/api/v1/bmir/innovations/BMIR-EDU-027/media/{att['id']}",
        headers=admin_headers,
    )
    assert del_res.status_code == 200


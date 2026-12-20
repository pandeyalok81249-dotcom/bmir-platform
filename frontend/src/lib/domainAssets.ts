/**
 * BMIR 2.0 Dedicated Visual Asset Library
 * High-definition scientific graphics, schematics, and 3D visual mappings across all research sectors.
 */

export interface DomainVisualMeta {
  domain: string;
  themeColor: string;
  badge: string;
  heroVisual: string;
  diagramSvg: string;
  visualKeywords: string[];
  galleryPresets: Array<{ title: string; type: 'schematic' | 'prototype' | 'spectrogram' | 'cad' }>;
}

export const DOMAIN_VISUAL_ASSETS: Record<string, DomainVisualMeta> = {
  'Artificial Intelligence': {
    domain: 'Artificial Intelligence',
    themeColor: '#19C7D9',
    badge: 'Edge Neural Architectures',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5`,
    visualKeywords: ['Deep Learning', 'Edge Model', 'Spectrogram', 'Multi-Model Consensus'],
    galleryPresets: [
      { title: 'Neural Model Architecture Pipeline', type: 'schematic' },
      { title: 'Edge Hardware Embedding & Benchmarking', type: 'prototype' },
      { title: 'Loss Convergence Telemetry Curve', type: 'spectrogram' },
    ],
  },
  'Agriculture & Smart Farming': {
    domain: 'Agriculture & Smart Farming',
    themeColor: '#10B981',
    badge: 'Automated Post-Harvest & Soil Sensing',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M12 3v18M5 10l7-7 7 7M5 18l7-7 7 7`,
    visualKeywords: ['Moisture Sensing', 'Warm-Air Conditioning', 'Aflatoxin Suppression', 'Soil NPK'],
    galleryPresets: [
      { title: 'Multi-Point Capacitive Sensor Layout', type: 'schematic' },
      { title: 'Thermal Conditioning Rotary Airway CAD', type: 'cad' },
      { title: 'Grain Moisture Desorption Kinetics Chart', type: 'spectrogram' },
    ],
  },
  'Healthcare & Medical Technology': {
    domain: 'Healthcare & Medical Technology',
    themeColor: '#EC4899',
    badge: 'Acoustic Diagnostics & Biosensors',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z`,
    visualKeywords: ['Pulmonary Wheeze', 'Acoustic Transducer', 'MFCC Spectral Analysis', 'Microfluidics'],
    galleryPresets: [
      { title: 'Acoustic Directional Mic Array Circuit', type: 'schematic' },
      { title: 'Respiratory Sound Spectral Density', type: 'spectrogram' },
      { title: 'Clinical Trial Pilot Assembly', type: 'prototype' },
    ],
  },
  'Renewable Energy': {
    domain: 'Renewable Energy',
    themeColor: '#2878FF',
    badge: 'Green Hydrogen & Composite Cylinders',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M13 2L3 14h9l-1 8 10-12h-9l1-8z`,
    visualKeywords: ['Hydrogen Containment', 'Carbon Composite', '200 Bar Pressure', 'Safety Factor 2.4x'],
    galleryPresets: [
      { title: 'Filament Wound Carbon/Epoxy Layering', type: 'cad' },
      { title: 'Hydrostatic Cyclic Burst Pressure Curve', type: 'spectrogram' },
      { title: 'Alkaline Electrolyzer Stack Prototype', type: 'prototype' },
    ],
  },
  'Infrastructure & Civil Engineering': {
    domain: 'Infrastructure & Civil Engineering',
    themeColor: '#3B82F6',
    badge: 'Freight Safety & Transit Composites',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M3 21h18M5 21V7l7-4 7 4v14M10 9h4M10 13h4M10 17h4`,
    visualKeywords: ['Wagon Safety', 'Vibration Dampening', 'FEA Load Modeling', 'Composite Freight'],
    galleryPresets: [
      { title: 'Rail Transit Stress Distribution FEA', type: 'cad' },
      { title: 'Composite Container Structural Blueprint', type: 'schematic' },
    ],
  },
  'Environmental Technology': {
    domain: 'Environmental Technology',
    themeColor: '#06B6D4',
    badge: 'Hydrological Verification & Circular Systems',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z`,
    visualKeywords: ['Water Telemetry', 'Heavy Metal Assay', 'Spectrophotometry', 'Circular Biowaste'],
    galleryPresets: [
      { title: 'Water Sampling Telemetry Schematic', type: 'schematic' },
      { title: 'Spectrophotometric Contaminant Curve', type: 'spectrogram' },
    ],
  },
  'Robotics & Automation': {
    domain: 'Robotics & Automation',
    themeColor: '#8B5CF6',
    badge: 'Aquatic Wetland Mechatronics',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M12 8V4m0 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-6 8l-2 4m16-4l2 4M6 10H2m20 0h-4`,
    visualKeywords: ['Archimedean Drive', 'Wetland Rover', 'Inverted Vacuum Auger', 'Flotation Hull'],
    galleryPresets: [
      { title: 'Makhana-Rover Buoyant Chassis CAD', type: 'cad' },
      { title: 'Hydraulic Harvesting Mechanism Test', type: 'prototype' },
    ],
  },
  'Advanced Materials': {
    domain: 'Advanced Materials',
    themeColor: '#F59E0B',
    badge: 'High-Pressure Structural Composites',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z`,
    visualKeywords: ['Carbon Roving', '6061-T6 Aluminum', 'Tensile Strain', 'Burst Threshold'],
    galleryPresets: [
      { title: 'Micro-Strain Gauge Hydrostatic Diagram', type: 'schematic' },
      { title: 'Resin Impregnation Curing Profile', type: 'spectrogram' },
    ],
  },
  'Electronics & IoT': {
    domain: 'Electronics & IoT',
    themeColor: '#14B8A6',
    badge: 'Low-Power Edge Nodes & Telemetry',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M22 12h-4l-3 9L9 3l-3 9H2`,
    visualKeywords: ['LoRa Mesh', 'Micro-controller', 'Spectroscopic Photodiode', 'Solar Management'],
    galleryPresets: [
      { title: 'Spectroscopic Photodiode PCB Schematic', type: 'schematic' },
      { title: 'Embedded Firmware Flow Architecture', type: 'cad' },
    ],
  },
  'Education & Skill Development': {
    domain: 'Education & Skill Development',
    themeColor: '#19C7D9',
    badge: 'Skill Studios, AI, Robotics & DeepTech Learning',
    heroVisual: '/assets/bhavishya_nirman_concept.png',
    diagramSvg: `M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z`,
    visualKeywords: ['Skill Studios', 'AI Learning', 'Robotics Lab', 'DeepTech', 'Entrepreneurship'],
    galleryPresets: [
      { title: 'Conceptual Skill Studios & AI Lab Architecture', type: 'schematic' },
      { title: 'Rural–Urban Digital Accessibility Blueprint', type: 'cad' },
    ],
  },
  'Multidisciplinary Engineering': {
    domain: 'Multidisciplinary Engineering',
    themeColor: '#6366F1',
    badge: 'Integrated Scientific Systems',
    heroVisual: '/assets/bmir_3d_hero_bg.webp',
    diagramSvg: `M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z`,
    visualKeywords: ['Multi-Physics', 'Field Deployable', 'Empirical Validation', 'Cross-Domain'],
    galleryPresets: [
      { title: 'Integrated Laboratory Instrumentation Rig', type: 'prototype' },
      { title: 'Multi-Physics Coupling Simulation', type: 'cad' },
    ],
  },
};

export function getDomainVisual(domainName: string): DomainVisualMeta {
  return (
    DOMAIN_VISUAL_ASSETS[domainName] ||
    DOMAIN_VISUAL_ASSETS['Multidisciplinary Engineering']
  );
}


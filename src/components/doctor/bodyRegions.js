export const BODY_REGIONS = {
  anterior: [
    { id: 'neck', label: 'Neck', x: 75, y: 48, rx: 9, ry: 8 },
    { id: 'left_shoulder', label: 'L Shoulder', x: 46, y: 72, rx: 12, ry: 10 },
    { id: 'right_shoulder', label: 'R Shoulder', x: 104, y: 72, rx: 12, ry: 10 },
    { id: 'chest', label: 'Chest / Upper Core', x: 75, y: 88, rx: 22, ry: 18 },
    { id: 'left_elbow', label: 'L Elbow', x: 34, y: 112, rx: 9, ry: 9 },
    { id: 'right_elbow', label: 'R Elbow', x: 116, y: 112, rx: 9, ry: 9 },
    { id: 'left_wrist', label: 'L Wrist / Hand', x: 26, y: 148, rx: 9, ry: 11 },
    { id: 'right_wrist', label: 'R Wrist / Hand', x: 124, y: 148, rx: 9, ry: 11 },
    { id: 'abdomen', label: 'Core / Abdomen', x: 75, y: 122, rx: 19, ry: 16 },
    { id: 'left_hip', label: 'L Hip', x: 58, y: 150, rx: 13, ry: 11 },
    { id: 'right_hip', label: 'R Hip', x: 92, y: 150, rx: 13, ry: 11 },
    { id: 'left_knee', label: 'L Knee', x: 58, y: 204, rx: 11, ry: 11 },
    { id: 'right_knee', label: 'R Knee', x: 92, y: 204, rx: 11, ry: 11 },
    { id: 'left_ankle', label: 'L Ankle / Foot', x: 58, y: 256, rx: 10, ry: 10 },
    { id: 'right_ankle', label: 'R Ankle / Foot', x: 92, y: 256, rx: 10, ry: 10 },
  ],
  posterior: [
    { id: 'cervical_back', label: 'Cervical Spine', x: 75, y: 48, rx: 9, ry: 8 },
    { id: 'upper_back', label: 'Upper Back', x: 75, y: 84, rx: 22, ry: 20 },
    { id: 'lower_back', label: 'Lower Back (Lumbar)', x: 75, y: 126, rx: 20, ry: 16 },
    { id: 'left_glute', label: 'L Gluteal / Hip', x: 58, y: 154, rx: 14, ry: 12 },
    { id: 'right_glute', label: 'R Gluteal / Hip', x: 92, y: 154, rx: 14, ry: 12 },
    { id: 'left_hamstring', label: 'L Hamstring', x: 58, y: 184, rx: 11, ry: 16 },
    { id: 'right_hamstring', label: 'R Hamstring', x: 92, y: 184, rx: 11, ry: 16 },
    { id: 'left_calf', label: 'L Calf', x: 58, y: 230, rx: 10, ry: 16 },
    { id: 'right_calf', label: 'R Calf', x: 92, y: 230, rx: 10, ry: 16 },
  ],
};

const ALL_LABELS = Object.fromEntries(
  [...BODY_REGIONS.anterior, ...BODY_REGIONS.posterior].map((r) => [r.id, r.label])
);

export function formatRegionLabel(id) {
  return ALL_LABELS[id] || String(id).replace(/_/g, ' ');
}

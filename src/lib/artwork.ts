export const monogram =
  'M30.8 10H23a9.3 9.3 0 1 0 1.3 10H16v-6h16v2A16 16 0 1 1 30.8 10ZM35 1h22v6.3H42v5.6h13v6.2H42v5.6h15.4V31H35Z';

const { PI, cos, sin, round } = Math;
const strands = 76;
const steps = 56;
const tau = 2 * PI;
export const viewSize = 5000;
export const strokeWidth = 12;

// All strands share the same ripples along the ring. Compute each ripple
// once per frame, and reuse the coordinates of the tube's cross-section.
const ring = Array.from({ length: steps }, (_, j) => {
  const t = (tau * j) / steps;
  return { t, x: cos(t), y: sin(t), ripple: 0 };
});
const lines = Array.from({ length: strands }, (_, i) =>
  ring.map((section) => {
    const twist = (tau * i) / strands + 2 * section.t;
    return { section, radial: 0.51 * cos(twist), depth: 0.51 * sin(twist), x: 0, y: 0 };
  }),
);

type Pen = Pick<CanvasRenderingContext2D, 'moveTo' | 'quadraticCurveTo' | 'closePath'>;
type View = { x: number; y: number; influence: number; drift: number };
const neutral: View = { x: 0, y: 0, influence: 0, drift: 0 };

export function traceForm(pen: Pen, phase: number, finishStrand?: () => void, view = neutral) {
  const blend = sin(phase / 2) ** 4;
  const height = 0.5 - 0.43 * blend + 0.09 * sin(2 * phase);
  const tilt = 0.83 - 0.13 * blend + 0.1 * sin(3 * phase);
  const angle = -0.85 + 0.34 * sin(phase) + 0.09 * view.drift;

  // Turn the volume towards the pointer, with less leverage far from the art.
  const reach = 0.25 * view.influence * Math.exp(-0.25 * (view.x ** 2 + view.y ** 2));
  const yaw = view.x * reach;
  const pitch = view.y * reach;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;

  for (const section of ring) {
    const { t } = section;
    section.ripple = height * sin(2 * t + 2 * phase - 0.6)
      + 0.32 * blend * sin(3 * t - 2 * phase)
      + 0.08 * view.drift * sin(4 * t - phase);
  }

  for (const line of lines) {
    for (const point of line) {
      const { section, radial, depth } = point;
      const r = 1 + radial * cos(phase) - depth * sin(phase);
      const z = section.ripple + radial * sin(phase) + depth * cos(phase);
      const x = r * section.x;
      const y = r * section.y * cos(tilt) - z * sin(tilt);
      const u = x * cos(angle) - y * sin(angle);
      const v = x * sin(angle) + y * cos(angle);
      const w = r * section.y * sin(tilt) + z * cos(tilt);
      point.x = u * cos(yaw) + w * sin(yaw);
      point.y = v * cos(pitch) + (w * cos(yaw) - u * sin(yaw)) * sin(pitch);
      left = Math.min(left, point.x);
      right = Math.max(right, point.x);
      top = Math.min(top, point.y);
      bottom = Math.max(bottom, point.y);
    }
  }

  // Ease the change of scale when the widest axis switches.
  const width = right - left;
  const heightOnScreen = bottom - top;
  const span = (width + heightOnScreen + Math.hypot(width - heightOnScreen, 0.12)) / 2;
  const scale = (viewSize - strokeWidth) / span;
  const px = (x: number) => viewSize / 2 + (x - (left + right) / 2) * scale;
  const py = (y: number) => viewSize / 2 + (y - (top + bottom) / 2) * scale;

  // Pull only nearby strands towards the pointer. Fade at the edges so
  // the curves stay inside the canvas as the pointer leaves.
  const edge = 1 - Math.max(Math.abs(view.x), Math.abs(view.y));
  const pull = 0.45 * view.influence * Math.min(1, 4 * edge);
  const cursorX = (left + right + view.x * span) / 2;
  const cursorY = (top + bottom + view.y * span) / 2;
  for (const line of lines) {
    if (pull > 0) {
      for (const point of line) {
        const dx = cursorX - point.x;
        const dy = cursorY - point.y;
        const weight = pull / (1 + 5 * (dx * dx + dy * dy)) ** 2;
        point.x += dx * weight;
        point.y += dy * weight;
      }
    }
    const last = line[steps - 1];
    pen.moveTo(px((last.x + line[0].x) / 2), py((last.y + line[0].y) / 2));
    for (let i = 0; i < steps; i++) {
      const a = line[i];
      const b = line[(i + 1) % steps];
      pen.quadraticCurveTo(px(a.x), py(a.y), px((a.x + b.x) / 2), py((a.y + b.y) / 2));
    }
    pen.closePath();
    finishStrand?.();
  }
}

// Render the same first frame for the sharing card and the static SVG fallback.
export function drawForm() {
  let d = '';
  traceForm({
    moveTo(x, y) {
      d += `M${round(x)} ${round(y)}`;
    },
    quadraticCurveTo(x, y, endX, endY) {
      d += `Q${round(x)} ${round(y)} ${round(endX)} ${round(endY)}`;
    },
    closePath() {
      d += 'Z';
    },
  }, 0);
  return d;
}

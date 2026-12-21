import { polygonOf, type Shape } from './rim-light';

/** The same outlines as the shader's outline(), as SVG paths. */
const QUARTER = Math.PI / 2;

/** How far the outline is from the middle at each angle, for a shape two units wide and high. */
const REACH: Partial<Record<Shape, (a: number) => number>> = {
  squircle: (a) => (Math.cos(a) ** 4 + Math.sin(a) ** 4) ** -0.25,
  flower: (a) => 0.93 + 0.07 * Math.cos(5 * (a + QUARTER)),
  blob: (a) => 0.92 + 0.05 * Math.cos(2 * a - 0.6) + 0.06 * Math.cos(3 * a + 1.1) + 0.02 * Math.cos(5 * a + 0.4),
};

const POINTS = 40;
const short = (...values: number[]) => values.map((v) => String(+v.toFixed(1) || 0)).join(' ');

/** Drawn round 0,0. `width` and `height` are the shape's own settings. */
export function shapePath(shape: Shape, width: number, height: number): string {
  const w = width / 2;
  const h = height / 2;
  if (shape === 'ring')
    return `M${short(-w, 0)}A${short(w, h)} 0 1 1 ${short(w, 0)}A${short(w, h)} 0 1 1 ${short(-w, 0)}Z`;
  if (shape === 'pill') {
    const r = Math.min(w, h);
    const [x, y] = [w - r, h - r];
    const arc = (toX: number, toY: number) => `A${short(r, r)} 0 0 1 ${short(toX, toY)}`;
    return `M${short(-x, -h)}H${short(x)}${arc(w, -y)}V${short(y)}${arc(x, h)}H${short(-x)}${arc(-w, y)}V${short(-y)}${arc(-x, -h)}Z`;
  }

  const polygon = polygonOf(shape, width, height);
  if (polygon) {
    const { corners, radius } = polygon;
    const sides = corners.map(([x, y], i) => {
      const [nextX, nextY] = corners[(i + 1) % corners.length];
      const long = Math.hypot(nextX - x, nextY - y);
      const [outX, outY] = [((nextY - y) / long) * radius, (-(nextX - x) / long) * radius];
      return `${short(x + outX, y + outY)}L${short(nextX + outX, nextY + outY)}`;
    });
    return `M${sides.join(`A${short(radius, radius)} 0 0 1 `)}A${short(radius, radius)} 0 0 1 ${sides[0].split('L')[0]}Z`;
  }

  const reach = REACH[shape]!;
  const at = (a: number) => [w * reach(a) * Math.cos(a), h * reach(a) * Math.sin(a)];
  const step = (2 * Math.PI) / POINTS;
  const spot = (i: number) => {
    const a = i * step;
    const [x, y] = at(a);
    const [ax, ay] = at(a + 1e-4);
    const [bx, by] = at(a - 1e-4);
    // A third of the way along the tangent gives a curve that follows the outline.
    const k = step / 3 / 2e-4;
    return { x, y, dx: (ax - bx) * k, dy: (ay - by) * k };
  };
  const first = spot(0);
  let path = `M${short(first.x, first.y)}C${short(first.x + first.dx, first.y + first.dy)} `;
  for (let i = 1; i <= POINTS; i++) {
    const p = spot(i);
    path += `${i > 1 ? 'S' : ''}${short(p.x - p.dx, p.y - p.dy, p.x, p.y)}`;
  }
  return `${path}Z`;
}

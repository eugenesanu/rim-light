'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';

import { blend } from '@/light/looks';
import { RimLight, settle, type Light } from '@/light/rim-light';
import { bounds, softSpot, softToward } from '@/light/shapes';

/** How close to a line, in pixels, the shape jumps onto it. */
const PULL = 9;

type Spot = { at: number; guide: number };
type Drag = {
  kind: 'move' | 'aim';
  key: string;
  fromX: number;
  fromY: number;
  x: Spot[];
  y: Spot[];
  light: Light;
  moved?: boolean;
};

/** On one axis: the middle, both borders, and just inside both borders. All in percent of the frame, from its middle. */
const spots = (before: number, after: number): Spot[] => [
  { at: 0, guide: 50 },
  { at: -50, guide: 0 },
  { at: 50, guide: 100 },
  ...(after - before < 100
    ? [
        { at: -50 - before, guide: 0 },
        { at: 50 - after, guide: 100 },
      ]
    : []),
];

const pull = (raw: number, list: Spot[], room: number) => {
  const near = list.reduce((best, spot) => (Math.abs(spot.at - raw) < Math.abs(best.at - raw) ? spot : best));
  const caught = Math.abs(near.at - raw) <= room;
  return { value: Math.round((caught ? near.at : raw) * 10) / 10, guide: caught ? near.guide : null };
};
const within = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The picture, moved by hand: drag it to place the shape, drag the dot to turn the soft side.
 * A jump (a ready-made light, a surprise, an undo) is travelled to; a fader is followed at once.
 */
export function Stage({
  light,
  jump,
  ratio,
  ready,
  onChange,
}: {
  light: Light;
  jump: number;
  ratio: number;
  ready: boolean;
  onChange: (next: Partial<Light>, key: string) => void;
}) {
  const [shown, setShown] = useState(light);
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [dragging, setDragging] = useState<Drag['kind'] | null>(null);
  const at = useRef(light);
  const lastJump = useRef(jump);
  const drag = useRef<Drag | null>(null);

  useEffect(() => {
    const show = (next: Light) => {
      at.current = next;
      setShown(next);
    };
    const jumped = jump !== lastJump.current;
    lastJump.current = jump;
    if (!jumped || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return show(light);
    const from = at.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function run(now) {
      const t = Math.max(0, (now - began) / 700);
      show(t < 1 ? blend(from, light, settle(t)) : light);
      if (t < 1) frame = requestAnimationFrame(run);
    });
    return () => cancelAnimationFrame(frame);
  }, [light, jump]);

  // Shape lengths are thousandths of the frame's short side; here they become percent of its width and height.
  const wide = 10 * Math.max(1, ratio);
  const high = 10 * Math.max(1, 1 / ratio);

  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const kind = (event.target as HTMLElement).closest('.handle') ? 'aim' : 'move';
    const edges = bounds(light);
    drag.current = {
      kind,
      key: `drag ${kind} ${Date.now()}`,
      fromX: event.clientX,
      fromY: event.clientY,
      x: spots(edges.left / wide, edges.right / wide),
      y: spots(edges.top / high, edges.bottom / high),
      light,
    };
    setDragging(kind);
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const held = drag.current;
    if (!held) return;
    const box = event.currentTarget.getBoundingClientRect();
    const start = held.light;
    if (held.kind === 'aim') {
      const x = event.clientX - box.left - box.width * (0.5 + start.x / 100);
      const y = event.clientY - box.top - box.height * (0.5 + start.y / 100);
      if (Math.hypot(x, y) > 8) onChange({ soft: softToward(start, x, y) }, held.key);
      return;
    }
    const goX = event.clientX - held.fromX;
    const goY = event.clientY - held.fromY;
    // A click is not a move.
    if (!held.moved && Math.hypot(goX, goY) < 3) return;
    held.moved = true;
    const x = pull(within(start.x + (goX / box.width) * 100, -75, 75), held.x, (PULL / box.width) * 100);
    const y = pull(within(start.y + (goY / box.height) * 100, -75, 75), held.y, (PULL / box.height) * 100);
    onChange({ x: x.value, y: y.value }, held.key);
    setGuides({ x: x.guide, y: y.guide });
  };

  const drop = () => {
    drag.current = null;
    setDragging(null);
    setGuides({ x: null, y: null });
  };

  const [dotX, dotY] = softSpot(shown);

  return (
    <div
      className="art"
      data-ready={ready}
      data-dragging={dragging ?? undefined}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      <RimLight {...shown} />
      {guides.x !== null && <span className="guide" data-axis="x" style={{ left: `${guides.x}%` }} />}
      {guides.y !== null && <span className="guide" data-axis="y" style={{ top: `${guides.y}%` }} />}
      {/* While the light travels round by itself there is no one place for the dot. */}
      {!shown.turn && (
        <span
          className="handle"
          style={{
            left: `${within(50 + shown.x + dotX / wide, 3, 97)}%`,
            top: `${within(50 + shown.y + dotY / high, 3, 97)}%`,
          }}
        />
      )}
    </div>
  );
}

'use client';

import { useEffect, useRef } from 'react';

import { createLight, type Light } from '@/light/rim-light';

/** One hidden WebGL canvas draws every small picture: a browser allows only a handful of them on a page. */
let shared: { canvas: HTMLCanvasElement; draw: ReturnType<typeof createLight> } | null = null;
const painter = () => {
  // A phone may take the graphics chip away while the page is in the background.
  if (!shared || shared.canvas.getContext('webgl')?.isContextLost()) {
    const canvas = document.createElement('canvas');
    shared = { canvas, draw: createLight(canvas) };
  }
  return shared;
};

/** Whether this browser can draw a light at all. */
export const canDraw = () => Boolean(painter().draw);

/** Painted when it comes near the screen, and painted again only while it is there. */
export function Picture({ light, className }: { light: Light; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(light);
  const latest = useRef(key);
  const repaint = useRef(() => {});

  useEffect(() => {
    latest.current = key;
    repaint.current();
  }, [key]);

  useEffect(() => {
    const canvas = ref.current!;
    let near = false;
    const paint = () => {
      if (!near) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      const { canvas: from, draw } = painter();
      if (!width || !height || !draw) return;
      draw(JSON.parse(latest.current) as Light, width, height);
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')?.drawImage(from, 0, 0);
    };
    repaint.current = paint;
    const size = new ResizeObserver(paint);
    size.observe(canvas);
    const view = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        paint();
      },
      { rootMargin: '200px' },
    );
    view.observe(canvas);
    return () => {
      repaint.current = () => {};
      size.disconnect();
      view.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={className}
      style={{ background: `linear-gradient(${light.top}, ${light.bottom})` }}
    />
  );
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // An iPhone asks first, and the file has to be there still when the answer comes.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * The picture as a file, 3840 px on its long side. Safari cannot write WebP and hands back a PNG. A light without a
 * background is always a PNG: more programs keep its transparency.
 */
export async function saveImage(light: Light, ratio: number) {
  const canvas = document.createElement('canvas');
  const draw = createLight(canvas);
  const width = Math.round(ratio >= 1 ? 3840 : 3840 * ratio);
  const height = Math.round(ratio >= 1 ? 3840 / ratio : 3840);
  draw?.(light, width, height);
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, light.transparent ? 'image/png' : 'image/webp', 0.95),
  );
  canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  if (!draw || !blob) throw new Error('The picture could not be drawn');
  saveFile(blob, `rim-light-${width}x${height}.${blob.type.split('/')[1]}`);
}

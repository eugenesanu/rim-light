'use client';

import { useEffect, useRef } from 'react';

import { createLight, type Light } from '@/light/rim-light';

/** One hidden WebGL canvas draws every small picture: a browser allows only a handful of them on a page. */
let shared: { canvas: HTMLCanvasElement; draw: ReturnType<typeof createLight> } | null = null;
const painter = () => {
  if (!shared) {
    const canvas = document.createElement('canvas');
    shared = { canvas, draw: createLight(canvas) };
  }
  return shared;
};

export function Picture({ light, className }: { light: Light; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(light);

  useEffect(() => {
    const canvas = ref.current!;
    const paint = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      const { canvas: from, draw } = painter();
      if (!width || !height || !draw) return;
      draw(JSON.parse(key) as Light, width, height);
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')?.drawImage(from, 0, 0);
    };
    const size = new ResizeObserver(paint);
    size.observe(canvas);
    return () => size.disconnect();
  }, [key]);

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
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The picture as a file, 3840 px on its long side. Safari cannot write WebP and hands back a PNG. */
export async function saveImage(light: Light, ratio: number) {
  const canvas = document.createElement('canvas');
  const draw = createLight(canvas);
  const width = Math.round(ratio >= 1 ? 3840 : 3840 * ratio);
  const height = Math.round(ratio >= 1 ? 3840 / ratio : 3840);
  draw?.(light, width, height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.95));
  canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  if (!draw || !blob) throw new Error('The picture could not be drawn');
  saveFile(blob, `rim-light-${width}x${height}.${blob.type.split('/')[1]}`);
}

'use client';

import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality } from 'mediabunny';

import { createLight, type Light } from '@/light/rim-light';

import { saveFile } from './picture';
import { FPS, STILL, videoSize } from './video-size';

// This file brings Mediabunny with it, so it loads on the first press and not with the page.

/**
 * One quality for every frame, 0 (best) to 51. A bitrate starves the first frame of its grain, and a loop shows that as
 * a jump each time round. At 18 the grain stays and dark fades have no bands.
 */
const QUANTIZER = 18;

/** The light as an MP4, made in the browser. `tell` hears how much is done, 0 to 1. */
export async function saveVideo(light: Light, ratio: number, tell: (part: number) => void, signal: AbortSignal) {
  const size = await videoSize(ratio);
  const canvas = document.createElement('canvas');
  const draw = createLight(canvas);
  const gl = canvas.getContext('webgl');
  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  try {
    if (!size || !draw || !gl) throw new Error('This browser cannot write the video');
    const { width, height, codec, bitrate } = size;
    const film = new CanvasSource(canvas, {
      codec: 'avc',
      fullCodecString: codec,
      quality: new Quality({ quantizer: QUANTIZER, bitrate }),
    });
    output.addVideoTrack(film, { frameRate: FPS });
    await output.start();

    const frames = Math.round((light.turn || STILL) * FPS);
    const step = light.turn ? 360 / frames : 0;
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted();
      draw({ ...light, soft: light.soft + i * step }, width, height);
      // Waits while the encoder is behind, so frames never pile up in memory.
      await film.add(i / FPS, 1 / FPS);
      tell((i + 1) / frames);
    }
    // A graphics chip that gave up on the way drew black.
    if (gl.isContextLost()) throw new Error('The browser took the graphics chip away');
    await output.finalize();
    signal.throwIfAborted();
    saveFile(new Blob([output.target.buffer!], { type: 'video/mp4' }), `rim-light-${width}x${height}.mp4`);
  } finally {
    if (output.state !== 'finalized') await output.cancel();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

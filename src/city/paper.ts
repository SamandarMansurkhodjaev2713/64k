import type { Renderer } from './gl.ts';
import { DONE, life, plots } from './life.ts';

/** The city without WebGL: its own plan, one dot for one byte, inked where the houses are low. */
export function paper(canvas: HTMLCanvasElement): Renderer {
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  life.built = DONE;
  return {
    ready: () => true,
    draw() {
      canvas.width = canvas.height = 256;
      const im = c.createImageData(256, 256);
      const px = new Uint32Array(im.data.buffer);
      for (let i = 0; i < px.length; i++) {
        const lit = plots[i * 4 + 1] > 99 || plots[i * 4] > 99;
        px[i] = plots[i * 4 + 3] & 64 ? 0xffbe3dff : lit ? 0xffffffff : 0xff000000;
      }
      c.putImageData(im, 0, 0);
      return false;
    },
  };
}

import { cam, type Pose } from './camera.ts';
import { plots, ran, roofs } from './life.ts';

const VERT =
  '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}';

export interface Renderer {
  /** `changed` means the buildings moved. Returns true when it needs another frame to finish. */
  draw(time: number, land: number, changed: boolean): boolean;
}

export function webgl(canvas: HTMLCanvasElement, frag: string, woke: () => void): Renderer | null {
  const got = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!got) return null;
  const gl = got;
  let at: (name: string) => WebGLUniformLocation | null = () => null;

  function setup(): void {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      const log = gl.getShaderInfoLog(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(log ?? '');
    }
    gl.linkProgram(p);
    gl.useProgram(p);
    const known = new Map<string, WebGLUniformLocation | null>();
    at = (n) => {
      if (!known.has(n)) known.set(n, gl.getUniformLocation(p, n));
      return known.get(n) ?? null;
    };
    for (const unit of [0, 1]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.uniform1i(at('roofs'), 1);
  }
  // Without this the browser would never give the context back.
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    setup();
    woke();
  });

  function draw(time: number, land: number): boolean {
    ran(draw);
    const p = cam.pose as Pose;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8UI,
      256,
      256,
      0,
      gl.RGBA_INTEGER,
      gl.UNSIGNED_BYTE,
      plots,
    );
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 16, 16, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, roofs);
    gl.uniform2f(at('res'), canvas.width, canvas.height);
    gl.uniform2f(at('shift'), p.sx, p.sy);
    gl.uniform2f(at('land'), land, 0);
    for (const k of ['eye', 'sun', 'right', 'up', 'fwd'] as const) gl.uniform3fv(at(k), cam[k]);
    gl.uniform1f(at('lens'), p.lens);
    gl.uniform1f(at('night'), p.night);
    gl.uniform1f(at('cities'), p.cities);
    gl.uniform1f(at('time'), time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return false;
  }
  setup();
  return { draw };
}

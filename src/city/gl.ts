import { mute, on } from '../ui/dom.ts';
import { cam, type Pose } from './camera.ts';
import { life, plots, ran, roofs } from './life.ts';

const VERT =
  '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}';

/* WebGL's own numbers, by value: each of them is a street shorter than its name. */
const TEXTURE_2D = 3553;
const RGBA8UI = 36220;
const RGBA_INTEGER = 36249;
const RG8UI = 33336;
const RG_INTEGER = 33320;
const UNSIGNED_BYTE = 5121;
const NEAREST = 9728;
const LINK_STATUS = 35714;
const COMPLETION_STATUS = 37297;

export interface Renderer {
  /** `changed` means the buildings moved. Returns true when it needs another frame to finish. */
  draw(time: number, land: number, changed: boolean): boolean;
  /** False while the shader is still being compiled, on its own thread where there is one. */
  ready(): boolean;
}

export function webgl(canvas: HTMLCanvasElement, frag: string, woke: () => void): Renderer | null {
  const got = canvas.getContext('webgl2', { antialias: false });
  if (!got) return null;
  const gl = got;
  const data = new Float32Array(33);
  let program: WebGLProgram;
  let place: WebGLUniformLocation | null = null;
  let quick: unknown;

  function setup(): void {
    place = null;
    // Asked again every time: a context that comes back has forgotten its extensions.
    quick = gl.getExtension('KHR_parallel_shader_compile');
    program = gl.createProgram();
    [VERT, frag].forEach((src, i) => {
      // The two kinds of shader stand next to each other: 35633 and 35632.
      const s = gl.createShader(35633 - i) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    [1, 0].forEach((unit) => {
      gl.activeTexture(33984 + unit);
      gl.bindTexture(TEXTURE_2D, gl.createTexture());
      gl.texParameteri(TEXTURE_2D, 10240, NEAREST);
      gl.texParameteri(TEXTURE_2D, 10241, NEAREST);
      if (unit) gl.texStorage2D(TEXTURE_2D, 1, RG8UI, 16, 16);
      else gl.texStorage2D(TEXTURE_2D, 1, RGBA8UI, 256, 256);
    });
  }
  function ready(): boolean {
    if (place || gl.isContextLost()) return !!place;
    if (quick && !gl.getProgramParameter(program, COMPLETION_STATUS)) return false;
    if (!gl.getProgramParameter(program, LINK_STATUS)) throw gl.getProgramInfoLog(program);
    gl.useProgram(program);
    place = gl.getUniformLocation(program, 'D');
    gl.uniform1i(gl.getUniformLocation(program, 'roofs'), 1);
    return true;
  }
  // Without this the browser would never give the context back.
  on(canvas, 'webglcontextlost', mute);
  on(canvas, 'webglcontextrestored', () => {
    setup();
    life.dirty = true;
    woke();
  });

  function draw(time: number, land: number, changed: boolean): boolean {
    ran(draw);
    const p = cam.pose as Pose;
    const { width: w, height: h } = canvas;
    gl.viewport(0, 0, w, h);
    if (changed) {
      gl.activeTexture(33985);
      gl.texSubImage2D(TEXTURE_2D, 0, 0, 0, 16, 16, RG_INTEGER, UNSIGNED_BYTE, roofs);
      gl.activeTexture(33984);
    }
    gl.texSubImage2D(TEXTURE_2D, 0, 0, 0, 256, 256, RGBA_INTEGER, UNSIGNED_BYTE, plots);
    // The order is the one PLACE has in the build script.
    [cam.eye, cam.right, cam.up, cam.fwd, cam.sun].forEach((v, i) => data.set(v, i * 3));
    data.set(
      [w, h, p.lens, p.sx, p.sy, p.night, time, p.cities, life.built, land, Math.round(life.haste)],
      15,
    );
    data.set([...life.lamp, ...life.wave], 27);
    gl.uniform3fv(place, data);
    gl.drawArrays(4, 0, 3);
    return false;
  }
  setup();
  return { draw, ready };
}

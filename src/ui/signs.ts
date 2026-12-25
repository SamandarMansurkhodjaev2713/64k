import { clamp, project } from '../city/camera.ts';
import { life } from '../city/life.ts';
import { TALL } from '../city/map.ts';
import { home } from '../city/scenes.ts';
import { site } from '../state.ts';
import { make, put } from './dom.ts';

/** One line at the foot of the screen, for the moments when the slabs are rolled up. */
const line = put(make('p', 'c how'));
export function say(text = ''): void {
  line.lang = site.tongue;
  line.textContent = text;
  line.hidden = !text;
}
say();

/** The name on the visitor's own house, wherever the camera has it in view. */
export const plate = put(make('b', 'tag mine'));
export function sign(yes: boolean): void {
  const { bytes, up } = life.lodge;
  const [x, z] = home();
  const p =
    yes && bytes.length
      ? project(
          x,
          (Math.max(...(bytes as number[])) / 255) * TALL * clamp(up),
          z,
          innerWidth,
          innerHeight,
        )
      : null;
  plate.hidden = !p;
  if (p)
    plate.style.translate = `${Math.min(p[0], innerWidth - plate.offsetWidth)}px ${p[1] - 32}px`;
}

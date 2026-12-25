import { B } from '../city/bytes.ts';
import { ran } from '../city/life.ts';
import { safe } from '../state.ts';
import { $$, memory } from './dom.ts';

/** Sound is an ornament of the page: whatever goes wrong with it stays here, without a word. */
const quiet = () => {};

/** The visitor's choice. It is remembered, but only a click may start the sound. */
export let loud = !!memory.get('64k-sound');
let ac: AudioContext | undefined;
/** This machine has no sound to give. It is asked once. */
let dumb = false;
let out: GainNode;
let echo: ConvolverNode;
let hum: BiquadFilterNode;
let voice: GainNode | undefined;
let block = -1;

/** One value goes to another without a click. */
const slide = (p: AudioParam, v: number, at = 0, k = 0.09) =>
  p.setTargetAtTime(v, (ac as AudioContext).currentTime + at, k);

/** Turns the sound on or off, and is silent while nobody looks at the page. */
function flip(): void {
  ran(flip);
  loud = !(loud && ac) && !dumb;
  memory.set('64k-sound', loud ? '1' : '');
  hush();
  sing([54, 52, 75]);
}
export const sound = safe(flip, quiet);
/** Brings everything in line with the choice. Before the first click there is only the button. */
export const hush = safe((clicked = true) => {
  if (loud && clicked && !ac)
    try {
      build();
    } catch {
      dumb = true;
      loud = false;
    }
  $$('.snd').forEach((b) => (b.ariaPressed = String(!!loud)));
  if (!ac) return;
  ac.resume().catch(quiet);
  slide(out.gain, loud && !document.hidden ? 2 : 0);
}, quiet);

const tap = () => new GainNode(ac as AudioContext, { gain: 0 });

function build(): void {
  ac = new AudioContext();
  // The last thing on the way: whatever is played, it never passes 0.35 of full scale.
  const top = new WaveShaperNode(ac, { curve: [-0.35, 0, 0.35] });
  top.connect(ac.destination);
  out = tap();
  out.connect(top);
  // The echo of this city is the city: every byte of the file, one after another, dying away.
  // It has to be made at the speed of the card, or the echo is refused.
  const room = ac.createBuffer(2, B.length, ac.sampleRate);
  [0, 1].forEach((side) =>
    room.getChannelData(side).forEach((_, i, d) => {
      d[i] = (B[i] - B[(i + 1 + side * 97) % B.length]) * Math.exp(-i / 9e3);
    }),
  );
  echo = new ConvolverNode(ac, { buffer: room });
  echo.connect(out);
  hum = new BiquadFilterNode(ac, { frequency: 300 });
  hum.connect(out);
}

/** Plays bytes as notes: the higher the house, the higher the note. */
function notes(bytes: ArrayLike<number>, gap = 0.07, gain = 0.1, wait = 0): void {
  if (!loud || !ac) return;
  for (let i = 0; i < Math.min(bytes.length, 16); i++) {
    // Five notes to an octave, so no two bytes are out of tune.
    const n = Math.floor(bytes[i] / 13);
    const t = wait + i * gap;
    // Two levels and nothing between them, like the print. The filter rounds the corners.
    const o = new OscillatorNode(ac, {
      type: 'square',
      frequency: 82 * 2 ** (Math.floor(n / 5) + [0, 3, 5, 7, 10][n % 5] / 12),
      detune: Math.random() * 14 - 7,
    });
    const f = new BiquadFilterNode(ac, { frequency: 1200 });
    const g = tap();
    slide(g.gain, gain * (1 - Math.random() * 0.2), t, 0.004);
    slide(g.gain, 0, t + 0.03, 0.09);
    o.connect(f).connect(g).connect(out);
    g.connect(echo);
    o.start();
    o.stop(ac.currentTime + t + 1);
  }
}
export const sing = safe(notes, quiet);

let loops: AudioBufferSourceNode[] = [];
/** The hum of the block under the camera: its 256 bytes, read round and round. Empty land is silent. */
export const drone = safe((o: number, near: number) => {
  if (!loud || !ac) return;
  slide(hum.frequency, 140 + 900 * near, 0, 0.3);
  const b = o & -256;
  if (o < 0 || b === block) return;
  block = b;
  if (voice) slide(voice.gain, 0, 0, 0.4);
  const run = B.subarray(b, b + 256);
  const mean = run.reduce((s, v) => s + v, 0) / 256;
  const loop = ac.createBuffer(1, 256, 44100);
  loop.getChannelData(0).forEach((_, i, d) => (d[i] = (run[i] - mean) / 128));
  voice = tap();
  voice.connect(hum);
  slide(voice.gain, 0.16, 0, 0.4);
  // The last block is heard out while the next one comes up.
  loops.forEach((s) => s.stop((ac as AudioContext).currentTime + 3));
  loops = [0.319, 0.3205].map((playbackRate) => {
    const s = new AudioBufferSourceNode(ac as AudioContext, {
      buffer: loop,
      loop: true,
      playbackRate,
    });
    s.connect(voice as GainNode);
    s.start();
    return s;
  });
}, quiet);

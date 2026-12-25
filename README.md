# 64K

![A city drawn in black and white dots, with one pink house that the visitor has built. Every house is one byte of the page.](docs/media/cover.jpg)

**[Open the site](https://samandarmansurkhodjaev2713.github.io/64k/)**

One HTML file, at most 65,536 bytes, that downloads itself and builds a city from its own bytes. A byte is a house: its height is the value, its eight windows are the bits. 64K is an invented hosting company for small sites, and its home page is the proof.

There are no libraries, fonts, pictures or styles from outside. Everything is black or white, except the visitor's own bytes: those are pink.

## What to try

- Write a name on the first screen. Its bytes become a house with that name on it, a wave of light runs from it over all the others, and the camera pulls back until the whole file is in view, and then the other 36 cities that a usual page would fill. Then it comes home, and the house stands beside the words, also after a reload. The receipt gains a line.
- Press “Touch the city” in the header, or under “The whole file” on a phone. Drag it, turn the wheel, pinch, or use the arrow keys, `+` and `-`. Escape gives the page back.
- Click any house. It rises, and a line leads to its character in the source.
- Move the pointer: windows light up under it, stay lit for a while along the way, and the sun follows. Without a pointer the light goes where the camera looks.
- Open the menu. It is a hex dump of the page, and the headlines in it stand at their real addresses.
- Turn the sound on with the ♪ in the header. The hum is the block of 256 bytes under the camera, every house under the pointer has its note, and your name is a tune.
- Drag sideways, with a mouse or a finger. The city turns, then swings back.
- Open `#/0x3A2F`, or any other address up to the end of the file.

## Run

Node 24 is needed.

```sh
npm ci
npm run dev        # http://127.0.0.1:5105, rebuilds on change
npm run build      # writes dist/index.html and prints the size of every part
npm run preview    # http://127.0.0.1:5205
npx playwright install chromium webkit
npm run check      # types, linter, formatting, build, tests
```

`dist/` can go to any static host. The server used here behaves like GitHub Pages: gzip, `404.html` with status 404, and the same site under `/64k/`.

## How the size is counted

The size is the number of bytes in `dist/index.html` before compression.

```sh
wc -c dist/index.html
```

The build prints the same number, writes it into the page, and exits with an error above 65,536. The page then counts itself: it calls `fetch(location.href)` and reads the body, which the browser has already unpacked. So gzip on the host changes the traffic and not the numbers. Tests compare the file on disk, the number in the text and single bytes on the screen.

The page has to state its own weight, and that statement has a weight too. The build repeats until both agree. Near a round number there may be no answer, because “999” is shorter than “1,000”, and then it adds a space.

The last whole block of 256 bytes always stays free: that is the land for the visitor's house. A test checks it.

## How it is built

| Path                              | What is there                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `scripts/build.ts`                | Joins styles, both languages, shader and script into one file and settles its size    |
| `src/city/bytes.ts`               | Reads the page, finds the parts and the addresses of elements                         |
| `src/city/map.ts`                 | Puts bytes on a Hilbert curve, 256 to a block                                         |
| `src/city/city.frag`              | The city: a ray walks a 256×256 map and skips low blocks; Bayer matrix; day and night |
| `src/city/paper.ts`               | The plan of the city for browsers without WebGL: one dot for one byte                 |
| `src/city/life.ts`                | Light, construction and demolition. A function that runs lights its own source        |
| `src/city/camera.ts`, `scenes.ts` | The flight, the bank, a view for each section                                         |
| `src/ui/pen.ts`, `glyphs.ts`      | The typeface, drawn from strokes                                                      |
| `src/ui/bits.ts`                  | The change of language, bit by bit                                                    |
| `src/ui/sound.ts`                 | Hum, notes and echo, all made of the file's bytes with Web Audio                      |
| `src/ui/`                         | Source panel, hex menu, buttons, forms                                                |
| `src/content/`                    | English and Russian, written separately                                               |

Addresses use the hash because a static host has exactly one real address here. Every section carries its address as an `id`, so the links also work without a script.

`noUncheckedIndexedAccess` is off in `tsconfig.json`. The code is mostly arithmetic on typed arrays, where the option would add a check to every byte.

## Measurements

MacBook Pro with M1 Pro, Chromium in a visible window on a 120 Hz screen, local server, December 2026. “Phone” is 390×844 with the processor slowed four times, on the same machine.

|                                                         | Desktop           | Phone             |
| ------------------------------------------------------- | ----------------- | ----------------- |
| Size of the file                                        | 65,246 bytes      |                   |
| Sent with gzip                                          | 28 KB             |                   |
| Largest contentful paint                                | 104 ms            | 296 ms            |
| Scrolling the home page: median, 95 %, slowest          | 8.3, 9.6, 17.8 ms | 8.3, 9.7, 10.3 ms |
| The house, the wave and the way out to 37 cities, 9.6 s | 8.3, 9.4, 10.4 ms | 8.3, 9.7, 18.3 ms |
| Way in: slowest frame                                   | 28 ms             | 85 ms             |
| Opening the menu: slowest frame                         | 33 ms             | 58 ms             |
| Changing the language: until the first letters          | 57 ms             | 105 ms            |
| Layout shift                                            | 0                 | 0                 |

The frame times are from 25 December 2026. Later changes touched only words and the tags in the head. The paint times are those of an earlier release.

The desktop paint time is from three loads without scrolling: 116, 104 and 104 ms. The headline is drawn as a path, so the browser counts the largest piece of text. When a script scrolls the page the browser goes on counting and reports the wall of source code six seconds later.

## Checked and not checked

`npm run check` runs in Chromium, WebKit and an iPhone-sized WebKit: the way to a finished deploy by mouse and by keyboard, a house with its name, the city in hand by drag and by keys, form errors, both languages, the 404 page, a subfolder, no WebGL, no sound card, sound at 44.1 and 48 kHz, a sound or a frame that fails, reduced motion, forbidden storage, no JavaScript, axe on ten pages, console errors, sideways scroll at eight sizes, words at every stop of the scroll, a page whose script is still on its way.

The page on GitHub Pages is byte for byte the file that was built.

One more file stands beside the page: `cover.jpg`, the picture that messengers show with a link. The page only names its address. It does not load it, and the picture is not part of the 64 KB.

Not checked: real phones, Firefox, screen readers used by a person, and machines without a graphics card since the name moved to the first screen.

Direction, motion and critique are in [`docs/`](docs). Sources are in [`CREDITS.md`](CREDITS.md).

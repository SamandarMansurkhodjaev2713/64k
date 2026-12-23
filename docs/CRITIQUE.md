# Critique

Six rounds on fresh frames. The last column says how the fix was checked.

| Round | Defect and place                                                                             | Solution                                                                                       | Check                                             |
| ----- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1     | First build: 65,759 bytes, 223 over the limit                                                | Headlines carry their own line plan in `<br>`, shader names are shortened at build time        | Test on the size of `dist/index.html`             |
| 1     | The far half of the city turned into grey noise in every wide view                           | Far houses get one tone per face, cameras moved closer                                         | Frames at 1440×900                                |
| 1     | The headline drew the letters “NBSP”                                                         | Non-breaking spaces are decoded before drawing                                                 | Frames in both languages                          |
| 1     | The sun became an egg near the edge of a wide lens                                           | The disc is drawn flat on the picture                                                          | Frames at 1440×900                                |
| 2     | “Eight windows”: the chosen house was lost among its neighbours                              | It lights up, and neighbours within five plots sink to a fifth of their height                 | Frame of the scene                                |
| 2     | Opening `#/0x…` jumped to the house of the headline instead of the asked byte                | A byte from the address outranks the section                                                   | Test “gzip on the host…” opens a byte by address  |
| 2     | The visitor's house was grey and small                                                       | Always lit, camera on the pavement, 14 units away                                              | Frame after building “Marta”                      |
| 3     | Small text in Times looked like a page whose styles did not load                             | Helvetica or Arial, bold for the lede and the controls                                         | Frames, desktop and phone                         |
| 3     | White labels of different widths formed a random staircase                                   | One slab per screen, its width counted in sixteenths of the window                             | Frames of all sections                            |
| 3     | Text vanished on night slabs: white slab, white letters, then black on black                 | The slab sets its own ink and paper                                                            | Frames, axe on ten pages                          |
| 3     | Docs were one long wall of text                                                              | Three sections with three cameras, each with an address                                        | Test “a section has its own address”              |
| 4     | Without WebGL the picture was four times coarser and unreadable                              | The processor prints a sketch at once and then the full picture, line by line, 14 ms per frame | Frames with WebGL off, test on the share of black |
| 4     | 320×640: the header ran past the right edge                                                  | The address button gives up its place below 380 px                                             | Frame, overflow test at eight sizes               |
| 4     | WebKit at 390×844: prices scrolled sideways by the width of the desktop table                | The slab never exceeds the screen                                                              | Overflow test in WebKit                           |
| 5     | Without a graphics card the text appeared after 4.3 s                                        | Drawing starts after the first paint                                                           | 1.2 to 2.1 s in the same software renderer        |
| 5     | In the same mode the city stayed at 224 pixels across                                        | Coarse only while flying, full resolution 200 ms after the camera rests                        | 40 to 57 frames per second in flight, up from 30  |
| 5     | Phone, prices: the plan was hidden behind the sliders that change it                         | The plan climbs as the page scrolls                                                            | Frames at three scroll positions                  |
| 6     | Without JavaScript the Russian header covered the English one, and dead buttons were visible | Headers stand in the flow, buttons that need the script are hidden                             | Full-page frame with scripts off                  |
| 6     | On a phone the source link was 21 px high and the receipt links 24 px                        | 44 px each                                                                                     | Heights measured on nine pages at 390×844         |
| 6     | The build could not settle when the free land was close to 1,000 bytes                       | A space is added until the stated size is true                                                 | Build at 999 free bytes; test on the stated size  |
| 6     | Phone, “Eight windows”: the hint spoke of arrows that are not on the screen                  | The hint is hidden there                                                                       | Contact sheet of the phone                        |

## Still weak

1. Views between two sections can be plain: a horizon and a wide field of roofs with no words.
2. On a phone the vacant lot has a long form, and the new house gets only the upper quarter of the screen.
3. On a phone the receipt covers most of its avenue since its links became 44 px high.
4. Below 380 px the address under the camera is hidden, so the menu is the only way to see addresses there.

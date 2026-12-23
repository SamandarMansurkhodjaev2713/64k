# Direction

**Feeling.** Looking down from a plane at a city and realising that you are flying over the page you are reading.

**The law.** One byte is one house. Its height is the value of the byte, its windows are the eight bits, its address is the offset in the file. Nothing in the picture is there for decoration: if a house is lit, that code is running or that text is being read. If a quarter is large, that part of the file is heavy.

**The scene people will send to each other.** The visitor writes a name on the vacant lot at the end of the file. Its bytes build a white house on the lit ground, the house stays, and the receipt gains a line.

## The one colour

Pink `#ff4ac4` means **yours**: what is under the hand, what is chosen, what the visitor has left behind. It has no other use, so nobody has to learn it.

| Where                | What is pink                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| City                 | Lit windows around the hand, and the light they throw on the houses next to them. Without a hand, the place the camera looks at: you are here |
| Way                  | Windows go out one by one, up to two seconds after the hand has left                                                                          |
| Header               | A square beside the address of that place, the page that is open                                                                              |
| Opened byte          | Its windows for good, the line from its roof, its character in the source                                                                     |
| Buttons, links, menu | Pressed, focused, under the pointer. At rest they are black and white                                                                         |
| Forms                | A checked box, the handle of a slider, a finished deploy                                                                                      |
| Receipt              | The line under the hand, and the visitor's own house                                                                                          |

Black on this pink reads at 7.0 to 1. Pink never carries words by itself. The light is printed with the first dots of the same matrix, so it is a tint of the print and not a film over it. The target is up to 5 % of the frame.

## Choices and reasons

| Choice                                                                         | Reason                                                                                                                                                                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The page downloads itself with `fetch(location.href)`                          | The numbers on screen are read from the file the visitor has, and not written by hand. Gzip on the host does not change them, because the browser unpacks the body first |
| Hash addresses, `#/ru/docs`, `#/0x3A2F`                                        | A static host answers an unknown path with status 404. History addresses would work only through that error page. The hash is honest: one file, one real address         |
| Bytes follow a Hilbert curve, 256 to a block                                   | Neighbours in the file stay neighbours in the city, so each part of the file is one solid quarter                                                                        |
| One bit per pixel, 8×8 Bayer matrix                                            | Ink, paper and one colour, and the threshold pattern stands still while the camera flies, unlike noise                                                                   |
| Quarters are printed in negative by turns                                      | Two colours give depth when they swap at a border. A lit window on a dark wall also reads better than a dark window on a light one                                       |
| Headlines are drawn from strokes in the file, small text is Helvetica or Arial | The own typeface costs 1,166 bytes and holds both alphabets. At 18 to 27 pixels a system grotesque is easier to read                                                     |
| One slab per screen on a sixteen-column grid                                   | The city is built in sixteens, so the text is too                                                                                                                        |
| No sound                                                                       | The city is made of paper and ink                                                                                                                                        |

## Storyboard, desktop

| Section                       | Camera                                                                                                                           | Print                            |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Every byte is a house         | Over the roofs of the stylesheet, horizon in view, sun behind the pointer, light under the hand                                  | Day                              |
| You are standing in this text | Between the roofs of the text that is being read, looking along its avenue to the moon                                           | Night                            |
| Sixteen by sixteen            | Straight down on the plan, with one block of 256 bytes lit                                                                       | Day                              |
| Eight windows, one letter     | One house at full height, its neighbours bow; a line leads to the character in the source                                        | Night in English, day in Russian |
| Lights on means running       | Low banked turn over the script, streets lit by running functions                                                                | Night                            |
| Downtown speaks Russian       | From outside the city, aslant and almost level with the ground, sun at the viewer's shoulder: Cyrillic towers with their windows | Day                              |
| The receipt                   | Above a long avenue, flying along it; cars are set bits                                                                          | Night                            |
| The usual page is 37 of these | From the houses of the first city the camera climbs until all 37 lie like stamps on a sheet, this page in the light              | Day                              |
| There is still room           | A rooftop at the edge of the vacant lot, then the pavement in front of the new house                                             | Night                            |
| Prices                        | A model of the visitor's own page weight, one city per 64 KiB                                                                    | Day                              |
| Docs                          | A low circle over the script, a plan, the avenue                                                                                 | Night, day, night                |
| Deploy                        | The far side of the lot, where the name of the repository builds a house, and loses it if the page is too heavy                  | Night                            |
| 404                           | The plot 0x194, cleared in front of the visitor                                                                                  | Night                            |

## Storyboard, phone

One screen, one thought. The slab takes the full width and stands low, the city takes the rest, and the subject of each camera moves up into the free half.

1. The headline and the lede, houses filling the lower half.
2. The roofs of the text and the moon above the slab, through a wider lens because the screen is narrow.
3. The plan above the slab.
4. One tall house above the slab, without the source panel: there is no room for both. A tap on any house opens the panel.
5. The receipt covers the avenue, the avenue runs out from under it.
6. Prices: the plan of the page climbs while the thumb reaches the sliders, so the result of a drag is always visible.
7. The vacant lot. When the house is built, the form folds into one line and the house has the screen to itself.

“Touch the city” gives the city to the fingers: one drags, two zoom, a tap opens a byte. Outside this mode scrolling is native.

## Models

None. The only model is the file.

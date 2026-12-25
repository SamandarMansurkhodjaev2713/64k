# Direction

**Feeling.** Looking down from a plane at a city and realising that you are flying over the page you are reading.

**The law.** One byte is one house. Its height is the value of the byte, its windows are the eight bits, its address is the offset in the file. Nothing in the picture is there for decoration: if a house is lit, that code is running or that text is being read. If a quarter is large, that part of the file is heavy.

**The scene people will send to each other.** You write your name, and it becomes a house, and its light runs over the whole file. The field stands on the first screen. The camera flies to the empty land at the end of the file, the bytes of the name go up one by one, and a wave leaves the house: day turns to night behind it, houses jump, windows light up. The camera leaves together with the wave, until all 64 KiB lie in one picture with a pink point in the corner. The house stays, and the receipt gains a line. The end of the page is the same way by hand: from that house to the whole file, and on to 37 of them.

The house stands at the edge and not in the middle of the city, because that is where the file ends. The address on the slab can be checked, and from the corner the wave has the longest way to go.

## The one colour

Pink `#ff4ac4` means **your bytes** and nothing else. Until a name is written the whole site is black and white, so the first pink thing on the page is made by the visitor.

| Where        | What is pink                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| First screen | The field from the first letter on, and the button, which wears the skyline of the name                            |
| City         | The windows of the visitor's house and the light it throws on the ground. The wave it sends out is black and white |
| 37 cities    | The corner where that house stands. The others are not yours                                                       |
| Receipt      | The line with the visitor's name                                                                                   |
| Deploy       | The house that the finished order has built                                                                        |

What is under the hand is printed in reverse, and the windows around it become clear. A chosen byte is a white tower with a white line to its character.

Black on this pink reads at 7.0 to 1. The light is printed with the first dots of the same matrix, so it is a tint of the print and not a film over it.

## Choices and reasons

| Choice                                                                         | Reason                                                                                                                                                                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The page downloads itself with `fetch(location.href)`                          | The numbers on screen are read from the file the visitor has, and not written by hand. Gzip on the host does not change them, because the browser unpacks the body first |
| Hash addresses, `#/ru/docs`, `#/0x3A2F`                                        | A static host answers an unknown path with status 404. History addresses would work only through that error page. The hash is honest: one file, one real address         |
| Bytes follow a Hilbert curve, 256 to a block                                   | Neighbours in the file stay neighbours in the city, so each part of the file is one solid quarter                                                                        |
| One bit per pixel, 8×8 Bayer matrix                                            | Ink, paper and one colour, and the threshold pattern stands still while the camera flies, unlike noise                                                                   |
| Quarters are printed in negative by turns                                      | Two colours give depth when they swap at a border. A lit window on a dark wall also reads better than a dark window on a light one                                       |
| Headlines are drawn from strokes in the file, small text is Helvetica or Arial | The own typeface costs 1,166 bytes and holds both alphabets. At 18 to 27 pixels a system grotesque is easier to read                                                     |
| One slab per screen on a sixteen-column grid, and it stands still              | The city is built in sixteens, so the text is too. The page scrolls the camera, not the words                                                                            |
| Sound is made of the file too, and is silent until its button is pressed       | The hum is the 256 bytes of the block under the camera, read round and round. The echo is the whole file, dying away. Every answer is a few bytes played as notes        |
| The city stands on still black water                                           | A page has an edge, and beyond it there is nothing of ours to show. In the water the same houses stand once more, so an empty edge becomes the deepest part of the print |
| A fast camera prints with larger dots                                          | A page in a hurry has fewer bits. The first dots of the way in are sixteen times larger, and they grow finer while the bytes arrive                                      |

## Storyboard, desktop

| Section                       | Camera                                                                                                          | Print                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Every byte is a house         | Low over the water, along the Cyrillic towers and against the sun. Later: in front of the visitor's own house   | Day                              |
| You are standing in this text | Between the roofs of the text that is being read, looking along its avenue to the moon                          | Night                            |
| Sixteen by sixteen            | Straight down on the plan, with one block of 256 bytes lit                                                      | Day                              |
| Eight windows, one letter     | One house at full height, its neighbours bow; a line leads to the character in the source                       | Night in English, day in Russian |
| Lights on means running       | Low banked turn over the script, streets lit by running functions                                               | Night                            |
| Downtown speaks Russian       | Where the two languages meet: over the low white English roofs to a black wall of towers twice as high          | Day                              |
| The receipt                   | Above a long avenue, flying along it; cars are set bits                                                         | Night                            |
| The whole file                | In front of the visitor's house, or of the empty land, and up until all of the file is in the picture           | Night                            |
| The usual page is 37 of these | Up again, turning, until all 37 lie like stamps on a sheet, this page in the light                              | Day                              |
| Prices                        | A model of the visitor's own page weight, one city per 64 KiB                                                   | Day                              |
| Docs                          | A low circle over the script, a plan, the avenue                                                                | Night, day, night                |
| Deploy                        | The far side of the lot, where the name of the repository builds a house, and loses it if the page is too heavy | Night                            |
| 404                           | The plot 0x194, cleared in front of the visitor                                                                 | Night                            |

## Storyboard, phone

The phone is a sheet with a caption. The words have the lowest third, from edge to edge: a headline and one or two sentences. They stand still while the city moves above them, and between them the city has the whole screen.

1. Towers, their reflection and a black sun, and below them the headline and the field for a name. The offer to deploy comes after the house is built, and from then on that house stands in this picture.
2. Among the roofs of the text, the moon at the end of the avenue. Then a flight with no words.
3. The plan, one block of it lit.
4. One tall house from the pavement to the top of the screen. The source panel opens with a tap.
5. The street of the function that draws the picture. Then a flight with no words.
6. Low English roofs and the towers of the Russian text behind them.
7. The receipt, without the column titles, over its avenue.
8. The visitor's house, the whole file, 37 files. Two screens of this have no words.

A tablet held upright gets this storyboard too, with larger text. A finger moved sideways turns the scene, and windows light up under it. Up and down belong to the scroll. A tap opens a byte. On a wide screen “Touch the city” also gives the plan to the hand: drag and zoom.

## Models

None. The only model is the file.

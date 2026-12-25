# Motion

Two things move: a plane that cannot stop at once, and houses made of data.

## The camera

- It **follows** the scroll as an exponential with a time constant of 150 ms. After 450 ms it has covered 95 % of the way. Scrolling back needs no separate animation.
- Between two sections half of the way is linear and half is a smoothstep, `(t + t²(3 − 2t)) / 2`. The camera never stands still under a moving hand.
- Distance is mixed as a **ratio**, `a·(b/a)ᵗ`: going from 19 units to 1,500 feels even all the way.
- Travelling adds height, `hop·sin²(πt)`. The hop is 7 units plus a twentieth of the ground distance, at most 14, on top of the height the cameras already have.
- **Bank** comes from the turn itself: `atan(turn rate × speed / 90)`, at most 0.55 rad, smoothed over 260 ms. A straight flight has no roll. In the code scene the horizon is tilted by 0.16 rad on purpose.
- Changing the page is one flight of 900 ms, cubic at both ends, 18 units of hop, the shorter way round. The new words are there in its first frame.
- A link to a section farther off than a screen and a half is the same flight. The page itself is at the new place at once: the scroll never travels through the sections in between.
- The **print** grows coarse with speed: up to eight times at the middle of a flight, and with a throw of the wheel faster than six screens a second. It is fine again 60 ms after the camera has slowed down.

## The houses

| Event                           | Duration                        | Rule                                                                                                                                                                                                |
| ------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Construction on the first visit | 30 bytes per millisecond        | The first quarter is there from the start, so the first picture is a city. A wave 2,600 houses long. Any key, wheel or tap finishes it. On later visits the city is simply there                    |
| A pressed button                | 160 ms down, 520 ms up          | The bytes of that very button fall together and rise from the first to the last. As long as the finger stays they stay down. A link waits 80 ms, so that the fall is seen; a key press goes at once |
| A chosen byte                   | 260 ms                          | Rises to 255, neighbours within five plots sink to a fifth                                                                                                                                          |
| The visitor's house             | 1,600 ms                        | Letter by letter, 1/48 of the rise apart                                                                                                                                                            |
| A deployed repository           | 520 ms up                       | Its name builds a house on the empty land. Over the limit the house falls in 160 ms                                                                                                                 |
| Light of a function             | Fades with a constant of 420 ms | A head of 26 bytes runs through the source of each function that has just run                                                                                                                       |

## The menu

The menu is a long sheet of hex. The sheet is folded along every line. Each line hangs on the one above it and falls open in 340 ms, 9 ms after its neighbour. Closing is the same film backwards, 1.7 times faster, from wherever the sheet is. All lines fold together, so it takes a fifth of a second. The page behind changes first, so the sheet folds back from the new place. Escape, a click past the lines and a push with a finger close it too. Under a pointer or in focus a headline reads itself out of its own bytes in 420 ms.

## The name becomes a house

| Time         | What happens                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 to 1.0 s   | The slab rolls up, a line at the foot of the screen says what has been built and where, the camera flies over the city to the empty land                                                                                                                                        |
| 0.8 to 4.3 s | The bytes go up one after another, the camera goes slowly round them, the name hangs on the house. It has the screen to itself for two seconds after it is finished                                                                                                             |
| from 4.3 s   | The camera leaves. Distance is mixed as a ratio, so it goes away evenly from 16 units to 430                                                                                                                                                                                    |
| 4.1 to 7.0 s | The wave. Its radius is `1600·t³`: it creeps along the first streets and crosses the last quarter in a blink. Houses under the front stand up to 2.2 times higher, windows behind it burn from a tenth of the way to all of it, in black and white: pink stays with the visitor |
| 7.0 to 7.4 s | The night has covered everything, and the whole file stands in one picture                                                                                                                                                                                                      |
| 7.4 s        | The slab opens with the address and the next button, and in 1,600 ms the camera is back at the first screen, where the new house stands beside the words                                                                                                                        |

The wave is three numbers for the shader: where it began and how far it is. Nothing is built or loaded for it, so its first frame costs as much as any other. A key, the wheel or a tap ends it after the first second. With reduced motion the house simply stands there.

## Words stand still

A slab opens where it stands when its section arrives, waits while the camera moves, and rolls up like a blind when the section is over: 200 ms, nine lines, in both directions. So it is never cut by the edge of the screen or by the header. One slab opens in the frame in which the one before it rolls up: there is no stop without words. The camera leaves a view a quarter of a screen before that and has arrived a quarter of a screen after it. An address leads to the arrived camera. A slab taller than the screen scrolls as on any page. With the keyboard focus inside, a slab stays open.

## The city in hand

“Touch the city” flies to a view from above in 900 ms and puts one line at the foot of the screen. A finger or the mouse drags the ground, arrows move it by a street, the wheel, two fingers, plus and minus change the distance by a fifth. The line leaves with the first pressed house. Escape closes the panel first and then gives the page back.

## A hand turns the scene

A drag sideways turns the camera round its subject, 2.4 radians for the width of the screen, through the same 150 ms of weight as every other movement. Left alone, the scene turns back in about three seconds.

## The light under the hand

- The spot follows the hand with a constant of 140 ms and never jumps. Its reach is 1.7 times the root of the distance to the camera, so it is a street from the pavement and a quarter from a plane.
- A window lights at once and goes out 0.3 to 2.2 seconds after the hand has left. The delay is fixed for every byte, so the way behind the hand goes dark house by house.
- Without a hand the spot stands where the camera looks and sways a little, once in 21 seconds.

## The way in

The words and the field are there from the beginning and never move. Everything else happens around them, in 2,000 ms, and every step of it is the page being loaded.

| Time         | What happens                                                                                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First paint  | The sun, the water and a row of towers made of the letters of the headline. They are a style and one path in the page itself, so they wait for nothing. The words come with the script, in the right language at once |
| 0 to 0.4 s   | The drawn city takes the place of the printed one, with dots three times too large                                                                                                                                    |
| 0 to 0.4 s   | The dots grow finer with every frame                                                                                                                                                                                  |
| 0.4 to 1.5 s | The bytes fall in the order they stand in the file, touch down as cubes and spring up to their values                                                                                                                 |
| up to 2 s    | The camera comes in over the water, slower and slower, and the last frame is the first screen                                                                                                                         |

Any key, wheel or tap ends it all at once.

## Buttons

The houses on a button grow by two fifths in 160 ms, four steps, when it is under the hand. A press moves it down by 3 px in the same frame and razes its houses. While a deploy runs, its button rebuilds them with every step of the log.

## Sound

| What happens               | What is played                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| The camera is over a block | Its 256 bytes as one wave, twice, a little apart. The nearer the houses, the brighter it is |
| The hand is on a house     | Its byte: the higher the house, the higher the note                                         |
| A letter is typed          | The byte of the letter                                                                      |
| The house is built         | The name, one note with every floor                                                         |
| A button is pressed        | Its last letters                                                                            |
| The menu                   | Four notes up, and the same four down                                                       |
| The language               | The name of the language                                                                    |
| A mistake in a form        | Two lowest notes                                                                            |

A byte has one of twenty notes, five to an octave, so no two bytes are out of tune. Every note is up to 7 cents and a fifth of its loudness away from the last one. The choice is remembered, but a page never starts to play before a click, and it is quiet while its tab is hidden.

## Sun and print

- The sun follows the pointer with a constant of 120 ms. Without a pointer it drifts slowly from side to side.
- Day turns to night as a front that runs from the camera to the horizon, so the print is never grey in between.

## Resting

There is one frame loop. While something moves it runs on every frame. When all is still it wakes every 32 ms for the traffic and the lights, and in a hidden tab it stops.

## Reduced motion

The order and the content are the same. The camera cuts to the middle of each view, the sun stands still, the city is already built, traffic does not move, the menu opens at once, a link does not wait. The loop sleeps until something is touched.

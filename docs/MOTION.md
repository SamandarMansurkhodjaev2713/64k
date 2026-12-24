# Motion

Two things move: a plane that cannot stop at once, and houses made of data.

## The camera

- It **follows** the scroll as an exponential with a time constant of 150 ms. After 450 ms it has covered 95 % of the way. Scrolling back needs no separate animation.
- Between two sections half of the way is linear and half is a smoothstep, `(t + t²(3 − 2t)) / 2`. The camera never stands still under a moving hand.
- Distance is mixed as a **ratio**, `a·(b/a)ᵗ`: going from 19 units to 1,500 feels even all the way.
- Travelling adds height, `hop·sin²(πt)`. The hop is 7 units plus a twentieth of the ground distance, at most 14, on top of the height the cameras already have.
- **Bank** comes from the turn itself: `atan(turn rate × speed / 90)`, at most 0.55 rad, smoothed over 260 ms. A straight flight has no roll. In the code scene the horizon is tilted by 0.16 rad on purpose.
- Changing the page is one flight of 1,500 ms, cubic at both ends, 18 units of hop, the shorter way round.

## The houses

| Event                           | Duration                            | Rule                                                                                                                                                     |
| ------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Construction on the first visit | 34 bytes per millisecond, about 2 s | Never ahead of the bytes that have arrived. A wave 2,600 houses long. Any key, wheel or tap finishes it. It is not repeated in the same tab              |
| A pressed button                | 160 ms down, 520 ms up              | The bytes of that very button fall together and rise from the first to the last. A link waits 230 ms, so that the fall is seen; a key press goes at once |
| A chosen byte                   | 260 ms                              | Rises to 255, neighbours within five plots sink to a fifth                                                                                               |
| The visitor's house             | 1,600 ms                            | Letter by letter, 1/48 of the rise apart                                                                                                                 |
| A deployed repository           | 520 ms up                           | Its name builds a house on the empty land. Over the limit the house falls in 160 ms                                                                      |
| Light of a function             | Fades with a constant of 420 ms     | A head of 26 bytes runs through the source of each function that has just run                                                                            |

## The menu

The menu is a long sheet of hex. The sheet is folded along every line. Each line hangs on the one above it and falls open in 340 ms, 9 ms after its neighbour. Closing is the same film backwards, 1.7 times faster, from wherever the sheet is, and only then does the page fly to the chosen place. Under a pointer or in focus a headline reads itself out of its own bytes in 420 ms.

## The name becomes a house

| Time         | What happens                                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0 to 1.1 s   | The slab rolls up, the camera flies over the city to the empty land                                                                                                                                                            |
| 0.9 to 2.5 s | The bytes go up one after another, the camera goes slowly round them                                                                                                                                                           |
| from 2.3 s   | The camera leaves. Distance is mixed as a ratio, so it goes away evenly from 16 units to 430                                                                                                                                   |
| 2.5 to 6.6 s | The wave. Its radius is `1600·t³`: it creeps along the first streets and crosses the last quarter in a blink. Houses under the front stand up to 2.2 times higher, windows behind it burn from a tenth of the way to all of it |
| 6.6 s        | The night has covered everything, the slab opens with the address of the house. The picture stays until the page is scrolled                                                                                                   |

The wave is three numbers for the shader: where it began and how far it is. Nothing is built or loaded for it, so its first frame costs as much as any other. A key, the wheel or a tap ends it after the first second. With reduced motion the house simply stands there.

## Words stand still

A slab opens where it stands when its section arrives, waits while the camera moves, and rolls up like a blind when the section is over: 200 ms, nine lines, in both directions. So it is never cut by the edge of the screen or by the header. A slab taller than the screen scrolls as on any page. With the keyboard focus inside, a slab stays open.

## A hand turns the scene

A drag sideways turns the camera round its subject, 2.4 radians for the width of the screen, through the same 150 ms of weight as every other movement. Left alone, the scene turns back in about three seconds.

## The light under the hand

- The spot follows the hand with a constant of 140 ms and never jumps. Its reach is 1.7 times the root of the distance to the camera, so it is a street from the pavement and a quarter from a plane.
- A window lights at once and goes out 0.3 to 2.2 seconds after the hand has left. The delay is fixed for every byte, so the way behind the hand goes dark house by house.
- Without a hand the spot stands where the camera looks and sways a little, once in 21 seconds.

## The way in

The camera flies down an avenue while the bytes fall, 2,300 ms, slower and slower. The slab with the headline is the last house: it drops at 800 ms, lands in 330 ms and bounces once. Any key, wheel or tap ends it all at once.

## Buttons

The houses on a button grow by two fifths in 160 ms, four steps, when it is under the hand. A press moves it down by 3 px in the same frame and razes its houses. While a deploy runs, its button rebuilds them with every step of the log.

## Sun and print

- The sun follows the pointer with a constant of 120 ms. Without a pointer it drifts slowly from side to side.
- Day turns to night as a front that runs from the camera to the horizon, so the print is never grey in between.

## Resting

There is one frame loop. While something moves it runs on every frame. When all is still it wakes every 32 ms for the traffic and the lights, and in a hidden tab it stops.

## Reduced motion

The order and the content are the same. The camera cuts to the middle of each view, the sun stands still, the city is already built, traffic does not move, the menu opens at once, a link does not wait. The loop sleeps until something is touched.

# Motion

Two things move: a plane that cannot stop at once, and houses made of data.

## The camera

- It **follows** the scroll as an exponential with a time constant of 150 ms. After 450 ms it has covered 95 % of the way. Scrolling back needs no separate animation.
- Between two sections half of the way is linear and half is a smoothstep, `(t + t²(3 − 2t)) / 2`. The camera never stands still under a moving hand.
- Distance is mixed as a **ratio**, `a·(b/a)ᵗ`: going from 19 units to 1,500 feels even all the way.
- Travelling adds height, `hop·sin²(πt)`. The hop is 5 units plus an eighth of the ground distance, at most 26.
- **Bank** comes from the turn itself: `atan(turn rate × speed / 90)`, at most 0.55 rad, smoothed over 260 ms. A straight flight has no roll. In the code scene the horizon is tilted by 0.16 rad on purpose.
- Changing the page is one flight of 1,500 ms, cubic at both ends, 18 units of hop, the shorter way round.

## The houses

| Event                           | Duration                            | Rule                                                                                                                                        |
| ------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Construction on the first visit | 34 bytes per millisecond, about 2 s | Never ahead of the bytes that have arrived. A wave 2,600 houses long. Any key, wheel or tap finishes it. It is not repeated in the same tab |
| A pressed button                | 160 ms down, 520 ms up              | The bytes of that very button fall together and rise from the first to the last                                                             |
| A chosen byte                   | 260 ms                              | Rises to 255, neighbours within five plots sink to a fifth                                                                                  |
| The visitor's house             | 1,600 ms                            | Letter by letter, 1/48 of the rise apart                                                                                                    |
| Light of a function             | Fades with a constant of 420 ms     | A head of 26 bytes runs through the source of each function that has just run                                                               |

## Sun and print

- The sun follows the pointer with a constant of 120 ms. Without a pointer it drifts slowly from side to side.
- Day turns to night as a front that runs from the camera to the horizon, so the print is never grey in between.

## Resting

There is one frame loop. While something moves it runs on every frame. When all is still it wakes every 80 ms for the traffic and the lights, and in a hidden tab it stops.

## Reduced motion

The order and the content are the same. The camera cuts to the middle of each view, the sun stands still, the city is already built, traffic does not move. The loop sleeps until something is touched.

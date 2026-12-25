#version 300 es
precision highp float;
precision highp int;
// Everything the page tells the shader. The build writes each name as its place in the array.
uniform vec3 D[11];
uniform highp usampler2D plots, roofs;
out vec4 ink;

const float TALL = 13., GAP = .13;
const vec3 ALIVE = vec3(1, .29, .77);   // the one colour: the visitor's own bytes

float hit, side;   // what the last walk met: distance, and 0 ground, 1 roof, 2 3 walls
uvec4 plot;        // height, light, byte, quarter
ivec2 cell;
bool paved;        // an avenue, or land outside the city
float lift, high;  // foot and height of the house: a byte is in the air before it stands

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

float edge(vec2 g, vec2 c, float s, vec2 d) {
  vec2 e = ((c + step(0., d)) * s - g) / d;
  return min(e.x, e.y);
}

// How far behind the front of the wave a point is.
float passed(vec2 p) { return wave.z - length(p - wave.xy); }

// Crosses a whole block in one stride while the ray is above its tallest roof,
// and goes building by building only below it.
bool walk(vec3 p, vec3 d, int steps) {
  d += vec3(equal(d, vec3(0))) * 1e-6;
  float sky = built < 1.5e5 ? 40. : wave.z > 0. ? 30. : TALL, t = p.y > sky && d.y < 0. ? (sky - p.y) / d.y : 0.;
  side = -1.;
  for (int i = 0; i < steps; i++) {
    vec3 q = p + d * t;
    if (q.y > sky && d.y >= 0.) return false;
    vec2 b = floor(q.xz / 17.), k = floor(b / 17.), l = b - k * 17.;
    // The seventeenth block is a green belt between two copies of the file.
    float grown = clamp(cities - k.y * 6. - k.x, 0., 1.);
    bool in_ = min(k.x, k.y) >= 0. && k.x < 6. && max(l.x, l.y) < 16. && grown > 0.;
    uvec2 roof = texelFetch(roofs, ivec2(l), 0).rg;
    // Bytes land in the order they stand in the file: the second channel is the block's own number.
    float age = (built - float(roof.g) * 256.) / 24000.;
    float top = !in_ || age < 0. ? 0. : age < 2.2 ? sky : float(roof.r) / 255. * TALL * grown * (wave.z > 0. ? 2.2 : 1.);
    float s = edge(q.xz, b, 17., d.xz) + .002;
    if (q.y > top && q.y + d.y * s > top) { t += s; continue; }
    if (!in_) { hit = -p.y / d.y; side = 0.; paved = true; plot = uvec4(0, 0, 0, 63); return true; }
    vec2 c = floor(q.xz), m = c - b * 17.;
    paved = max(m.x, m.y) > 15.;
    cell = ivec2(l * 16. + m);
    plot = paved ? uvec4(0, 0, 0, texelFetch(plots, ivec2(l * 16. + min(m, 15.)), 0).a & 63u) : texelFetch(plots, cell, 0);
    float h = float(plot.r) / 255. * TALL * grown;
    lift = 0.;
    if (wave.z > 0.) {                    // the houses it passes jump up and come down
      float x = passed(c) / (5. + wave.z * .07);
      h *= 1. + min(1.2, wave.z * .03 - .3) * exp(-x * x) * step(10., wave.z);
    }
    if (age < 2.2 && h > 0.) {
      // It falls as a cube, touches down, then springs up to its value.
      float a = age - hash(float(cell.x + cell.y * 256)) * .6;
      if (a < 1.) lift = 38. * (1. - a * a), h = a < 0. ? 0. : 1.;
      else a -= 1., h = mix(1., h, 1. - exp(-a * 9.) * cos(a * 15.));
    }
    high = h;
    if (h > 0.) {
      float g = plot.a > 127u ? 0. : GAP;
      vec3 x = (vec3(c.x + g, lift, c.y + g) - p) / d, y = (vec3(c.x + 1. - g, lift + h, c.y + 1. - g) - p) / d;
      vec3 n = min(x, y), f = max(x, y);
      float a = max(max(n.x, n.y), n.z), z = min(min(f.x, f.y), f.z);
      if (z > a && a > .001) { hit = a; side = a == n.y ? 1. : a == n.x ? 2. : 3.; return true; }
    }
    s = edge(q.xz, c, 1., d.xz) + .0006;
    if (q.y + d.y * s <= 0.) { hit = -p.y / d.y; side = 0.; return true; }
    t += s;
  }
  return false;
}

// Ordered Bayer matrix, 8 by 8, by interleaving bits.
float bayer(ivec2 p) {
  int x = p.x ^ p.y, y = p.y, v = 0;
  for (int i = 0; i < 3; i++) v = v << 2 | (x >> i & 1) << 1 | (y >> i & 1);
  return (float(v) + .5) / 64.;
}

void main() {
  // The faster the camera, the larger the dots: a page in a hurry has fewer bits.
  ivec2 fc = ivec2(gl_FragCoord.xy / coarse);
  vec2 uv = ((vec2(fc) + .5) * coarse * 2. - res) / res.y - shift;
  vec3 d = normalize(fwd * lens + right * uv.x + up * uv.y), o = eye;
  float k, far = 1e4, wet = 1., trip = 0.; // k: 0 is ink, 1 is paper
  bool turned = false, alive = false, his = false; // a quarter printed in reverse; a burning window; in colour
  bool line = false;                       // a line of the engraving on the water
  float warm = 0.;                         // light that the visitor's house throws on its neighbours
  bool got = walk(o, d, 300);
  if (got && plot.a == 63u) {
    // The city stands in still water, and there is another below. The reflection is cut the way
    // engravers cut it: a line of sky between two lines of city, wider and wider towards the eye.
    trip = hit;
    o += d * hit;
    wet = min(1., .1 + 1.1 * pow(1. - abs(d.y), 3.));
    d.y = -d.y;
    line = fract(log(dot(o - eye, fwd)) * 7. + time * .2 + sin(o.x + o.z + time) * .2) < .3;
    got = !line && walk(o, d, 150);
  }
  if (!got) {
    // The disc is drawn flat on the picture: a wide lens would pull it into an egg.
    float z = dot(sun, fwd), a = line ? 9. : trip > 0. ? length(d - sun) * lens : z > 0. ? length(uv - vec2(dot(sun, right), dot(sun, up)) / z * lens) : 9.;
    k = 1.02 - .2 * exp(-max(d.y, 0.) * 16.) - .5 * exp(-a * 3.6);
    turned = wave.z > 400.;
    if (a < .125) k = 0.;
    else if (a < .15) k = 1.;
  } else {
    float s = side, t = hit, h = high, foot = lift, px = (t + trip) * coarse / (res.y * .5 * lens);
    bool road = paved;
    uvec4 v = plot;
    ivec2 at = cell;
    vec3 q = o + d * t, n = s < 2. ? vec3(0, s == 1. ? -sign(d.y) : 1., 0) : s == 2. ? vec3(-sign(d.x), 0, 0) : vec3(0, 0, -sign(d.z));
    vec2 f = fract(q.xz);
    far = t + trip;
    warm = .7 - length(q.xz - lamp.xy) / lamp.z;
    float lit = max(dot(n, sun), 0.), glow = float(v.g) / 255.;
    if (lit > 0. && px < .075 && walk(q + n * .004 - d * .002, sun, 90)) lit = 0.;
    uint part = v.a & 63u;
    turned = part < 8u && (213 >> part & 1) == 1;   // neighbours differ, one bit for each
    if (s == 0.) {
      k = lit > 0. ? .9 : .04;
      if (road) {                             // traffic: each car is a set bit of the file
        vec2 b = mod(q.xz, 17.);
        bool along = b.y >= 16.;
        float w = (along ? b.y : b.x) - 16., l = along ? q.x : q.z, way = w > .5 ? 1. : -1.;
        float line = floor(along ? q.z : q.x) * 2. + way;
        l = l * 1.6 - time * way * (1.6 + 2.4 * hash(line));
        int j = int(floor(l));
        uint c = texelFetch(plots, ivec2(j >> 3 & 255, int(line) & 255), 0).b;
        bool car = (int(c) >> (j & 7) & 1) == 1 && fract(l) > .2 && abs(abs(w - .5) - .25) < .1;
        if (min(b.x, b.y) < 16.) {
          if (abs(w - .5) < max(.02, px * .4) && fract((along ? q.x : q.z) * 2.) > .5) k = 1. - k;
          if (car) k = lit > 0. ? 0. : 1.;
        }
      } else if (part == uint(land)) {             // the vacant lot: one peg per empty plot
        k = length(f - .5) < .08 && px < .1 ? 0. : lit > 0. ? 1. : .3;
      }
    } else {
      vec2 e = s == 1. ? min(f, 1. - f) : vec2(s == 2. ? min(f.y, 1. - f.y) : min(f.x, 1. - f.x), 9);
      float rim = min(e.x, e.y) - (v.a > 127u ? 0. : GAP);
      if (s == 1.) k = lit > 0. ? 1. : d.y > 0. ? .05 : .66;
      else {
        k = lit > 0. ? .28 + .5 * lit : .03;
        // Eight windows up the wall, one for each bit of the byte. Lit is one.
        float y = (q.y - foot) / h * 8., w = s == 2. ? f.y : f.x;
        bool bit = (int(v.b) >> clamp(int(y), 0, 7) & 1) == 1;
        if (glow > .1) k = 1.;
        // Behind the wave most windows go out soon, and a few stay lit for long.
        // The other cities of a heavy page are not the visitor's.
        float w0 = passed(q.xz), l = fract(y), c = k > .3 ? 0. : 1.;
        his = v.a > 127u;
        bool own = max(q.x, q.z) < 272. && (his || w0 > 0. && w0 < wave.z * (.1 + pow(hash(float(at.x + at.y * 256)), 6.)));
        // From near a wall has storeys.
        if (l < px * 1.5 && px < .04) k = mix(k, c, .4);
        // Farther off his windows grow, or they would be single specks of colour.
        bool pane = abs(l - .5) < .27 + (own ? px : 0.) && abs(w - .5) < .2 + (own ? px : 0.);
        rim = min(rim, h + foot - q.y);
        // From afar the whole wall of an opened house is one window.
        alive = own && (pane && bit || px > .3);
        if (alive) k = rim = 1.;
        else if (own && pane) k = 0.;
        // Under the hand every window is as clear as print can make it.
        else if (pane && (v.a & 64u) > 0u) k = bit ? c : 1. - c;
        // A dark window is a frame, or a house of zeros would be a blank wall.
        else if (pane) k = mix(k, c, bit ? 1. : abs(l - .5) > .23 - px || abs(w - .5) > .16 - px ? .55 : .1);
      }
      if (glow > .1 && s == 1.) k = 0.;
      else if (rim < px * 1.2) k = s == 1. || k > .3 ? 0. : .5;
    }
    // Far away a window is smaller than a dot of ink, and a city of them would be noise. There the
    // roofs are printed flat, on one level and in three tones. When they grow too small for that,
    // one stands for four, and for four again, so a house is never less than a few dots.
    if (!alive && px > .045 && (s > 0. || built > 1.5e5)) {
      float e = log2(px * 5. / sqrt(abs(d.y) + .03)), z = exp2(clamp(ceil(e), 0., 4.));
      vec2 p = (q - d * (q.y - 4.) / d.y).xz, b = floor(p / 17.), m = p - b * 17., c = floor(m / z), r = m / z - c;
      r = min(r, 1. - r);
      uvec2 h = texelFetch(plots, ivec2(mod(b, 17.) * 16. + min(c * z, 15.)), 0).rg;
      // Seen from the side, or while it is ten dots wide, a house keeps its body, and only its
      // windows go.
      e = mix(mix(mix(s == 1. ? .9 : s == 2. ? .12 : .5, .5, smoothstep(.12, .3, px)), max(m.x, m.y) > 16. || min(r.x, r.y) < GAP ? .05 : h.r + h.g > 95u ? 1. : h.r > 50u ? .5 : .2, smoothstep(.12, .2, abs(d.y)) * smoothstep(.075, .09, px)), .95, smoothstep(4., 5., e));
      k = mix(k, e, smoothstep(.045, .075, px));
    }
  }
  // Night does not fade in: it runs over the city from the camera to the horizon.
  // The wave takes the night with it.
  if (far < 90. * night / (1.001 - night) || got && passed(o.xz + d.xz * (far - trip)) > 0.) turned = !turned;
  if (turned && !alive) k = 1. - k;
  k *= wet;
  // The colour takes the first dots of the same matrix, so lit paper stays an even print.
  float dot_ = bayer(fc);
  ink = vec4(step(dot_, k) * (alive && his || dot_ < warm * k ? ALIVE : vec3(1)), 1);
}

#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
uniform vec2 res, shift, land;
uniform vec3 eye, sun, right, up, fwd;
uniform float lens, night, time, cities;
uniform usampler2D plots, roofs;
out vec4 ink;

const float TALL = 13., GAP = .13;

float hit, side;   // what the last walk met: distance, and 0 ground, 1 roof, 2 3 walls
uvec4 plot;        // height, light, byte, quarter
ivec2 cell;
bool paved;        // an avenue, or land outside the city

float edge(vec2 g, vec2 c, float s, vec2 d) {
  vec2 e = ((c + step(0., d)) * s - g) / d;
  return min(e.x, e.y);
}

// Crosses a whole block in one stride while the ray is above its tallest roof,
// and goes building by building only below it.
bool walk(vec3 p, vec3 d, int steps) {
  d += vec3(equal(d, vec3(0))) * 1e-6;
  float t = p.y > TALL && d.y < 0. ? (TALL - p.y) / d.y : 0.;
  side = -1.;
  for (int i = 0; i < steps; i++) {
    vec3 q = p + d * t;
    if (q.y > TALL && d.y >= 0.) return false;
    vec2 b = floor(q.xz / 17.), k = floor(b / 17.), l = b - k * 17.;
    // The seventeenth block is a green belt between two copies of the file.
    float grown = clamp(cities - k.y * 6. - k.x, 0., 1.);
    bool in_ = k.x >= 0. && k.y >= 0. && k.x < 6. && l.x < 16. && l.y < 16. && grown > 0.;
    float top = in_ ? float(texelFetch(roofs, ivec2(l), 0).r) / 255. * TALL * grown : 0.;
    float s = edge(q.xz, b, 17., d.xz) + .002;
    if (q.y > top && q.y + d.y * s > top) { t += s; continue; }
    if (!in_) { hit = -p.y / d.y; side = 0.; paved = true; plot = uvec4(0, 0, 0, 255); return true; }
    vec2 c = floor(q.xz), m = c - b * 17.;
    paved = m.x > 15. || m.y > 15.;
    cell = ivec2(l * 16. + m);
    plot = paved ? uvec4(0, 0, 0, texelFetch(plots, ivec2(l * 16. + min(m, 15.)), 0).a & 127u) : texelFetch(plots, cell, 0);
    float h = float(plot.r) / 255. * TALL * grown;
    if (h > 0.) {
      float g = plot.a > 127u ? 0. : GAP;
      vec3 x = (vec3(c.x + g, 0, c.y + g) - p) / d, y = (vec3(c.x + 1. - g, h, c.y + 1. - g) - p) / d;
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
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - res) / res.y - shift;
  vec3 d = normalize(fwd * lens + right * uv.x + up * uv.y);
  float k, far = 1e4;                      // k: 0 is ink, 1 is paper
  bool turned = false;                     // a quarter printed in reverse
  if (!walk(eye, d, 300)) {
    // The disc is drawn flat on the picture: a wide lens would pull it into an egg.
    float z = dot(sun, fwd), a = z > 0. ? length(uv - vec2(dot(sun, right), dot(sun, up)) / z * lens) : 9.;
    k = 1.02 - .2 * exp(-max(d.y, 0.) * 16.) - .5 * exp(-a * 3.6);
    if (a < .125) k = 0.;
    else if (a < .15) k = 1.;
  } else {
    float s = side, t = hit, px = t / (res.y * .5 * lens);
    bool road = paved;
    uvec4 v = plot;
    ivec2 at = cell;
    vec3 q = eye + d * t, n = s == 1. || s == 0. ? vec3(0, 1, 0) : s == 2. ? vec3(-sign(d.x), 0, 0) : vec3(0, 0, -sign(d.z));
    vec2 f = fract(q.xz);
    far = t;
    float lit = max(dot(n, sun), 0.), glow = float(v.g) / 255.;
    if (lit > 0. && t < 400. && walk(q + n * .004 - d * .002, sun, 90)) lit = 0.;
    uint part = v.a & 127u;
    turned = part < 8u && (213 >> part & 1) == 1;   // neighbours differ, see PRINTED in walk.ts
    float fine = glow > .1 ? 1. : 1. - smoothstep(.045, .13, px);      // detail that would only flicker far away
    if (s == 0.) {
      k = lit > 0. ? .9 : .04;
      if (part == 127u) {                            // land nobody has: a survey cross every block
        vec2 g = abs(fract(q.xz / 17.) - .5) * 17.;
        if (min(g.x, g.y) < max(.05, px * .7) && max(g.x, g.y) < 1.1) k = 1. - k;
      } else if (road) {                             // traffic: each car is a set bit of the file
        vec2 b = mod(q.xz, 17.);
        bool along = b.y >= 16.;
        float w = (along ? b.y : b.x) - 16., l = along ? q.x : q.z, way = w > .5 ? 1. : -1.;
        float line = floor(along ? q.z : q.x) * 2. + way;
        l = l * 1.6 - time * way * (1.6 + 2.4 * hash(line));
        int o = int(floor(l));
        uint c = texelFetch(plots, ivec2(o >> 3 & 255, int(line) & 255), 0).b;
        bool car = (int(c) >> (o & 7) & 1) == 1 && fract(l) > .2 && abs(abs(w - .5) - .25) < .1;
        if (!(b.x >= 16. && b.y >= 16.)) {
          if (abs(w - .5) < max(.02, px * .4) && fract(l * .0 + (along ? q.x : q.z) * 2.) > .5) k = 1. - k;
          if (car) k = lit > 0. ? 0. : 1.;
        }
      } else if (part == uint(land.x)) {             // the vacant lot: one peg per empty plot
        k = length(f - .5) < max(.07, px * .6) ? 0. : lit > 0. ? 1. : .3;
      }
    } else {
      vec2 e = s == 1. ? min(f, 1. - f) : vec2(s == 2. ? min(f.y, 1. - f.y) : min(f.x, 1. - f.x), 9);
      float rim = min(e.x, e.y) - (v.a > 127u ? 0. : GAP), h = float(v.r) / 255. * TALL;
      if (s == 1.) k = lit > 0. ? 1. : .66;
      else {
        k = lit > 0. ? .28 + .5 * lit : .03;
        // Eight windows up the wall, one for each bit of the byte. Lit is one.
        float y = q.y / h * 8., w = s == 2. ? f.y : f.x;
        bool bit = (int(v.b) >> clamp(int(y), 0, 7) & 1) == 1;
        if (glow > .1) k = 1.;
        if (abs(fract(y) - .5) < .27 && abs(w - .5) < .2) k = mix(k, bit ? (k > .3 ? 0. : 1.) : k > .3 ? k * .7 : .12, fine);
        rim = min(rim, h - q.y);
      }
      if (glow > .1 && s == 1.) k = 0.;
      else if (rim < px * 1.2 && fine > .3) k = s == 1. || k > .3 ? 0. : .5;
    }
    // From far away a house is smaller than a dot of ink: print the quarter, keep its avenues.
    if (part < 64u && glow < .1) k = mix(k, s == 1. ? .96 : road ? 0. : .3, smoothstep(.07, .3, px) * .88), k = mix(k, .92, smoothstep(.5, 1.4, px));
    else if (part > 64u) k = mix(k, .82, 1. - exp(-t * t / 90000.));
  }
  // Night does not fade in: it runs over the city from the camera to the horizon.
  float front = night >= 1. ? 1e9 : night <= 0. ? -1. : 90. * night / (1.001 - night);
  if (far < front) turned = !turned;
  if (turned) k = 1. - k;
  ink = vec4(vec3(step(bayer(ivec2(gl_FragCoord.xy)), k)), 1);
}

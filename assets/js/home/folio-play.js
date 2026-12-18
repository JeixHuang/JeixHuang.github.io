/* Animated visual abstracts. Scenes use the player's clock, including during seeks. */
(() => {
  'use strict';
  const films = window.paperFilms ||= {};
  const { sin, cos, PI, sqrt, abs } = Math;
  const tau = PI * 2;
  const sans = '"Hanken Grotesk", "PingFang SC", sans-serif';
  const mono = '"JetBrains Mono", monospace';
  const limit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const ease = (t, a, b) => {
    const u = limit((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  const interval = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d);
  const series = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n, i));
  function random(seed) {
    return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  }
  function palette(s) {
    const [paper, ink, gray, orange, blue] = s.dark
      ? ['#111317', '#f4f5fa', '#a2aabb', '#ff965e', '#83b5ff']
      : ['#ffffff', '#17191f', '#596372', '#ee672d', '#3968b5'];
    return {paper, ink, gray, orange, blue};
  }
  function fade(c, k, render) {
    if (k < 0.002) return;
    c.save();
    c.globalAlpha *= limit(k);
    render();
    c.restore();
  }
  function curve(c, points, color, w = 1.5, fill) {
    c.beginPath();
    for (const p of points) c.lineTo(p[0], p[1]);
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    if (color) { c.lineWidth = w; c.strokeStyle = color; c.stroke(); }
  }
  function dot(c, p, r, fill, stroke, w = 1.4) {
    c.beginPath(); c.arc(p[0], p[1], r, 0, tau);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = w; c.strokeStyle = stroke; c.stroke(); }
  }
  function gradient(c, a, b, ...colors) {
    const g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function label(c, text, x, y, size, color, align = 'left', weight = 550, font = sans) {
    c.font = weight + ' ' + size + 'px ' + font;
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
    c.fillText(text, x, y);
  }
  // A right-handed stage. z is elevation, positive y moves away from the lens.
  function lens(yaw, angle, f, cx, cy, focal = Infinity) {
    const a = cos(yaw), b = sin(yaw), h = cos(angle), v = sin(angle);
    return (x, y, z = 0) => {
      const d = y * a - x * b;
      const k = f / (1 + (d * h - z * v) / focal);
      return [cx + (x * a + y * b) * k, cy - (d * v + z * h) * k, k];
    };
  }

  // SWE-Shift Table 2 matched pairs (hundredths of %)
  const results = [
    ['GPT-6 Astra', 6735, 2479], ['Claude Fable 5.1', 6201, 1833], ['Claude Opus 5', 5376, 1609],
    ['GPT-5.6 Sol', 4622, 1256], ['Kimi-K3', 3141, 1209], ['DeepSeek V4-Pro', 2937, 1029],
    ['DeepSeek V4-Flash', 2365, 863], ['Kimi-K2.6', 2050, 797], ['MiniMax-M3', 1984, 597],
    ['GLM-5.3-Flash', 1950, 675], ['MiniMax-M2.7', 1947, 591], ['Devstral 2-123B', 1944, 529],
    ['Agents-A1', 1463, 572], ['Qwen3.8-27B', 1317, 543], ['MiMo V2.5-Pro', 1203, 361],
    ['Qwen3-30B-A3B', 1123, 116], ['Qwen3-Coder-Next', 1071, 412]
  ];
  const percent = n => (n / 100).toFixed(2) + '%';
  function highlightedAgent(s) {
    return s.picked ? s.pick : s.t < 11.7 || s.t > 16 ? 0 : s.t < 13.9 ? 4 : 13;
  }
  films.swe = {
    duration: 20,
    pick: results.map(([name]) => [name, name]),
    readout(s) {
      const [name, a, b] = results[highlightedAgent(s)];
      return name + '   ' + percent(a) + ' → ' + percent(b) + '   −' +
        ((a - b) / 100).toFixed(2) + (s.zh ? ' 个百分点' : ' pp');
    },
    draw(c, s) {
      const {t, zh, material} = s, {gray, orange, blue, ink, paper} = palette(s);
      const selected = s.pick || 0;
      const sweep = interval(t, 3.1, 8, 16, 20);
      const chart = interval(t, 7, 10.8, 15.7, 18.3);
      const stack = interval(t, 3.5, 6.4, 17.3, 19.45);
      const flight = sin(PI * sweep);
      const yaw = mix(-.2 + .14 * sin(t * tau / 20), PI / 2, .63 * sweep + .37 * chart);
      const tilt = (.31 + .24 * flight + .06 * material) * (1 - chart);
      const cx = 465 + 15 * chart - 55 * flight;
      const cy = 275 + 29 * chart + 5 * sweep;
      const zoom = 1.08 - .08 * chart - .19 * flight;
      const P = lens(yaw, tilt, zoom, cx, cy, 1800 / ((1 - chart) * (1 + material * .4)));
      const fork = -149, end = 160;
      const tail = mix(-438, fork, chart);
      const x = u => mix(fork, end, u);
      const checkpoint = P(fork, 0);
      const shift = 0.5 + 0.5 * cos(t * tau / 20);
      const plane = ease(t, 4.6, 8.1);
      const cut = x(plane);
      // The branch is schematic. Only its termini encode measured paired rates.
      const height = (i, j) => mix(j ? -115 : 116, (results[i][j + 1] / 100 - 35) * 4.25, sweep) * (1 - .34 * flight);
      const depth = i => (i - mix(selected, 8, ease(stack,0,.34))) * 47.5 * (1 - .32 * flight);
      const Q = (i, branch, u, offset = 0) => {
        const level = ease(u, -.03, .86);
        return P(x(u), depth(i) + offset, height(i, branch) * level);
      };
      const champion = highlightedAgent(s);
      const key = i => +(i === champion);
      fade(c, ease(chart, .7, 1), () => {
        for (let rate = 0; rate <= 70; rate += 35) {
          const y = cy - (rate - 35) * 4.25;
          curve(c, [[90, y], [900, y]], gray + '42', 1.1);
          label(c, rate + '%', 80, y, 22, gray, 'right');
        }
      });
      const accent = (col, p, r) => {
        dot(c, p, r + 3, paper);
        dot(c, p, r, col);
      };
      // A sequence of fine cross sections makes the saved prefix visible.
      // The same prefix is used for both continuations.
      function strand(i, isHero) {
        const y = depth(i), start = P(fork, y);
        const L = P(tail, y);
        const rng = random(i + 723);
        fade(c, 1 - chart, () => {
          const lead = gradient(c, L, start, gray + '00', gray, ink);
          const amplitude = isHero ? 43 : 12;
          curve(c, [L, start], lead, isHero ? 2.2 : 1.2);
          c.beginPath();
          for (let k = 1; k <= 70; k++) {
            const f = k / 72, a = mix(tail, fork, f);
            const z = (1.3 + 3.4 * rng() + amplitude * rng() ** 4)
              * (.24 + .76 * sin(f * 11.6 + shift * 2) ** 2) * (1 - chart);
            const lo = P(a, y, -z * .85), hi = P(a, y, z);
            c.moveTo(lo[0], lo[1]); c.lineTo(hi[0], hi[1]);
          }
          c.lineWidth = isHero ? 2 : 1.15; c.strokeStyle = lead; c.stroke();
          for (const j of [0, 1]) {
            const color = j ? orange : blue;
            const tracks = series(32, u => Q(i, j, u));
            if (isHero) {
              const broad = (23 + material * 6) * (1 - stack);
              for (let row = -5; row <= 5; row++) {
                const line = series(36, u => {
                  const d = sin(PI * u) * broad * row / 5;
                  const z = .91 * d + sin(u * 7 - t * tau / 5) * d * .32;
                  return P(x(u), y + d, height(i, j) * ease(u, -.03, .86) + z);
                });
                curve(c, line, row % 5 ? color + '62' : color + 'b3', 1.2);
              }
              const head = (t * .25 + .025) % 1;
              const path = series(18, f => Q(i, j, limit(head - (1 - f) * .3)));
              curve(c, path, gradient(c, path[0], path[18], color + '00', color), 4.5);
              dot(c, path[18], 5, color);
            }
            curve(c, tracks, isHero ? color : ink + 'a4', isHero ? 2.7 : 1.4);
          }
          dot(c, start, isHero ? 8.5 : 3, paper, ink, isHero ? 2.5 : 1.2);
          if (isHero) dot(c, start, 3.8, ink);
        });
        const A = Q(i, 0, 1), B = Q(i, 1, 1);
        const active = mix(+isHero, key(i), chart);
        const width = 4 + 4 * active;
        fade(c, stack, () => {
          curve(c, [A, B], active > .5 ? ink : gray + '99', 1.7 + 1.2 * active);
        });
        accent(blue, A, width);
        accent(orange, B, width);
      }
      for (let i = results.length - 1; i >= 0; i--) {
        if (i !== selected) fade(c, stack, () => strand(i, false));
      }
      strand(selected, true);
      fade(c, interval(t, 4.15, 5.3, 7.8, 9.4), () => {
        const panel = [P(cut, -410, -165), P(cut, 410, -165), P(cut, 410, 176), P(cut, -410, 176)];
        curve(c, panel, orange + 'ac', 1.4, gradient(c, panel[0], panel[2], orange + '12', orange + '3c'));
        for (let i = 0; i < 17; i++) {
          const a = Q(i, 0, plane), b = Q(i, 1, plane);
          curve(c, [a, b], orange + '9b', 1.7);
          dot(c, a, 3.9, blue); dot(c, b, 3.9, orange);
        }
      });
      const first = 1 - interval(t, 2.8, 3.58, 19.2, 19.96);
      fade(c, first, () => {
        const [name, a, b] = results[selected];
        fade(c, interval(t,.5,1.3,2.75,3.42),()=>{
          curve(c, [[checkpoint[0],checkpoint[1]+16],[checkpoint[0],checkpoint[1]+76]],orange,1.6);
          label(c, zh ? '工作区发生变化' : 'Workspace changes', checkpoint[0], checkpoint[1]+108, 27, orange, 'center');
        });
        label(c, name, 45, 58, 36, ink);
        curve(c, [[checkpoint[0], checkpoint[1]-14], [checkpoint[0], checkpoint[1]-85]], gray, 1.2);
        label(c, zh ? '同一检查点' : 'Same checkpoint', checkpoint[0], checkpoint[1]-110, 28, ink, 'center');
        [a, b].forEach((rate, j) => {
          const point = Q(selected, j, 1), col = j ? orange : blue;
          label(c, j ? (zh ? '工作区变更' : 'Shifted') : (zh ? '工作区不变' : 'Clean'), point[0]+24, point[1]-26, 28, col);
          label(c, percent(rate), point[0]+21, point[1]+22, 58, ink, 'left', 540);
        });
      });
      // Let the trajectories pass under the caption without a hard panel edge.
      fade(c, interval(t, 4.05, 4.48, 8.4, 8.8), () => {
        c.globalCompositeOperation = 'destination-out';
        c.translate(156, 50);
        c.scale(2.25, 1);
        const veil = c.createRadialGradient(0, 0, 86, 0, 0, 149);
        veil.addColorStop(0, paper); veil.addColorStop(1, paper + '00');
        c.fillStyle = veil;
        c.fillRect(-149, -149, 298, 298);
      });
      fade(c, interval(t, 4.28, 4.85, 8.08, 8.5), () => {
        label(c, zh ? '17 个智能体' : '17 coding agents', 45, 58, 36, ink);
        label(c, zh ? '配对比较' : 'Paired runs', 45, 100, 27, gray);
      });
      fade(c, ease(chart, .48, 1), () => {
        label(c, '17 / 17', 45, 60, 57, ink);
        label(c, zh ? '成功率下降' : 'lower success rates', 46, 114, 30, gray);
        const [name, a, b] = results[champion];
        label(c, name, 914, 56, 34, ink, 'right');
        label(c, percent(a), 710, 110, 43, blue, 'right');
        label(c, '→', 749, 108, 36, gray, 'center');
        label(c, percent(b), 915, 110, 43, orange, 'right');
        [blue, orange].forEach((col, i) => {
          dot(c, [344 + i * 173, 492], 6, col);
          label(c, i ? (zh ? '工作区变更' : 'Shifted') : (zh ? '工作区不变' : 'Clean'), 360 + i * 173, 492, 25, col);
        });
      });
    }
  };
  // Build the simulated returns once. Batching by reflectance avoids changing
  // canvas state for each point as the camera moves through a scan.
  function scan(seed, generate) {
    const groups = [], rand = random(seed);
    const point = (x, y, z, shade, width) => (groups[shade] ||= []).push(x, y, z, width);
    generate(rand, point);
    return groups;
  }
  function expose(c, P, groups, colors, dx = 0, dy = 0, dz = 0) {
    groups.forEach((samples, i) => {
      c.fillStyle = colors[i];
      for (let p = 0; p < samples.length; p += 4) {
        const [x, y, k] = P(samples[p] + dx, samples[p+1] + dy, samples[p+2] + dz);
        if (k <= 0 || x < -3 || y < -3 || x > 963 || y > 543) continue;
        const w = limit(k * samples[p+3], .85, 4);
        c.fillRect(x, y, w, w);
      }
    });
  }
  function reticle(c, [x, y], w, h, col) {
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      curve(c, [[x+u*(w-19), y+v*h], [x+u*w, y+v*h], [x+u*w, y+v*(h-19)]], col, 2.3);
    }
  }
  const tangerine = scan(983, (r, point) => {
    for (let i = 0; i < 8600; i++) {
      const z = r()*2-1, phi = tau*r(), radial = (54+1.5*r()) * sqrt(1-z*z);
      const x = radial*cos(phi), y = radial*sin(phi);
      const l = x/120 + y/155 - z*.46 + r()*.78;
      point(x, y, z*(48 - 6*z**18), l < -.15 ? 0 : l < .63 ? 1 : l < 1.1 ? 2 : 3, .6 + 1.75*r());
    }
    for (let i = 0; i < 640; i++) {
      const u = r(), v = r() - .5, h = v*sin(PI*u);
      point(43*u, 11*u + 21*h, 46 + 25*u + 8*sin(PI*u) - 16*abs(h), h < 0 ? 4 : 5, .7+r());
    }
  });
  const bowl = scan(827, (r, point) => {
    for (let i = 0; i < 4800; i++) {
      const u = sqrt(r()), a = r()*tau, rad = 128*u;
      const z = 6 + 60*u**3.1;
      point(rad*cos(a), rad*sin(a), z + r()*1.5, .5*r() + .44*u + sin(a)*.15 < .55 ? 0 : 1, .7 + r());
    }
  });
  const mug = scan(128, (r, point) => {
    for (let i = 0; i < 2900; i++) {
      const z = r()*116, a = r()*tau, d = 41 + z*.053;
      point(d*cos(a), d*sin(a), z, r() - sin(a)*.45 + cos(a)*.23 < .73 ? 0 : 1, .7+r());
    }
    for (let i = 0; i < 430; i++) {
      const a = r()*PI;
      point(-41-(33+5*r())*sin(a), 9*r(), 66 + (29+r()*6)*cos(a), 1, .7+r());
    }
  });
  const bench = scan(188, (r, point) => {
    for (let i = 0; i < 3600; i++) {
      point(r()*1100-455, r()*540-225, r()*2, 0, .4+r()*.92);
    }
    for (let i = 0; i < 1500; i++) {
      const rad = r()**1.43*162, a = tau*r();
      point(rad*cos(a)+17, rad*sin(a), 0, 1, .8+r()*1.3);
    }
  });
  const ring = (P, x, y, z, r, t0 = 0, t1 = tau) =>
    series(72, u => [x+r*cos(mix(t0,t1,u)), y+r*sin(mix(t0,t1,u)), z]).map(p => P(...p));

  // Vertical parallel-jaw end effector. The near and far fingers slide on the
  // same rail and maintain contact until the orange is supported by the dish.
  function gripper(c, P, s, gap, wrist) {
    const {paper, ink, gray} = palette(s);
    const shade = s.dark ? '#292e36' : '#e8ebee';
    const steel = s.dark ? '#515763' : '#b4bac3';
    const panel = (path, h, offset = 0, face = paper) => {
      const layer = y => path.map(([x,z]) => P(x,y,z));
      const a = layer(offset - h), b = layer(offset + h);
      const winding = a.reduce((sum,[x,y],i) => {
        const q = a[(i+1)%a.length];
        return sum + x*q[1] - y*q[0];
      },0);
      curve(c, b, ink, 1.6, paper);
      for (let i = 0; i < a.length; i++) {
        const j = (i+1) % a.length;
        const ux = a[j][0]-a[i][0], uy = a[j][1]-a[i][1];
        const vx = b[i][0]-a[i][0], vy = b[i][1]-a[i][1];
        if ((ux*vy - uy*vx)*winding >= 0) continue;
        const quad = [a[i], a[j], b[j], b[i]];
        curve(c, quad, gray, 1.2, path[i][1] === path[j][1] ? shade : steel);
      }
      curve(c, a, ink, 1.8, face);
    };
    const screw = (x,z,h,r=3.6) => {
      const rim = radius => series(20, u => P(x+cos(u*tau)*radius, -h, z+sin(u*tau)*radius));
      curve(c, rim(r), ink, 1.3, shade);
      curve(c, rim(.51*r), null, 0, ink);
    };
    const cylinder = (r, lo, hi) => {
      const yaw = Math.atan2(P(r,0,lo)[2]-P(-r,0,lo)[2], P(0,-r,lo)[2]-P(0,r,lo)[2]);
      const near = z => ring(P, 0, 0, z, r, PI + yaw, tau + yaw);
      const top = ring(P, 0, 0, hi, r);
      curve(c, near(lo).concat(near(hi).reverse()), ink, 1.5,
        gradient(c, P(-r,0,lo), P(r,0,lo), steel, paper, shade, steel, shade));
      if (near(hi)[36][1] > P(0,0,hi)[1]) curve(c, top, ink, 1.6, paper);
      if (near(lo)[36][1] < P(0,0,lo)[1]) curve(c,ring(P,0,0,lo,r),ink,1.6,shade);
    };
    fade(c, 1-wrist, () => {
      cylinder(32, 145, 345);
      cylinder(43, 147, 161);
      cylinder(46, 142, 148);
      cylinder(49, 121, 141);
      panel([[-86,94],[-86,117],[-77,126],[77,126],[86,117],[86,94]],30);
      panel([[-82,85],[-82,94],[82,94],[82,85]],25,0,shade);
      for (let i=-1; i<=1; i+=2) {
        screw(i*72,111,30); screw(i*50,111,30);
        for (let k=0; k<12; k++) curve(c, [P(i*(43+k*3),-25,86),P(i*(43+k*3),-25,91)],gray,1);
      }
      curve(c, [P(-22,-30,106),P(22,-30,106)], ink, 2.2);
    });
    for (const d of [1,-1]) {
      const shape = path => path.map(([x,z]) => [(gap+x)*d,z]);
      fade(c, 1-wrist, () => {
        panel(shape([[-18,69],[-18,86],[16,86],[16,69]]),22,0,steel);
        panel(shape([[-9,70],[16,70],[21,58],[21,0],[14,-12],[6,-12],[6,34],[-9,47]]),17);
        const aperture = shape([[4,60],[13,60],[13,27],[10,27],[10,46],[4,50]]);
        curve(c, aperture.map(([x,z])=>P(x,-17,z)),gray,1.3,shade);
        screw(d*(gap+3),77,22,3);
      });
      panel(shape([[0,-19],[6,-19],[9,-10],[9,27],[0,27]]),16,0,ink);
      for (let k=-13; k<26; k+=5) curve(c, [P(d*(gap+1),-16,k),P(d*(gap+6),-16,k)],steel,1);
    }
  }

  films.robot = {
    duration: 20,
    orbit: [.45,.18],
    draw(c, s) {
      const {zh, material} = s, {ink, gray, paper, orange} = palette(s);
      const t = s.t % 20;
      const wrist = interval(t, 2.1, 4.8, 6.4, 8.7);
      const closed = interval(t, 5.3, 6.3, 12.5, 13.4);
      const wide = interval(t, 6.8, 9.6, 11.5, 14.9);
      const reset = ease(t, 16.7, 20);
      const move = ease(t, 8.4, 11.5);
      const travel = move*352, arc = sin(PI*move);
      const lift = interval(t, 6.4, 8.8, 11, 12.5);
      const z = 46 + lift*115 + arc*18 + move*8;
      const up = (1-ease(t, .6, 4.8))*79 + ease(t, 13.4, 15.5)*245 - reset*166;
      const near = interval(t, 3.4, 3.85, 7.15, 7.65);
      const tilt = mix(.34 + sin(t*tau/20)*.1 + .27*wide + .27*move*(1-reset) + s.pitch, 1.53, wrist);
      const yaw = .31 - .45*sin(t*tau/20) - .63*wide + s.yaw;
      const zoom = 1.68 + .68*wrist - .68*wide - .1*move*(1-reset);
      const camX = mix(travel,176,wide)+reset*648;
      const camY = mix(106, 158, wide);
      const lens3 = lens(yaw, tilt, zoom, 570 - 90*wide - 60*wrist, 277, 1410 - material * 380);
      const P = (x,y,z0=0) => lens3(x-camX,y,z0-camY);
      const clutched = t > 15.5 ? mix(352,1000,reset) : travel;
      const k = 54.4 + (1-closed)*(25-15*move*(1-reset));
      const hand = (x,y,h) => P(x+clutched,y+arc*42,h+z+up-8*reset);
      const earth = [gray+'48', ink+'5b'];
      const radius = (x,y,z,r,color,stroke) => curve(c,ring(P,x,y,z,r),color,stroke);
      const fruit = (x,y,z) => {
        const p = P(x,y,z);
        const r = p[2]*53;
        const light = c.createRadialGradient(p[0]-r*.38,p[1]-r*.5,0,p[0],p[1],r);
        light.addColorStop(0,'#ffb64222'); light.addColorStop(.79,orange+'9b'); light.addColorStop(1,orange+'35');
        dot(c,p,r*.96,light);
        expose(c,P,tangerine,['#ffbb56','#ff8a2c',orange,s.dark?'#fc753f':'#c64612',ink,gray],x,y,z);
      };
      const station = (x, active) => {
        expose(c,P,bench,[gray+'42',gray+'32'],x,0,0);
        fade(c,.78,()=>{
          expose(c,P,mug,earth,x-239,98,0);
          radius(x-239,98,116,46,gray,1.6);
          radius(x-239,98,115,42,gray,1.1);
        });
        expose(c,P,bowl,earth,x+352,0);
        radius(x+352,0,66,128,ink,1.7);
        radius(x+352,0,66,124,gray,1);
        radius(x+352,0,8,43,gray+'a8',1.2);
        const X = x + (active ? travel : 0);
        const Y = active ? arc*42 : 0;
        const Z = active ? z : 46;
        fade(c,.65-lift*.45,()=>{
          curve(c,ring(P,X+7,Y,7,51),null,0,gray+'35');
        });
        const center = P(X,Y,Z);
        if (center[0] > -140 && center[0] < 1100 && center[1] < 670) fruit(X,Y,Z);
        if (move && active) {
          const edge = ring(P,x+352,0,66,128,PI+yaw,tau+yaw);
          curve(c,edge,ink,1.5);
        }
      };
      station(0,true);
      if (t>13) station(1000,false);
      fade(c, wide, () => {
        const rail = u => P(352*u,42*sin(PI*u),46+125*sin(PI*u)**.61+u*8);
        c.setLineDash([5,7]); curve(c,series(60,rail),gray,1.8); c.setLineDash([]);
        curve(c,series(60,u=>rail(u*move)),orange,2.8);
        for (let j=0;j<=8;j++) dot(c,rail(j/8),j%8 ? 3:6, paper,j/8<=move ? orange:gray,1.6);
      });
      gripper(c,hand,s,k,near);
      const focus=P(clutched,arc*42,z-8*reset);
      fade(c,1-interval(t,6.4,8.2,13,14.7)-interval(t,16,17,19,20),()=>{
        const d = focus[2] * (62+sin(t*tau/4));
        reticle(c,focus,d,d*.92,ink);
        const scan = ease(t,.3,2.3);
        fade(c,interval(t,.2,.53,1.8,2.3),()=>{
          const x=focus[0]+d*(scan*2-1);
          curve(c,[[x,focus[1]-d],[x,focus[1]+d]],orange,2.1);
        });
      });
      // The tool call and its returned observation share one text baseline.
      c.save();
      c.globalCompositeOperation = 'destination-out';
      const vignette = c.createRadialGradient(140,60,145,140,60,260);
      vignette.addColorStop(0,paper);
      vignette.addColorStop(1,paper+'00');
      c.fillStyle=vignette; c.fillRect(0,0,405,321);
      c.restore();
      const cue = (a,b,caption,verb,obj) => {
        fade(c,a,()=>{
          const x = 43, y = 56 + b*12;
          label(c,caption,x,y,27,gray);
          label(c,verb+'(',x,y+47,34,ink,'left',500,mono);
          const next = x+c.measureText(verb+'(').width;
          label(c,obj,next,y+47,34,orange,'left',500,mono);
          label(c,')',next+c.measureText(obj).width,y+47,34,ink,'left',500,mono);
        });
      };
      const grasp = 1 - interval(t,7.9,8.45,17.6,18.25);
      const release = interval(t,8.45,9,13.2,13.8);
      cue(grasp,1-grasp,near>.6 ? (zh?'腕部视角':'Wrist camera') : (zh?'工具调用':'Tool call'),'pick','"orange"');
      cue(release,1-release,zh?'工具调用':'Tool call','place','"bowl"');
      fade(c,interval(t,13.8,14.4,16.6,17.5),()=>{
        label(c,zh?'执行反馈':'Observation',43,56,27,gray);
        label(c,zh?'橙子已放入碗中':'Orange in bowl',42,106,38,ink);
      });
      label(c,zh?'仿真点云':'Simulated scan',43,493,22,gray);
    }
  };

  // DIAL. Both commands use an identical T-junction and a common approach.
  // Candidate plans are geometric illustrations, not sampled benchmark logs.
  function vehicle(c, P, theme) {
    const {ink, gray, paper} = theme;
    const contour = (w, back, front, z, r) => {
      const angles = [[w-r,front-r],[-w+r,front-r],[-w+r,back+r],[w-r,back+r]];
      return angles.flatMap(([x,y],i) => series(5,u=>P(x+r*cos((i+u)*PI/2),y+r*sin((i+u)*PI/2),z)));
    };
    const base = contour(23,-47,51,4,10), belt = contour(22,-46,49,18,9);
    const glass = contour(19,-37,29,19,8), roof = contour(16,-25,12,30,8);
    curve(c,contour(28,-53,47,0,12),null,0,gray+'30');
    for (const x of [-1,1]) {
      for (const y of [-30,32]) {
        const wheel = series(24,u=>P(x*23,y+9*cos(u*tau),9+9*sin(u*tau)));
        curve(c,wheel,ink,1,ink);
      }
    }
    for (let i = 0; i < base.length; i++) {
      const j = (i+1)%base.length;
      curve(c,[base[i],base[j],belt[j],belt[i]],gray,1,gray);
    }
    curve(c,belt,ink,1.9,paper);
    for (let i = 0; i < glass.length; i++) {
      const j = (i+1)%glass.length;
      curve(c,[glass[i],glass[j],roof[j],roof[i]],ink,1,ink);
    }
    curve(c,roof,ink,1.6,paper);
    for (const d of [-1,1]) {
      curve(c,[P(d*13,30,19),P(d*17,43,18)],gray,1.2);
      curve(c,[P(d*18,8,22),P(d*27,9,19),P(d*26,14,20),P(d*18,13,21)],ink,1.2,paper);
      curve(c,[P(d*14,-45,17),P(d*20,-42,17)],theme.orange,2.6);
      curve(c,[P(d*19,-6,19),P(d*16,-6,30)],paper,1.5);
    }
  }
  const crown = scan(234, (r, point) => {
    for (let j=0;j<370;j++) {
      const a=tau*r(), b=r()*2-1;
      const radial = sqrt(1-b*b)*(14+13*r());
      point(radial*cos(a),radial*sin(a),b*31+63,+(r()>.78),.7+1.3*r());
    }
  });
  function cityPlan(c,P,theme) {
    const {ink,gray, paper} = theme;
    const lot = (x,y,w,d,h) => {
      const slab = (z,r=0) => [[x+r,y+r,z],[x+w-r,y+r,z],[x+w-r,y+d-r,z],[x+r,y+d-r,z]].map(q=>P(...q));
      const floor=slab(0), roof=slab(h);
      curve(c, floor,gray+'55',1.1);
      for (let k=0;k<4;k++) {
        const j=(k+1)%4;
        curve(c,[floor[k],roof[k]],gray+'84',1.2);
        curve(c,[floor[k],roof[k],roof[j],floor[j]],null,0,ink+'08');
      }
      curve(c,roof,gray+'c3',1.2,paper);
      curve(c,slab(h,7),gray+'90',1,ink+'06');
      for (let a=17;a<w-12;a+=15) {
        curve(c,[P(x+a,y+8,h),P(x+a,y+d-8,h)],gray+'40',1.1);
      }
    };
    const tree = (x,y) => {
      curve(c,[P(x,y),P(x,y,55)],gray+'a6',1.9);
      expose(c,P,crown,[gray+'62',ink+'a8'],x,y);
    };
    const asphalt = [P(-600,74),P(600,74),P(600,-74),P(83,-74),P(83,-540),P(-83,-540),P(-83,-74),P(-600,-74)];
    curve(c,asphalt,null,0,gray+'09');
    for (const d of [-1,1]) {
      const local = (x,y,z=0) => P(x*d,y,z);
      lot(d>0?198:-402,193,204,116,74);
      lot(d>0?23:-188,169,165,190,98);
      lot(d>0?181:-394,-426,213,246,32);
      lot(d>0?404:-544,-384,140,224,55);
      for (let k=0;k<4;k++) {
        const x=d*(142+k*103);
        tree(x,120);
        tree(d*(151+85*k),-140);
      }
      for(const edge of [0,6,49]) {
        const rad = 67-edge;
        const outside = 150-rad;
        const turn = series(30,u=>local(150-rad*cos(u*PI/2),-141+rad*sin(u*PI/2)));
        const col = edge === 0 ? ink+'bb' : gray+'8b';
        curve(c,[local(outside,-530),...turn,local(630,-141+rad)],col,1.3);
        curve(c,[local(0,74+edge),local(630,74+edge)],col,1.3);
      }
      for (let x=205;x<601;x+=48) curve(c,[local(x,0),local(x+23,0)],gray+'9f',1.9);
      for (let x=188;x<601;x+=26) {
        curve(c,[local(x,82),local(x,123)],gray+'50',1.2);
        curve(c,[local(x,-82),local(x,-123)],gray+'50',1.2);
      }
      for (let y=-58;y<68;y+=14) {
        curve(c,[local(133,y),local(174,y),local(174,y+6),local(133,y+6)],null,0,gray+'4d');
      }
      for (let y=-178;y>=-520;y-=35) curve(c,[local(89,y),local(132,y)],gray+'75',1.1);
    }
    for (let x=-67;x<=70;x+=14)
      curve(c,[P(x,-162),P(x+6,-162),P(x+6,-122),P(x,-122)],null,0,gray+'55');
  }

  films.dial = {
    duration: 20,
    choices: [['Left','左转'],['Right','右转']],
    draw(c,s) {
      const theme=palette(s), {ink,orange,blue,gray,paper}=theme;
      const t=s.t%10, manual=s.choice>=0, right=manual?s.choice===1:s.t>=10;
      const d=right?1:-1;
      const take=manual?1:interval(t,1.6,3.2,8.3,9.75);
      const run=ease(t,3,9.5);
      const overhead=interval(t,.0,3.6,4.6,8.9);
      const track=interval(t,4,7.35,7.4,9.8);
      // Use arc length on a tangent line, a quarter-turn, then a tangent exit.
      function position(dir,travel,j=0) {
        const r=128+j*1.8, bend=r*PI/2;
        const f=limit((travel-100)/bend);
        const angle=f*PI/2;
        const e=ease(travel,0,255);
        let y=-228+Math.min(100,travel)+r*sin(angle);
        y+=e*e*(j*2.8+sin(1.8*j+.011*travel)*abs(j)*.82);
        const x=dir*(r*(1-cos(angle))+Math.max(0,travel-100-bend));
        return [x,y,angle*dir];
      }
      const length=run*805;
      const [px,py,a]=position(d,length);
      const cam=lens(.22*(1-overhead)-d*track*.42,
        .65+.79*overhead-.17*track,1.24-.28*overhead+.11*track,
        480,247+75*track,1520-385*s.material);
      const P=(x,y,z=0)=>cam(x-d*151*track,y+30*overhead,z);
      cityPlan(c,P,theme);
      for (const dir of [-1,1]) {
        const active=dir===d, col=dir===1?blue:orange;
        const dim=active?1:1-take*.84;
        const route=(u,j=0)=>{
          const [x,y]=position(dir,u*534,j);
          return P(x,y,2);
        };
        fade(c,dim,()=>{
          const strength=active?take:0;
          const width=1-strength*.58;
          const sides=q=>series(55,u=>route(u,q*width));
          curve(c,sides(-8).concat(sides(8).reverse()),null,0,col+'13');
          for(let i=-8;i<=8;i++) if(i) {
            const points=sides(i);
            curve(c,points,col+'88',1.25);
            const head=(t*.5+abs(i)*.081)%1;
            dot(c,route(head,i*width),1.8,col);
          }
          const center=sides(0);
          curve(c,center,col,2.6+strength*1.7);
          const end=center[55];
          const [x,y]=position(dir,534);
          curve(c,[P(x-dir*19,y+11,3),end,P(x-dir*19,y-11,3)],col,3.5);
          fade(c,strength,()=>{
            const p=(t*.5)%1;
            dot(c,route(p),6.4,paper,col,2.8);
          });
        });
      }
      const next=-228-315*(1-ease(t,8.4,10));
      if (t>8.4) vehicle(c,(x,y,z)=>P(x,y+next,z),theme);
      if (length<795) vehicle(c,(x,y,z)=>P(px+x*cos(a)+y*sin(a),py+y*cos(a)-x*sin(a),z),theme);
      c.save();
      c.globalCompositeOperation='destination-out';
      c.fillStyle=gradient(c,[0,0],[0,167],paper,paper+'f9',paper+'00');
      c.fillRect(0,0,960,167); c.restore();
      fade(c,1-ease(take,0,.44),()=>{
        label(c,s.zh?'同一路口，两组候选路线':'One junction, two possible turns',480,54,38,ink,'center');
      });
      fade(c,ease(take,.5,1),()=>{
        label(c,s.zh?'驾驶意图':'Driving intent',455,54,34,gray,'right');
        label(c,'→',493,53,30,gray,'center');
        const intent=right?(s.zh?'右转':'Turn right'):(s.zh?'左转':'Turn left');
        label(c,intent,535,54,40,right?blue:orange,'left',630);
      });
    }
  };

  // A periodic synthetic LiDAR scene. Returns are attached to the road,
  // buildings and moving cars, so the same points survive a change of view.
  const mile = 3600;
  const boulevard = scan(8461, (r, point) => {
    for (const side of [-1,1]) {
      const R=(x,y,z,i,w)=>point(x*side,y,z,i,w);
      for (let y=0;y<mile;y+=6) {
        R(128+r(),y,.5,3,2.5);
        R(156,y,18+r(),2,2.2);
        R(158,y,6+r(),1,1.4);
        if (y%78<43) R(43+r(),y,.6,3,2.2);
        if (y%18===0) R(147+r(),y,9,3,1.8);
        for (let x=0;x<3;x++) R(r()*152,y+r()*3,.6*r(),0,.8+r());
      }
      for (let j=0;j<18;j++) {
        const y=j*200, z=126+r()*470, x=215+52*r();
        const depth=151+25*r(), width=146+r()*150;
        for (let i=0;i<223;i++) {
          const a = r();
          const h = r()*z;
          R(x+2*r(),y+depth*a,h,0,.8+1.6*r());
          if (i<95) R(x+width*r(),y,h,1,.8+1.4*r());
        }
        for (let h=0;h<z;h+=32) {
          for (let a=0;a<12;a++) {
            R(x,y+depth*a/12,h,1,1.8);
            if(a%2===0) R(x+width*a/12,y,h,0,1.2);
          }
        }
        for (let h=0;h<z;h+=6) R(x,y,h,2,1.8);
        // Streetlight, mast and cantilever.
        for(let h=0;h<152;h+=3) R(172,y+30,h,3,1.7);
        for(let x=122;x<172;x+=2) R(x,y+30,152,2,2);
        for(let x=116;x<135;x+=1.5) R(x,y+30,149,3,2);
        for (let i=0;i<86;i++) {
          const az=tau*r(), h=r()*2-1, u=sqrt(1-h*h)*r()*39;
          R(193+u*cos(az),y+134+u*sin(az),77+40*h,1,1.6);
        }
      }
    }
  });
  const carCloud = scan(4923,(r,point)=>{
    for (let i=0;i<1360;i++) {
      const y=104*r()-52, x=r()*42-21;
      const height=22+16*ease(y,-46,-22)*(1-ease(y,8,36));
      const p=r(), z=height*r();
      const taper=z>21 ? 1-.2*(z-21)/18 : 1;
      if (p<.32) point(x,y,height+.7*r(),1,1.5);
      else if(p<.54) point(x,-52,4+r()*19,+(r()>.35),1.72);
      else if(p<.62) point(x,52,5+r()*17,1,1.62);
      else point(Math.sign(x)*21*taper,y,z,+(z<20||z>31),1.5);
    }
    for(let i=-20;i<=20;i+=1.5) {
      point(i,-52,21,2,1.92); point(i,-52,7,2,1.7);
    }
  });

  films.omni = {
    duration: 20,
    orbit: [.41,.18],
    draw(c,s) {
      const {t,zh,material} = s, {paper,ink,orange,blue,gray}=palette(s);
      const high=interval(t,3.6,8.2,14.8,19.8);
      const follow=interval(t,6.5,9.3,11.6,15.5);
      const steer=sin(t*tau/20);
      const az=.056*steer + high*(.47-.91*follow) + s.yaw;
      const elevation=limit(.10+.95*high-.35*follow+s.pitch,.027,1.38);
      const focal=690+90*material;
      const offset=mix(415,240,high);
      const zoom=mix(focal/420,.76,high)+.26*follow;
      const cam=lens(az,elevation,zoom,480,259,focal/zoom);
      const lane=time=>-86*interval(time,5,9,13,17);
      const carLane=lane(t);
      const advance=t*mile/20;
      const P=(x,y,z=0)=>cam(x-carLane*.37,y-offset,z);
      const road=(x,y,z=0)=>{
        const D=(y-advance+mile+660)%mile-660;
        return P(x,D,z);
      };
      const returns=[gray+'71',gray+'a7',ink+'b0',ink+'df'];
      expose(c,road,boulevard,returns);
      // The road markings reveal projection and ego motion at a glance.
      for(const side of [-1,1]) {
        for (const x of [128,156]) {
          const points=series(90,u=>P(side*x,35+2100*u,x===128 ? 0:18));
          curve(c,points,gradient(c,points[0],points[90],gray+'83',gray+'0a'),1.2);
        }
      }
      function sedan(x,y,accent,scale=1,heading=0) {
        const a=scale*cos(heading), b=scale*sin(heading);
        const V=(u,v,h)=>P(x+a*u+b*v,y+a*v-b*u,h*scale);
        const center=V(0,0,20);
        if(center[2]<=0||center[0]<-200||center[0]>1160) return;
        const col=accent||ink;
        expose(c,V,carCloud,accent?[col+'8e',col+'d9',col]:[gray+'7a',ink+'b1',ink]);
        if(!accent) return;
        const frame=h=>[[-25,-56],[25,-56],[25,56],[-25,56]].map(a=>V(...a,h));
        const top=frame(43), base=frame(0);
        curve(c,top,col,1.45,col+'0d');
        curve(c,base,col,1.45,col+'0d');
        for(let i=0;i<4;i++) curve(c,[top[i],base[i]],col,1.35);
      }
      const lead=280+50*sin(t*tau/20);
      sedan(82,1140-192*steer,null,1.1);
      sedan(-87,790+260*steer,null);
      sedan(0,940+327*steer,null,1.18);
      sedan(86,530+162*steer,blue);
      sedan(-86,124+33*steer,null,1.12);
      const heading=Math.atan2(lane(t+.1)-lane(t-.1),.2*mile/20);
      sedan(carLane,lead,orange,1,heading);
      sedan(82,178+105*steer,null);
      fade(c,interval(t,3.65,5.3,16,17.8),()=>{
        // Three independently projected routes, with the ego plan changing lane.
        const flow=(u,j)=> {
          const y=lead+54+u*690;
          const future=t+(y-lead)/(mile/20);
          return P(lane(future)+j*sin(u*PI),y,1.8);
        };
        for(let j=-4;j<=4;j++) curve(c,series(55,u=>flow(u,j*3)),j ? orange+'77':orange, j ? 1.2 : 2.9);
        for(let j=0;j<6;j++) dot(c,flow((j/6+t*.4)%1,0),4.5,orange);
        sedan(0,4,ink);
      });
      // Soft aperture for legible in-frame captions in both color schemes.
      c.save();
      c.globalCompositeOperation='destination-out';
      c.fillStyle=gradient(c,[0,0],[0,141],paper,paper+'fa',paper+'00');
      c.fillRect(0,0,960,141);
      c.fillStyle=gradient(c,[0,445],[0,540],paper+'00',paper);
      c.fillRect(0,445,960,95);
      c.restore();
      const caption=(k,project,action) => fade(c,k,()=>{
        label(c,project,44,56,39,ink);
        label(c,action,915,57,28,gray,'right');
      });
      caption(1-interval(t,4.8,5.4,18,19.25),'MindLabel',zh?'驾驶场景标注':'Scene annotation');
      caption(interval(t,5.4,6,11.25,11.9),'MindVLA-U1',zh?'驾驶规划':'Driving plans');
      caption(interval(t,11.9,12.5,17.4,18),'MindSim',zh?'闭环仿真':'Closed-loop simulation');
      label(c,zh?'仿真点云':'Simulated LiDAR',44,496,22,gray);
    }
  };
})();

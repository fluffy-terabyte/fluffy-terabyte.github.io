// The town behind the card, seen on an old monitor: power lines that carry bits, houses whose
// shadows crawl, and the laboratory of fluffy_byte's story. A bunny floats in the tube she came
// from, and Conejito, the slime, waits by the broken one. The header is full of the same liquid.
// Presses and landings shake the lines and let bubbles go, and the mouse bends the signal.
const wired = (() => {
  // Pixel art does not need the screen's frame rate.
  const FRAME = 1000 / 12;
  const TILE = 256;
  // Cells per second.
  const WIND = 3;
  const BIT_SPEED = 60;
  const WAVE_SPEED = 75;
  const WAVE_WIDTH = 9;
  const WAVE_LIFE = 1.4;
  const BEND = 22;
  const BEND_AFTER = 1500;
  // Seconds between two glitches, and how long one lasts.
  const GLITCH_REST = [6, 13];
  const GLITCH_TIME = 0.35;

  // Cells from the middle of the page, and size.
  const POLES = [[-560, 0.7], [-420, 1], [-245, 0.7], [-138, 1], [204, 0.8], [330, 1], [430, 0.7], [560, 1]];
  // For each wire: which end of the crossbars holds it, and how low that bar is.
  const WIRES = [[-17, 8], [-9, 8], [17, 8], [-13, 20], [13, 20], [0, 34]];
  const SAG = 13;
  // The tubes: cells from the middle of the page, width, height and who is inside.
  const TUBES = [
    { offset: 152, width: 48, height: 118, guest: 'bunny' },
    { offset: -182, width: 40, height: 34, guest: 'broken' },
    { offset: 272, width: 34, height: 84, guest: 'slime' },
    { offset: -290, width: 48, height: 104, guest: 'bunny' },
  ];
  // Marks: # is body, o is an eye.
  const BUNNY = ['..##......##..', '.####....####.', '.####....####.', '.####....####.', '.####....####.', '..###....###..', '..##########..', '.############.', '.##oo####oo##.', '.##oo####oo##.', '.############.', '..##########..', '...########...', '..##########..', '.############.', '##.########.##', '...########...', '...########...', '...###..###...', '...##....##...', '...##....##...', '....#....#....'];
  const SLIME = ['...##....##...', '..###....###..', '..###....###..', '..####..####..', '..##########..', '.##oo####oo##.', '.##oo####oo##.', '##############', '##############'];

  const SKY = 0;
  const SHADE = 1;
  const INK = 2;
  const WINDOW = 3;

  const root = document.documentElement;
  const header = document.querySelector('.sky');
  const card = document.getElementById('card');
  const dialog = document.querySelector('dialog');
  const isStill = () => root.classList.contains('still');
  const between = ([low, high]) => low + Math.random() * (high - low);

  // Repeats at its edges, so it can scroll forever.
  const noise = (() => {
    const tile = new Float32Array(TILE * TILE);
    for (const [points, weight] of [[6, 0.65], [16, 0.35]]) {
      const grid = Float32Array.from({ length: points * points }, Math.random);
      const smooth = Array.from({ length: TILE }, (_, i) => {
        const place = i * points / TILE;
        const low = Math.floor(place);
        const part = place - low;
        return [low, (low + 1) % points, part * part * (3 - 2 * part)];
      });
      for (let row = 0; row < TILE; row += 1) {
        const [top, bottom, down] = smooth[row];
        for (let column = 0; column < TILE; column += 1) {
          const [left, right, across] = smooth[column];
          const above = grid[top * points + left] * (1 - across) + grid[top * points + right] * across;
          const below = grid[bottom * points + left] * (1 - across) + grid[bottom * points + right] * across;
          tile[row * TILE + column] += weight * (above * (1 - down) + below * down);
        }
      }
    }
    return tile;
  })();

  const makeLayer = (parent, name) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'wired';
    canvas.setAttribute('aria-hidden', 'true');
    parent.prepend(canvas);
    return { canvas, context: canvas.getContext('2d'), name, left: 0, top: 0, width: 0, height: 0 };
  };
  const layers = [makeLayer(document.body, 'far'), ...(header ? [makeLayer(header, 'near')] : [])];

  // Each layer has its own bubbles, as parts of its size.
  const makeBubble = () => ({ x: Math.random(), y: Math.random(), size: 1 + Math.floor(Math.random() * 4), pace: 7 + Math.random() * 9, phase: Math.random() * 6.3 });
  const bubbles = Array.from({ length: 16 }, makeBubble);
  let burst = [];

  // Everything below is in cells, from the page's corner.
  let cell = 3;
  let middle = 0;
  // The poles hang from the height of the card, so the lines always cross its header.
  let poleTop = 0;
  let hole = null;
  let waves = [];
  let bits = [];
  let nextBit = 0;
  let glitch = { start: 0, end: 0, top: 0, height: 0, shift: 0 };
  let shaking = 0;
  const bend = { x: 0, y: 0, toY: 0, depth: 0, time: -Infinity };

  // CSS owns the colors. Canvas pixels want them as one number.
  const toPixel = (red, green, blue) => (0xff000000 | blue << 16 | green << 8 | red) >>> 0;
  // Each tone comes with the darker one of the monitor's odd lines.
  const readTone = (style, name) => {
    const color = Number.parseInt(style.getPropertyValue(name).trim().slice(1), 16);
    const parts = [color >> 16, color >> 8 & 255, color & 255];
    return [toPixel(...parts), toPixel(...parts.map((part) => Math.round(part * 0.955)))];
  };

  // The same number for the same place, so the town does not change when the page is resized.
  const chance = (seed) => {
    const wave = Math.sin(seed * 127.1) * 43758.5453;
    return wave - Math.floor(wave);
  };

  const fill = (layer, kind, x, y, width, height) => {
    const fromX = Math.max(0, Math.round(x) - layer.left);
    const toX = Math.min(layer.width, Math.round(x + width) - layer.left);
    const toY = Math.min(layer.height, Math.round(y + height) - layer.top);
    for (let row = Math.max(0, Math.round(y) - layer.top); row < toY; row += 1) {
      if (toX > fromX) layer.town.fill(kind, row * layer.width + fromX, row * layer.width + toX);
    }
  };

  const drawHouses = (layer) => {
    const bottom = layer.top + layer.height;
    const first = Math.floor(-middle / 46) - 1;
    const last = Math.ceil((layer.width - middle) / 46) + 1;
    for (let index = first; index <= last; index += 1) {
      const x = middle + index * 46 + chance(index) * 8;
      const width = 38 + chance(index + 0.3) * 16;
      const height = 30 + chance(index + 0.6) * 42;
      const top = bottom - height;
      fill(layer, SHADE, x, top, width, height);
      if (chance(index + 0.9) < 0.5) {
        const steps = Math.floor(width / 4);
        for (let step = 0; step < steps; step += 1) fill(layer, SHADE, x - 2 + step * 2, top - step, width + 4 - step * 4, 1);
      } else {
        fill(layer, SHADE, x - 1, top - 2, width + 2, 2);
        // A television antenna on every flat roof.
        const mast = x + 6 + chance(index + 0.2) * (width - 14);
        fill(layer, INK, mast, top - 18, 1, 16);
        fill(layer, INK, mast - 5, top - 17, 11, 1);
        fill(layer, INK, mast - 3, top - 13, 7, 1);
      }
      for (let floor = 0; floor < 3; floor += 1) {
        for (let column = 0; column < 3; column += 1) {
          if (chance(index * 9 + floor * 3 + column + 0.5) < 0.24) fill(layer, WINDOW, x + 6 + column * 12, top + 7 + floor * 14, 4, 6);
        }
      }
    }
  };

  const drawPole = (layer, [offset, scale]) => {
    const x = middle + offset;
    const part = (left, top, width, height) => fill(layer, INK, x + left * scale, poleTop + top * scale, Math.max(1, width * scale), Math.max(1, height * scale));
    part(-2, 0, 4, 2000);
    part(-19, 9, 38, 2);
    part(-15, 21, 30, 2);
    for (const [side, low] of WIRES) if (side) part(side - 1, low - 2, 2, 4);
    // Braces under the first bar.
    for (let step = 0; step < 9; step += 1) { part(-11 + step, 11 + step, 2, 1); part(9 - step, 11 + step, 2, 1); }
    // The transformer and the climbing pegs.
    part(3, 38, 11, 17);
    part(5, 36, 2, 2);
    part(10, 36, 2, 2);
    for (let step = 0; step < 14; step += 1) part(step % 2 ? 2 : -5, 66 + step * 9, 3, 1);
  };

  const measure = () => {
    const style = getComputedStyle(root);
    cell = Number.parseInt(style.getPropertyValue('--px'), 10);
    const toCells = (length) => Math.round(length / cell);
    const box = card?.getBoundingClientRect();
    middle = toCells(document.body.clientWidth / 2);
    poleTop = box ? toCells(box.top + scrollY) + 4 : 12;
    for (const layer of layers) {
      const parent = layer.canvas.parentElement.getBoundingClientRect();
      const width = Math.ceil(parent.width / cell);
      const height = Math.ceil(parent.height / cell);
      layer.left = toCells(parent.left + scrollX);
      layer.top = toCells(parent.top + scrollY);
      layer.tones = [1, 2, 3].map((tone) => readTone(style, `--${layer.name}-${tone}`));
      layer.wire = readTone(style, `--${layer.name}-wire`);
      layer.bit = readTone(style, '--carrot');
      layer.liquid = [1, 2, 3].map((tone) => readTone(style, layer.name === 'near' ? '--near-bubble' : `--liquid-${tone}`));
      if (width !== layer.width || height !== layer.height) {
        Object.assign(layer, { width, height });
        layer.canvas.width = width;
        layer.canvas.height = height;
        layer.canvas.style.width = `${width * cell}px`;
        layer.canvas.style.height = `${height * cell}px`;
        layer.image = layer.context.createImageData(width, height);
        layer.pixels = new Uint32Array(layer.image.data.buffer);
        layer.effects = new Float32Array(width * height);
        layer.town = new Uint8Array(width * height);
        layer.shifts = new Int8Array(height);
      }
      if (layer.name === 'near') continue;
      layer.shades = [1, 2, 3].map((tone) => readTone(style, `--shade-${tone}`));
      layer.lamp = readTone(style, '--lamp');
      layer.town.fill(SKY);
      drawHouses(layer);
      for (const pole of POLES) drawPole(layer, pole);
    }
    // The card hides this part, so it is never drawn. Its round corners stay out of the hole.
    const corner = 24;
    hole = box && {
      left: Math.ceil((box.left + scrollX) / cell) + 1,
      right: Math.floor((box.right + scrollX) / cell) - 1,
      top: Math.ceil((box.top + scrollY + corner) / cell),
      bottom: Math.floor((box.bottom + scrollY - corner) / cell),
    };
  };

  // How low each wire hangs at x, with the sway of the moment.
  const wireAt = (index, x, time) => {
    const place = x - middle;
    let span = POLES.findIndex(([offset]) => offset > place);
    if (span < 1) span = span < 0 ? POLES.length - 1 : 1;
    const [[from, fromScale], [to, toScale]] = [POLES[span - 1], POLES[span]];
    const [side, low] = WIRES[index];
    const start = from + side * fromScale;
    const end = to + side * toScale;
    const part = Math.min(Math.max((place - start) / (end - start), 0), 1);
    const curve = 4 * part * (1 - part);
    const sway = Math.sin(time * 1.3 + index * 1.7) * 1.1 + Math.sin(time * 19 + place * 0.13 + index) * shaking;
    return poleTop + (low * (fromScale + (toScale - fromScale) * part)) + curve * (SAG + index * 1.5 + sway);
  };

  // Shifts whole lines of the picture, like a monitor that loses its signal.
  const addShifts = (layer, time) => {
    const { shifts, top, height } = layer;
    const isGlitching = time < glitch.end;
    for (let row = 0; row < height; row += 1) {
      const y = row + top;
      let shift = 0;
      if (bend.depth > 0.05) {
        const near = 1 - Math.abs(y - bend.y) / BEND;
        if (near > 0) shift += Math.sin(y * 0.45 + time * 5) * near * 3.2 * bend.depth;
      }
      if (isGlitching && y >= glitch.top && y < glitch.top + glitch.height) shift += glitch.shift * (y % 7 < 4 ? 1 : -0.4);
      shifts[row] = Math.round(shift);
    }
  };

  const addWaves = (layer, time) => {
    const { left, top, width, height, effects } = layer;
    effects.fill(0);
    for (const { x, y, start, force } of waves) {
      const age = time - start;
      const radius = age * WAVE_SPEED;
      const power = force * (1 - age / WAVE_LIFE);
      const reach = radius + WAVE_WIDTH;
      const toX = Math.min(width, Math.ceil(x + reach - left));
      const toY = Math.min(height, Math.ceil(y + reach - top));
      for (let row = Math.max(0, Math.floor(y - reach - top)); row < toY; row += 1) {
        for (let column = Math.max(0, Math.floor(x - reach - left)); column < toX; column += 1) {
          const distance = Math.hypot(column + left - x, row + top - y);
          effects[row * width + column] += Math.max(0, 1 - Math.abs(distance - radius) / WAVE_WIDTH) * power;
        }
      }
    }
  };

  // Draws over the finished picture, on the same shifted lines.
  const paint = (layer, x, y, width, height, tone) => {
    const { left, top, pixels, shifts } = layer;
    const toY = Math.min(layer.height, Math.round(y + height) - top);
    for (let row = Math.max(0, Math.round(y) - top); row < toY; row += 1) {
      const from = Math.round(x) - left - shifts[row];
      const start = row * layer.width + Math.max(0, from);
      const end = row * layer.width + Math.min(layer.width, from + Math.round(width));
      if (end > start) pixels.fill(tone[row + top & 1], start, end);
    }
  };
  const paintMarks = (layer, marks, x, y, scale, body, eye) => {
    marks.forEach((line, row) => {
      for (const { 0: run, index } of line.matchAll(/#+|o+/g)) {
        paint(layer, x + index * scale, y + row * scale, run.length * scale, scale, run[0] === 'o' ? eye : body);
      }
    });
  };
  const paintBubble = (layer, x, y, size, tone) => {
    if (size < 2) { paint(layer, x, y, 1, 1, tone); return; }
    paint(layer, x + 1, y, size, 1, tone);
    paint(layer, x + 1, y + size + 1, size, 1, tone);
    paint(layer, x, y + 1, 1, size, tone);
    paint(layer, x + size + 1, y + 1, 1, size, tone);
  };
  const isBlinking = (time, phase) => (time + phase) % 4.7 < 0.2;

  const drawTube = (layer, tube, time) => {
    const { offset, width, height, guest } = tube;
    const [dark, clear, shine] = layer.liquid;
    const bottom = layer.top + layer.height;
    const x = middle + offset - width / 2;
    const top = bottom - height - 10;
    // The base, with its lights.
    paint(layer, x - 4, bottom - 10, width + 8, 10, layer.wire);
    for (let light = 0; light < 3; light += 1) {
      if (Math.sin(time * (1.1 + light * 0.6) + offset) > -0.2) paint(layer, x + 4 + light * 6, bottom - 6, 3, 2, light ? clear : layer.bit);
    }
    if (guest === 'broken') {
      // What is left of the glass, and the puddle.
      for (let step = 0; step < width; step += 1) {
        const edge = Math.abs(step - width / 2) / (width / 2);
        const glass = Math.round(edge ** 2 * height * 0.8 + chance(step * 0.7 + 3) * 7);
        paint(layer, x + step, bottom - 10 - glass, 1, glass, step < 2 || step > width - 3 ? shine : dark);
      }
      const squash = Math.sin(time * 2.6) > 0.55 ? 1 : 0;
      paint(layer, x - 12, bottom - 2, width + 20, 2, clear);
      paintMarks(layer, SLIME.slice(0, SLIME.length - squash), x + width / 2 - 14, bottom - 10 - (SLIME.length - squash) * 2, 2, shine, isBlinking(time, 1) ? shine : layer.wire);
      return;
    }
    paint(layer, x, top, width, height, dark);
    paint(layer, x + 3, top, width - 6, height, clear);
    for (const { x: across, y: up, size, pace, phase } of bubbles.slice(0, 9)) {
      const level = (up * height + time * pace) % (height - 8);
      paintBubble(layer, x + 4 + across * (width - 14) + Math.round(Math.sin(time + phase)), bottom - 16 - level, size, shine);
    }
    const float = Math.round(Math.sin(time * 0.8 + offset) * 3);
    const isBunny = guest === 'bunny';
    const marks = isBunny ? BUNNY : SLIME;
    const guestTop = top + (height - marks.length * 2) / 2 + float;
    // The cables that keep the bunny connected come up from the base and sway with it.
    if (isBunny) {
      const from = guestTop + 36;
      const length = bottom - 10 - from;
      for (const side of [-1, 1]) {
        for (let step = 0; step < length; step += 1) {
          paint(layer, middle + offset + side * (3 + Math.sin(step / length * Math.PI) * 7 + Math.sin(time * 0.8 + step * 0.1) * 0.8), from + step, 1, 1, layer.wire);
        }
      }
    }
    paintMarks(layer, marks, middle + offset - 14, guestTop, 2, isBunny ? layer.wire : shine, isBlinking(time, offset) ? (isBunny ? layer.wire : shine) : isBunny ? shine : layer.wire);
    paint(layer, x + 5, top + 5, 2, height - 24, shine);
    paint(layer, x + 5, top + height - 16, 2, 4, shine);
    paint(layer, x - 4, top - 8, width + 8, 8, layer.wire);
    paint(layer, x + 6, top - 12, width - 12, 4, layer.wire);
  };

  const drawLiquid = (layer, time) => {
    const { left, top, width, height, liquid } = layer;
    for (const { x, y, size, pace, phase } of bubbles) {
      const level = (y * height + time * pace) % (height + 12);
      paintBubble(layer, left + x * (width - 6) + Math.round(Math.sin(time * 1.2 + phase) * 1.5), top + height - level, size, liquid[0]);
    }
  };

  const drawLayer = (layer, time) => {
    const { left, top, width, height, pixels, effects, town, tones, shades, shifts } = layer;
    const slow = Math.floor(time * WIND);
    const fast = Math.floor(time * WIND * 2.3);
    // A soft bright band that rolls down the monitor.
    const band = time * 14 % (height + 160) - 40 + top;
    addWaves(layer, time);
    addShifts(layer, time);
    for (let row = 0; row < height; row += 1) {
      const y = row + top;
      const odd = y & 1;
      const first = (y * 2 & 255) << 8;
      const second = (y * 2 + 97 & 255) << 8;
      // The stains of the shadows are rounder and climb slowly.
      const stains = (y * 3 + slow & 255) << 8;
      const drift = (y * 3 + 140 - fast & 255) << 8;
      const glow = Math.max(0, 1 - Math.abs(y - band) / 24) * 0.05;
      const shift = shifts[row];
      const skips = layer.name === 'far' && hole && y >= hole.top && y < hole.bottom;
      for (let column = 0; column < width; column += 1) {
        if (skips && column + left === hole.left) column = hole.right - left;
        const at = row * width + column;
        const seen = Math.min(Math.max(column + shift, 0), width - 1);
        const spot = seen + left;
        const kind = town[row * width + seen];
        let tone;
        if (kind === INK) tone = layer.wire;
        else if (kind === WINDOW) tone = layer.lamp;
        else if (kind === SHADE) {
          const stain = noise[stains + (spot * 3 & 255)] + noise[drift + (spot * 3 + 61 & 255)] + effects[at] * 2;
          tone = shades[stain > 1.17 ? 2 : stain > 1.05 ? 1 : 0];
        } else {
          const haze = (noise[first + (spot - slow & 255)] + noise[second + (spot + 61 - fast & 255)]) * 0.5 + glow + effects[at];
          tone = tones[haze > 0.62 ? 2 : haze > 0.51 ? 1 : 0];
        }
        pixels[at] = tone[odd];
      }
    }
    const put = (x, y, tone) => {
      const row = Math.round(y) - top;
      if (row < 0 || row >= height) return;
      const column = x - left - shifts[row];
      if (column >= 0 && column < width) pixels[row * width + column] = tone[row + top & 1];
    };
    for (let index = 0; index < WIRES.length; index += 1) {
      for (let x = left; x < left + width; x += 1) put(x, wireAt(index, x, time), layer.wire);
    }
    if (layer.name === 'near') drawLiquid(layer, time);
    else for (const tube of TUBES) drawTube(layer, tube, time);
    for (const { x, y, size, start, pace } of burst) paintBubble(layer, x + Math.sin((time - start) * 5 + pace) * 1.5, y - (time - start) * pace, size, layer.liquid[2]);
    for (const { wire, x, way } of bits) {
      for (let tail = 0; tail < 6; tail += 1) {
        const at = Math.round(x) - tail * way;
        const y = wireAt(wire, at, time);
        put(at, y, layer.bit);
        if (tail < 2) { put(at, y - 1, layer.bit); put(at, y + 1, layer.bit); }
      }
    }
    layer.context.putImageData(layer.image, 0, 0);
  };

  const start = performance.now() - Math.random() * 60e3;
  const clock = () => (performance.now() - start) / 1000;
  let before = clock();
  const update = (time) => {
    const passed = Math.min(time - before, 0.3);
    before = time;
    waves = waves.filter((wave) => time - wave.start < WAVE_LIFE);
    burst = burst.filter((bubble) => time - bubble.start < 1.6);
    shaking *= 0.9;
    const half = document.body.clientWidth / cell / 2 + 10;
    bits = bits.map((bit) => ({ ...bit, x: bit.x + bit.way * BIT_SPEED * passed })).filter(({ x }) => Math.abs(x - middle) < half);
    if (time > nextBit) {
      nextBit = time + between([0.7, 2.2]);
      const way = Math.random() < 0.5 ? 1 : -1;
      bits.push({ wire: Math.floor(Math.random() * WIRES.length), x: middle - way * (half - 1), way });
    }
    if (time > glitch.start) {
      const next = time + between(GLITCH_REST);
      // The first pass only sets the clock, so the page never opens on a glitch.
      if (glitch.start) glitch.end = time + GLITCH_TIME;
      Object.assign(glitch, { start: next, top: Math.random() * innerHeight / cell * 0.8, height: between([8, 26]), shift: between([3, 7]) });
    }
    const wanted = performance.now() - bend.time < BEND_AFTER ? 1 : 0;
    bend.depth += (wanted - bend.depth) * 0.2;
    bend.y += (bend.toY - bend.y) * 0.35;
  };

  let timer = 0;
  const run = () => {
    clearTimeout(timer);
    // The browser can show the tab before the first measure.
    if (!layers[0].image || document.hidden || dialog?.open) return;
    const time = clock();
    if (!isStill()) update(time);
    for (const layer of layers) drawLayer(layer, time);
    if (!isStill()) timer = setTimeout(run, FRAME);
  };

  // A press or a landing shakes the lines and sends bits both ways.
  const ripple = (clientX, clientY, force = 0.14) => {
    if (isStill()) return;
    const x = (clientX + scrollX) / cell;
    waves = [...waves.slice(-3), { x, y: (clientY + scrollY) / cell, start: clock(), force }];
    shaking = Math.min(shaking + force * 14, 3);
    const y = (clientY + scrollY) / cell;
    burst = [...burst.slice(-12), ...Array.from({ length: 5 }, () => ({ x: x + (Math.random() - 0.5) * 24, y: y - Math.random() * 6, size: 1 + Math.floor(Math.random() * 3), start: clock(), pace: 14 + Math.random() * 16 }))];
    const wire = Math.floor(Math.random() * WIRES.length);
    bits = [...bits.slice(-10), { wire, x, way: 1 }, { wire, x, way: -1 }];
  };

  addEventListener('pointerdown', ({ target, clientX, clientY }) => {
    if (!target.closest?.('a, button, dialog')) ripple(clientX, clientY);
  }, { passive: true });
  addEventListener('pointermove', ({ pointerType, pageY }) => {
    if (pointerType !== 'mouse') return;
    bend.toY = pageY / cell;
    if (bend.depth < 0.05) bend.y = bend.toY;
    bend.time = performance.now();
  }, { passive: true });
  document.addEventListener('visibilitychange', run);
  document.addEventListener('site:motion', run);
  dialog?.addEventListener('close', run);
  new ResizeObserver(() => { measure(); run(); }).observe(document.body);

  return { ripple };
})();

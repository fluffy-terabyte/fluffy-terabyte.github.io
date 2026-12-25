(() => {
  const CELL = 36;
  const COLUMNS = 12;
  const WALK_SPEED = 130;
  const RUN_SPEED = 230;
  const FLY_SPEED = 260;
  const GRAVITY = 2600;
  const DIZZY_DROP = 260;
  const HOP_SPEED = 430;
  const HOP_PUSH = 150;
  const HOP_GRAVITY = 1400;
  const SIT_AFTER = 120e3;
  const SLEEP_AFTER = 145e3;
  const CALM_AFTER = 9e3;
  // How many squishes in a row it takes to reach each mood.
  const ANNOYED = 4;
  const ANGRY = 6;
  const LEAVES = 9;
  const CRIES = 13;
  // Turning back this many times while held makes her dizzy.
  const SHAKES = 6;
  // Moving this far over her head, there and back, is a stroke.
  const STROKE = 70;
  const VISITED_KEY = 'visited';
  // Month and day where the visitor is.
  const SPECIAL_DAYS = {
    '12-16': 'sayBirthday',
    '12-24': 'sayChristmas',
    '12-25': 'sayChristmas',
    '01-01': 'sayNewYear',
  };

  // First frame in img/fluffysita.png, then how long each frame lasts in ms.
  const EAT = [220, 110, 150, 220, 110, 150, 220, 110, 150, 220, 110, 150, 250, 500];
  const ANIMATIONS = {
    angry: [133, [150, 150]],
    blink: [135, [150]],
    dizzy: [136, [250, 250]],
    eat: [140, EAT],
    fall: [48, [100]],
    fly: [56, [250, 250]],
    happy: [154, [350, 350]],
    held: [67, [180, 180]],
    idle: [156, [500, 500]],
    jump: [73, [100]],
    land: [74, [160]],
    lookLeft: [158, [500]],
    lookRight: [159, [500]],
    love: [160, [300, 300]],
    run: [83, [100, 100, 100, 100]],
    sad: [163, [500]],
    sitBlink: [89, [150]],
    sitCry: [90, [300, 300, 300, 300]],
    sitIdle: [114, [500, 500]],
    sitSleep: [122, [700, 700]],
    talk: [166, [150, 150]],
    walk: [172, [100, 100, 100, 100]],
    wave: [168, [200, 200]],
    yawn: [170, [500, 500]],
  };
  const MOODS = { eat: 1, happy: 4, love: 4, talk: 6, wave: 4 };

  const root = document.documentElement;
  const card = document.getElementById('card');
  const mascot = document.getElementById('mascot');
  const bubble = document.getElementById('bubble');
  const week = document.getElementById('week');
  const ground = document.getElementById('ground');
  const wordmark = ground.querySelector('.wordmark');
  const isStill = () => root.classList.contains('still');
  const between = (low, high) => low + Math.random() * (high - low);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // x is her middle and y is the ground under her feet, both from the card's corner.
  let x = 0;
  let y = 0;
  let speedX = 0;
  let speedY = 0;
  let gravity = GRAVITY;
  let fallStart = 0;
  let facing = 1;
  let size = 0;
  let cardWidth = 0;
  // From top to bottom: the grass, the Twitch row, the support row and the footer.
  let floors = [];
  let floor = null;
  let nameBottom = 0;
  // idle, react, walk, held, fall or fly
  let mode = 'idle';
  const isMoving = () => mode === 'walk' || mode === 'fall' || mode === 'fly' || mode === 'held';
  let target = null;
  let animation = 'idle';
  let frame = 0;
  let frameTime = 0;
  let loopsLeft = Infinity;
  let onEnd = null;
  let lastActivity = performance.now();
  let nextBlink = 0;
  let nextPastime = 0;
  let pointer = { x: 0, time: -Infinity };
  let squishes = 0;
  let lastSquish = -Infinity;
  let bubbleTimer = 0;
  let bubbleSize = { width: 0, height: 0 };
  const lineIndex = {};
  let shakes = 0;

  // The sprite's cell is wider than she is, so its empty sides may hang off the card.
  const clampX = (value) => Math.min(Math.max(value, size * 0.3), cardWidth - size * 0.3);

  const measure = () => {
    const corner = card.getBoundingClientRect();
    size = mascot.offsetWidth;
    cardWidth = corner.width;
    const current = Math.max(floors.indexOf(floor), 0);
    floors = [ground, ...document.querySelectorAll('.actions, .support, footer')].map((element) => {
      const box = element.getBoundingClientRect();
      const left = box.left - corner.left;
      const right = box.right - corner.left;
      const min = left + size * 0.3;
      const max = right - size * 0.3;
      // Above the support row are the five social links, so there she stops between two of them.
      const stops = element.matches('.support') ? [1, 2, 3, 4].map((gap) => left + (right - left) * gap / 5) : [min, max];
      return { y: (element === ground ? box.bottom : box.top) - corner.top, left, right, min, max, stops };
    });
    floor = floors[current];
    nameBottom = wordmark.getBoundingClientRect().bottom - corner.top;
    bubble.style.maxWidth = `${cardWidth / 2 - size * 0.3 - 36}px`;
  };

  const draw = () => {
    const index = ANIMATIONS[animation][0] + frame;
    mascot.style.backgroundPosition = `${-(index % COLUMNS) * size}px ${-Math.floor(index / COLUMNS) * size}px`;
    // Standing sprites leave one empty row under the feet.
    const sink = animation.startsWith('sit') ? 0 : size / CELL;
    const squish = !isStill() && performance.now() - lastSquish < 140 ? ' scale(1.15, .75)' : '';
    mascot.style.transform = `translate(${Math.round(x - size / 2)}px, ${Math.round(y - size + sink)}px) scaleX(${facing})${squish}`;
    if (bubble.hidden) return;
    // Beside her, on the roomier side, and never over the name.
    const left = x > cardWidth / 2 ? x - size * 0.3 - bubbleSize.width - 4 : x + size * 0.3 + 4;
    const top = Math.max(y - size * 0.55 - bubbleSize.height / 2, nameBottom + 4);
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  };

  const play = (name, { loops = Infinity, then = null } = {}) => {
    if (name !== animation || loops !== Infinity) { frame = 0; frameTime = 0; }
    animation = name;
    loopsLeft = loops;
    onEnd = then;
  };

  const hush = () => { bubble.hidden = true; };
  // Goes through the lines of a key in order, so none repeats too soon.
  const say = (key, duration = 3200) => {
    const lines = site.t(key, schedule.values);
    const index = lineIndex[key] ?? Math.floor(Math.random() * lines.length);
    lineIndex[key] = index + 1;
    clearTimeout(bubbleTimer);
    bubble.textContent = lines[index % lines.length];
    bubble.hidden = false;
    // Wrapped text leaves the box at its maximum width, so it shrinks to the longest line.
    bubble.style.width = '';
    const text = document.createRange();
    text.selectNodeContents(bubble);
    bubble.style.width = `${Math.ceil(text.getBoundingClientRect().width) + 1}px`;
    bubbleSize = { width: bubble.offsetWidth, height: bubble.offsetHeight };
    bubbleTimer = setTimeout(hush, duration);
    draw();
  };

  const isAngry = () => squishes >= ANGRY;
  const within = (value) => Math.min(Math.max(value, floor.min), floor.max);
  const isGrounded = () => floor === floors[0];
  // Where she covers little or no text, so that is where she pauses.
  const isAside = () => floor.stops.some((stop) => Math.abs(x - stop) < 2);
  const isRight = () => x > (floor.left + floor.right) / 2;
  const otherSide = () => (isRight() ? floor.stops[0] : floor.stops.at(-1));
  const rest = () => {
    mode = 'idle';
    facing = 1;
    play(isAngry() ? 'angry' : 'idle');
    nextBlink = performance.now() + between(2000, 5000);
    nextPastime = performance.now() + (isAside() ? between(900, 2500) : between(300, 900));
  };
  const react = (name, loops, then = rest) => {
    mode = 'react';
    facing = 1;
    play(name, { loops, then });
    if (isStill()) { onEnd = null; draw(); }
  };

  const drop = (throwX = 0, throwY = 0) => {
    mode = 'fall';
    speedX = throwX;
    speedY = throwY;
    gravity = GRAVITY;
    fallStart = y;
    if (throwX) facing = Math.sign(throwX);
    play('fall');
    wake();
  };
  const flyTo = (toX, then = null, to = floor) => {
    mode = 'fly';
    facing = 1;
    // The floors are measured again when the card changes size, so this keeps the position in the list.
    target = { x: toX, floor: floors.indexOf(to), from: { x, y }, flown: 0, then };
    mascot.classList.add('airborne');
    play('fly');
    wake();
  };
  const walkTo = (toX, then, hurry = false) => {
    mode = 'walk';
    target = { x: toX, then, speed: hurry ? RUN_SPEED : WALK_SPEED };
    facing = toX < x ? -1 : 1;
    play(hurry ? 'run' : 'walk');
    wake();
  };
  const standOn = (on) => {
    floor = on;
    y = floor.y;
    mascot.classList.toggle('perched', !isGrounded());
    mascot.classList.remove('airborne');
  };
  const land = (on) => {
    standOn(on);
    const side = facing;
    const dizzy = shakes >= SHAKES || y - fallStart > DIZZY_DROP;
    shakes = 0;
    const then = target?.then;
    target = null;
    react('land', 1, () => {
      if (then) then();
      else if (dizzy) { react('dizzy', 4); say('sayDizzy', 2200); }
      else rest();
    });
    // The landing is drawn from the side, so she keeps looking where she was going.
    facing = side;
  };

  const chat = (key) => {
    if (isAngry()) { rest(); return; }
    react('talk', 5);
    say(key);
  };
  const gesture = () => { const name = pick(['wave', 'happy', 'eat', 'love']); react(name, name === 'eat' ? 1 : 3); };
  const wander = () => {
    const across = between(0.35, 0.9) * (floor.max - floor.min);
    walkTo(within(isRight() ? x - across : x + across), Math.random() < 0.5 ? gesture : rest);
  };
  const dash = () => walkTo(otherSide(), rest, true);
  const glide = () => flyTo(otherSide(), rest);
  const hop = (times, push) => {
    target = { then: () => (times > 1 ? hop(times - 1, push) : rest()) };
    drop(push, -HOP_SPEED);
    gravity = HOP_GRAVITY;
    play('jump');
  };
  const skip = () => {
    const push = isRight() ? -HOP_PUSH : HOP_PUSH;
    // She crouches before the first hop.
    react('land', 1, () => hop(3, push));
    facing = Math.sign(push);
  };
  const visit = () => {
    const [grass, ...rest] = floors;
    const to = pick(isGrounded() ? rest : [grass, grass, ...rest.filter((one) => one !== floor)]);
    flyTo(pick(to.stops), null, to);
  };
  const chatter = () => chat(Math.random() < 0.5 ? schedule.line : 'sayIdle');
  // Repeated entries come up more often.
  const MOVES = [visit, visit, visit, wander, wander, skip, dash, glide];
  const PAUSES = [gesture, gesture, chatter];
  let moved = false;
  let sinceVisit = 0;
  const live = () => {
    if (!isAside()) { walkTo(pick(floor.stops), rest); return; }
    // She never pauses twice in a row.
    moved = !moved || Math.random() < 0.5;
    // Her bubble would cover the buttons down there, so she only chats on the grass.
    if (moved) {
      // Chance alone could keep her on the grass for a long time.
      const move = sinceVisit > 2 ? visit : pick(MOVES);
      sinceVisit = move === visit ? 0 : sinceVisit + 1;
      move();
    } else if (isGrounded()) pick(PAUSES)();
    else gesture();
  };

  const comment = () => {
    lastActivity = performance.now();
    if (mode === 'idle' || (mode === 'react' && !isAngry())) chat(schedule.line);
  };

  const calmDown = () => {
    const wasAngry = isAngry();
    squishes = 0;
    if (wasAngry) { react('happy', 3); say('sayForgive'); }
  };

  const updateIdle = (now) => {
    if (squishes && now - lastSquish > CALM_AFTER) { calmDown(); return; }
    if (isAngry()) return;
    const quiet = now - lastActivity;
    if (animation === 'yawn') return;
    if (animation.startsWith('sit')) {
      if (quiet < SIT_AFTER) { rest(); return; }
      if (quiet > SLEEP_AFTER && animation === 'sitIdle') play('sitSleep');
      return;
    }
    if (quiet > SIT_AFTER) { play('yawn', { loops: 1, then: () => play('sitIdle') }); return; }
    if (now > nextPastime) { live(); return; }
    if (animation === 'blink') return;
    if (now > nextBlink) {
      nextBlink = now + between(2000, 5500);
      play('blink', { loops: 1, then: () => play('idle') });
      return;
    }
    const distance = now - pointer.time < 2500 ? pointer.x - x : 0;
    const gaze = Math.abs(distance) < size ? 'idle' : distance < 0 ? 'lookLeft' : 'lookRight';
    if (gaze !== animation) play(gaze);
  };

  const arriveAt = () => {
    const { then } = target;
    target = null;
    then();
  };
  const update = (now, seconds) => {
    if (mode === 'walk') {
      const step = target.speed * seconds;
      const distance = target.x - x;
      if (Math.abs(distance) <= step) { x = target.x; arriveAt(); }
      else x += Math.sign(distance) * step;
    } else if (mode === 'fall') {
      const before = y;
      speedY += gravity * seconds;
      y += speedY * seconds;
      x += speedX * seconds;
      if (clampX(x) !== x) { x = clampX(x); speedX *= -0.5; facing *= -1; }
      const reached = floors.find((one) => before <= one.y && y >= one.y && x >= one.left && x <= one.right);
      if (reached && speedY > 0) land(reached);
      else if (y > floors.at(-1).y) land(floors.at(-1));
    } else if (mode === 'fly') {
      const { from } = target;
      const dx = target.x - from.x;
      const dy = floors[target.floor].y - from.y;
      const distance = Math.hypot(dx, dy);
      // She picks up speed, slows down at the end and rises in between.
      const pace = Math.min(1, 0.3 + target.flown / 60, 0.3 + (distance - target.flown) / 120);
      target.flown += FLY_SPEED * pace * seconds;
      const done = target.flown / distance;
      if (target.flown >= distance) {
        x = target.x;
        standOn(floors[target.floor]);
        const { then } = target;
        target = null;
        (then ?? rest)();
      } else {
        x = from.x + dx * done;
        y = from.y + dy * done - Math.sin(Math.PI * done) * size * 0.4 * Math.abs(dx) / distance;
      }
    } else if (mode === 'idle') updateIdle(now);

    frameTime += seconds * 1000;
    const durations = ANIMATIONS[animation][1];
    if (frameTime < durations[frame]) return;
    frameTime = 0;
    frame += 1;
    if (frame < durations.length) return;
    frame = 0;
    loopsLeft -= 1;
    if (loopsLeft > 0) return;
    const then = onEnd;
    onEnd = null;
    loopsLeft = Infinity;
    if (then) then();
  };

  let previous = performance.now();
  let timer = 0;
  let request = 0;
  const tick = () => {
    const now = performance.now();
    // A background tab pauses her, so cap the step she takes on return.
    update(now, Math.min(now - previous, 120) / 1000);
    previous = now;
    draw();
    wake();
  };
  // Every screen frame while she moves. Standing still, ten checks a second are enough.
  function wake() {
    clearTimeout(timer);
    cancelAnimationFrame(request);
    if (isStill() || document.hidden || week.open) return;
    if (isMoving()) request = requestAnimationFrame(tick);
    else timer = setTimeout(tick, 100);
  }

  const storm = () => walkTo(otherSide(), rest, true);
  const squish = () => {
    const now = performance.now();
    if (now - lastSquish > CALM_AFTER) squishes = 0;
    lastActivity = now;
    lastSquish = now;
    squishes += 1;
    if (mode === 'fall' || mode === 'fly') { say('sayPet', 2200); return; }
    if (squishes < ANNOYED) { react('love', 3); say('sayPet', 2200); }
    else if (squishes < ANGRY) { react('sad', 4); say('sayAnnoyed', 2200); }
    else if (squishes >= CRIES) { react('sitCry', 4); say('sayCry', 4000); }
    else if (squishes === LEAVES && !isStill()) { react('angry', 4, storm); say('sayLeave', 2200); }
    else { react('angry', 8); say('sayAngry', 2200); }
  };

  const isOnHead = ({ clientX, clientY }) => {
    const corner = card.getBoundingClientRect();
    const above = y - (clientY - corner.top);
    return Math.abs(clientX - corner.left - x) < size * 0.32 && above > size * 0.4 && above < size;
  };
  let stroke = { x: 0, way: 0, turns: 0, distance: 0, time: -Infinity };
  let lastPet = -Infinity;
  const pet = () => {
    const now = performance.now();
    const again = now - lastPet < 3000;
    lastPet = now;
    lastActivity = now;
    // Petting also calms her down.
    if (isAngry()) { calmDown(); return; }
    squishes = 0;
    target = null;
    react('love', 3);
    if (!again) say('sayStroke', 2400);
  };
  const followStroke = (event) => {
    if (mode === 'held' || mode === 'fall' || mode === 'fly') return false;
    const now = performance.now();
    if (!isOnHead(event)) return false;
    // She stops walking and waits while a hand is on her head.
    if (mode === 'walk' && target.speed === WALK_SPEED) { target = null; rest(); }
    nextPastime = Math.max(nextPastime, now + 1200);
    if (now - stroke.time > 700) stroke = { x: event.clientX, way: 0, turns: 0, distance: 0, time: now };
    const step = event.clientX - stroke.x;
    if (!step) return false;
    if (stroke.way && Math.sign(step) !== stroke.way) stroke.turns += 1;
    stroke = { ...stroke, x: event.clientX, way: Math.sign(step), distance: stroke.distance + Math.abs(step), time: now };
    if (stroke.turns < 1 || stroke.distance < STROKE) return false;
    stroke = { ...stroke, turns: 0, distance: 0 };
    pet();
    return true;
  };
  card.addEventListener('pointermove', (event) => {
    if (!grab) followStroke(event);
  });

  const covers = (element) => {
    const corner = card.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const middle = corner.left + x;
    const feet = corner.top + y;
    return box.right > middle - size * 0.3 && box.left < middle + size * 0.3
      && box.bottom > feet - size * 0.85 && box.top < feet - 1;
  };
  // Whoever goes for a link behind her gets a clear view of it.
  const stepAside = (link) => {
    if (isStill() || isGrounded() || grab || isMoving() && mode !== 'walk' || !covers(link)) return;
    hush();
    flyTo(pick(floors[0].stops), null, floors[0]);
  };
  const makeWay = (event) => {
    const link = event.target.closest('a, button');
    if (link && link !== mascot && !isOnHead(event)) stepAside(link);
  };
  card.addEventListener('pointermove', makeWay);
  card.addEventListener('pointerdown', makeWay);
  card.addEventListener('focusin', ({ target: focused }) => { if (focused !== mascot) stepAside(focused); });

  const MAX_THROW = 1500;
  let grab = null;
  let trail = [];
  let direction = 0;
  let dragged = false;
  let skipClick = false;
  const press = (event) => {
    if (event.button !== 0) return;
    grab = { x: event.clientX, y: event.clientY, onHead: isOnHead(event), petted: false };
    trail = [];
    dragged = false;
    skipClick = false;
    mascot.setPointerCapture(event.pointerId);
  };
  mascot.addEventListener('pointerdown', press);
  mascot.addEventListener('pointermove', (event) => {
    if (!grab) return;
    const movedX = Math.abs(event.clientX - grab.x);
    const movedY = Math.abs(event.clientY - grab.y);
    if (!dragged && Math.hypot(movedX, movedY) < 8) return;
    // A finger rubbing her head strokes her. Pulling further than that picks her up.
    if (!dragged && grab.onHead && movedX < size * 0.45 && movedY < size * 0.25) {
      if (followStroke(event)) grab.petted = true;
      return;
    }
    if (!dragged) {
      dragged = true;
      mode = 'held';
      target = null;
      facing = 1;
      hush();
      shakes = 0;
      play('held');
      wake();
      mascot.classList.add('held');
    }
    const corner = card.getBoundingClientRect();
    const moved = Math.sign(Math.trunc((event.clientX - corner.left - x) / 6));
    if (moved && moved !== direction) { shakes += 1; direction = moved; }
    x = event.clientX - corner.left;
    // The hand in the sprite sits four sprite pixels below its top edge.
    y = event.clientY - corner.top + size * (1 - 4 / CELL);
    trail = [...trail.filter(({ time }) => event.timeStamp - time < 100), { x, y, time: event.timeStamp }];
    if (isStill()) draw();
  });
  // Pixels per second over the last tenth of a second before letting go.
  const throwSpeed = (axis, now) => {
    const [first] = trail;
    const last = trail.at(-1);
    if (!first || now - last.time > 80 || last.time - first.time < 10) return 0;
    const speed = (last[axis] - first[axis]) / (last.time - first.time) * 1000;
    return Math.min(Math.max(speed, -MAX_THROW), MAX_THROW);
  };
  const release = ({ timeStamp }) => {
    if (!grab) return;
    if (grab.petted && !dragged) skipClick = true;
    grab = null;
    if (!dragged) return;
    lastActivity = performance.now();
    mascot.classList.remove('held');
    x = clampX(x);
    const last = floors.at(-1);
    if (isStill()) {
      floor = floors.find((one) => y <= one.y && x >= one.left && x <= one.right) ?? last;
      y = floor.y;
      mascot.classList.toggle('perched', !isGrounded());
      rest();
      draw();
    } else if (y <= last.y) drop(throwSpeed('x', timeStamp), throwSpeed('y', timeStamp));
    else flyTo(x, null, last);
  };
  mascot.addEventListener('pointerup', release);
  mascot.addEventListener('pointercancel', release);
  mascot.addEventListener('lostpointercapture', release);
  mascot.addEventListener('click', () => {
    if (dragged || skipClick) dragged = skipClick = false;
    else squish();
  });
  // Perched, she only takes the presses that no link or button wants.
  const isForHer = ({ target: pressed, clientX, clientY }) => {
    if (!mascot.classList.contains('perched') || pressed.closest('a, button')) return false;
    const corner = card.getBoundingClientRect();
    const above = y - (clientY - corner.top);
    return Math.abs(clientX - corner.left - x) < size * 0.3 && above > 0 && above < size * 0.85;
  };
  card.addEventListener('pointerdown', (event) => { if (event.pointerType === 'mouse' && isForHer(event)) press(event); });
  card.addEventListener('click', (event) => {
    if (!isForHer(event)) return;
    if (dragged || skipClick) dragged = skipClick = false;
    else squish();
  });

  const showMood = ({ currentTarget }) => {
    lastActivity = performance.now();
    const { mood } = currentTarget.dataset;
    if (!isAngry() && (mode === 'idle' || mode === 'react')) react(mood, MOODS[mood]);
  };
  for (const link of document.querySelectorAll('[data-mood]')) {
    link.addEventListener('pointerenter', showMood);
    link.addEventListener('focus', showMood);
  }

  addEventListener('pointermove', ({ pageX, pointerType }) => {
    lastActivity = performance.now();
    if (pointerType === 'mouse') pointer = { x: pageX - card.offsetLeft, time: lastActivity };
  }, { passive: true });
  addEventListener('scroll', () => { lastActivity = performance.now(); }, { passive: true });

  new ResizeObserver(() => {
    const oldWidth = cardWidth;
    measure();
    if (mode === 'held' || mode === 'fly' || mode === 'fall') return;
    x = within(oldWidth ? x * cardWidth / oldWidth : x);
    y = floor.y;
    draw();
  }).observe(card);
  document.addEventListener('site:language', () => {
    if (mode === 'idle' || mode === 'react') { react('wave', 4); say('sayHello', 2200); }
    else hush();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  week.addEventListener('close', wake);
  document.addEventListener('site:motion', () => {
    hush();
    target = null;
    mascot.classList.remove('held', 'airborne');
    x = clampX(x);
    y = floor.y;
    rest();
    draw();
    wake();
  });

  const greeting = () => {
    let visited = false;
    try {
      visited = localStorage.getItem(VISITED_KEY) === 'yes';
      localStorage.setItem(VISITED_KEY, 'yes');
    } catch {}
    if (schedule.visitorDay in SPECIAL_DAYS) return SPECIAL_DAYS[schedule.visitorDay];
    if (schedule.visitorHour < 5) return 'sayNight';
    return visited ? 'sayBack' : 'sayHello';
  };
  const settle = async () => {
    await schedule.ready;
    comment();
  };

  mascot.hidden = false;
  measure();
  x = floor.max;
  y = floor.y;
  if (!isStill()) {
    y = -size;
    flyTo(x, () => {
      react('wave', 6, settle);
      say(greeting(), 2600);
    });
  }
  draw();
})();

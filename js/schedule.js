// The stream calendar and the live status come from Twitch on every visit, so there is
// nothing to update here each week. Two settings are ours:
// The usual days, in Colombia time, shown with a sprout only when Twitch has no stream
// ahead or does not answer.
// day: 0 is Sunday, 1 is Monday, up to 6 for Saturday.
const USUAL_DAYS = [
  { day: 2, time: '20:30' },
  { day: 3, time: '20:30' },
  { day: 4, time: '20:30' },
  { day: 6, time: '16:30' },
  { day: 0, time: '16:30' },
];
// Colombia dates without a stream, such as '2026-12-31'. Twitch does not publish
// which week of a repeating stream was cancelled.
const DAYS_OFF = [];

(() => {
  const CALENDAR = 'https://api.twitch.tv/helix/schedule/icalendar?broadcaster_id=1509377990';
  // Whether the channel is on, whatever the calendar says: Twitch redirects this preview to a
  // placeholder while it is offline.
  const LIVE_PREVIEW = 'https://static-cdn.jtvnw.net/previews-ttv/live_user_fluffy_byte-80x45.jpg';
  const TIMEOUT = 8e3;
  // Quick answers need no loading text.
  const SLOW = 500;
  const MINUTE = 60e3;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;
  const WEEK = 7 * DAY;
  // How old the calendar can get on a page that stays open.
  const FRESH = 10 * MINUTE;
  const COLOMBIA = 'America/Bogota';
  // Colombia has no daylight saving time.
  const COLOMBIA_OFFSET = -5 * 60 * MINUTE;

  // Creating a formatter is slow on phones and each render needs hundreds, so they are kept.
  const formatters = new Map();
  const formatter = (timeZone, options, locale = site.locale) => {
    const key = JSON.stringify([locale, timeZone, options]);
    if (!formatters.has(key)) formatters.set(key, new Intl.DateTimeFormat(locale, { timeZone, ...options }));
    return formatters.get(key);
  };
  const isoDay = (date, timeZone) => formatter(timeZone, {}, 'en-CA').format(date);
  const TIME = { hour: 'numeric', minute: '2-digit' };
  const hour = (date, timeZone) => formatter(timeZone, TIME).format(date);
  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  // Twitch writes the time of the zone chosen in its settings, such as TZID=/America/Bogota.
  const parseDate = (block, name) => {
    const [, zone = COLOMBIA, year, month, day, hours, minutes, utc] = block.match(new RegExp(`^${name}(?:;TZID=/?([^:;\\r\\n]+))?[^:\\r\\n]*:(\\d{4})(\\d\\d)(\\d\\d)T(\\d\\d)(\\d\\d)\\d\\d(Z?)`, 'm'));
    const clock = Date.UTC(year, month - 1, day, hours, minutes);
    if (utc) return clock;
    const { year: y, month: m, day: d, hour: h, minute: n } = Object.fromEntries(
      formatter(zone, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }, 'en')
        .formatToParts(clock).map(({ type, value }) => [type, Number(value)]),
    );
    return 2 * clock - Date.UTC(y, m - 1, d, h, n);
  };
  const parseCalendar = (text) => text.replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).map((block) => {
    const field = (name) => {
      const value = block.match(new RegExp(`^${name}[^:\\r\\n]*:(.*)$`, 'm'))?.[1].trim() ?? '';
      return value.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1');
    };
    const start = parseDate(block, 'DTSTART');
    return {
      start,
      length: parseDate(block, 'DTEND') - start,
      title: field('SUMMARY'),
      game: field('CATEGORIES'),
      weekly: field('RRULE').includes('FREQ=WEEKLY'),
    };
  });

  let events = [];
  let loaded = false;
  let isSlow = false;
  let failed = false;
  let live = false;

  const colombiaDay = ({ start }) => isoDay(start, COLOMBIA);

  // Every announced stream of the last week and the next ones, sorted. A one-time stream replaces a weekly one.
  const planned = () => {
    const from = Date.now() - WEEK;
    const all = events.flatMap((event) => {
      if (!event.weekly) return [event];
      const past = Math.max(0, Math.ceil((from - event.start) / WEEK));
      return Array.from({ length: 5 }, (_, week) => ({ ...event, start: event.start + (past + week) * WEEK }));
    }).filter(({ start }) => start >= from);
    const single = new Set(all.filter(({ weekly }) => !weekly).map(colombiaDay));
    return all
      .filter((event) => !DAYS_OFF.includes(colombiaDay(event)) && (!event.weekly || !single.has(colombiaDay(event))))
      .map((event) => ({ ...event, kind: 'planned', over: event.start + event.length <= Date.now() }))
      .sort((a, b) => a.start - b.start);
  };

  // The usual days of the next seven that have nothing announced.
  const usual = (announced) => {
    const taken = new Set(announced.map(colombiaDay));
    // Reading this date with UTC getters gives the wall clock in Colombia.
    const colombia = new Date(Date.now() + COLOMBIA_OFFSET);
    return USUAL_DAYS.map(({ day, time }) => {
      const [hours, minutes] = time.split(':').map(Number);
      const date = colombia.getUTCDate() + (day - colombia.getUTCDay() + 7) % 7;
      const start = Date.UTC(colombia.getUTCFullYear(), colombia.getUTCMonth(), date, hours, minutes) - COLOMBIA_OFFSET;
      return { kind: 'usual', start };
    }).filter((stream) => stream.start > Date.now() && !taken.has(colombiaDay(stream)) && !DAYS_OFF.includes(colombiaDay(stream)))
      .sort((a, b) => a.start - b.start);
  };

  const dayName = (date, zone = timezone.current) => {
    const day = isoDay(date, zone);
    if (day === isoDay(Date.now(), timezone.current)) return site.t('today').toLocaleLowerCase(site.locale);
    if (day === isoDay(Date.now() + DAY, timezone.current)) return site.t('tomorrow').toLocaleLowerCase(site.locale);
    return ['weekday', 'day'].map((part) => formatter(zone, { [part]: part === 'day' ? 'numeric' : 'long' }).format(date)).join(' ');
  };
  const when = (date) => site.t('at', { day: dayName(date), time: hour(date, timezone.current) });

  const timeLeft = (date) => {
    const minutes = Math.max(1, Math.round((date - Date.now()) / MINUTE));
    const [value, unit] = minutes < 60 ? [minutes, 'minute']
      : minutes < 24 * 60 ? [Math.round(minutes / 60), 'hour']
        : [Math.round(minutes / (24 * 60)), 'day'];
    return new Intl.RelativeTimeFormat(site.locale).format(value, unit);
  };

  const setText = (id, text) => {
    const node = document.getElementById(id);
    if (node.textContent !== text) node.textContent = text;
  };
  const child = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };

  const days = document.getElementById('days');
  const twitch = document.getElementById('twitch-label');
  const box = document.getElementById('next-stream');
  const time = document.getElementById('stream-time');
  let shown = null;

  const row = (stream) => {
    const { kind, start, over, title, game } = stream;
    const item = document.createElement('li');
    item.className = `day ${kind}${over ? ' over' : ''}${stream === shown ? ' next' : ''}`;
    const about = kind === 'live' ? site.t('liveTitle')
      : kind === 'usual' ? site.t('usual')
        : site.locale.startsWith('es') ? title : game;
    const time = kind === 'live' ? 'now' : over ? 'over' : null;
    item.append(
      child('b', capitalize(dayName(start))),
      child('b', time ? site.t(time) : hour(start, timezone.current)),
      child('span', about),
    );
    return item;
  };

  const dayOff = (noon, past) => {
    const item = document.createElement('li');
    item.className = `day off${past ? ' over' : ''}`;
    item.append(child('b', capitalize(dayName(noon, 'UTC'))), child('b', site.t('dayOff')));
    return item;
  };
  const describe = (next) => {
    const { kind, start, title, game } = shown;
    if (kind === 'live') {
      return [site.t('watchLive'), [site.t('liveTitle')], next ? site.t('liveNext', { when: when(next.start) }) : ''];
    }
    const label = kind === 'usual' ? site.t('usual') : `${site.t('nextStream')} ${timeLeft(start)}`;
    const about = kind === 'usual' ? site.t(failed ? 'offline' : 'usualDetail')
      : site.locale.startsWith('es') ? title : game;
    return [label, [capitalize(dayName(start)), hour(start, timezone.current)], about];
  };

  const render = () => {
    twitch.textContent = site.t(live ? 'watchLive' : 'watch');
    // A usual day shown now could be wrong a moment later, so nothing is said until Twitch answers.
    if (!loaded) {
      setText('stream-label', isSlow ? site.t('loading') : '');
      days.replaceChildren(child('li', site.t('loading')));
      return;
    }
    const announced = planned();
    const next = announced.find(({ start }) => start > Date.now());
    const habits = next ? [] : usual(announced);
    let streams = [...announced, ...habits];
    let current = null;
    if (live) {
      // She may start a little early or run past the planned end.
      const plan = announced.findLast(({ start }) => start < Date.now() + 2 * HOUR && start > Date.now() - 8 * HOUR);
      current = { kind: 'live', start: plan?.start ?? Date.now() };
      const day = colombiaDay(current);
      streams = [...streams.filter((stream) => colombiaDay(stream) !== day), current];
    }
    shown = current || next || habits[0];

    // Monday to Sunday, by the dates of the zone on screen. Noon UTC keeps each date fixed.
    const today = isoDay(Date.now(), timezone.current);
    const noon = Date.parse(`${today}T12:00Z`);
    const monday = noon - (new Date(noon).getUTCDay() + 6) % 7 * DAY;
    days.replaceChildren(...Array.from({ length: 7 }, (_, index) => monday + index * DAY).flatMap((date) => {
      const onDate = streams.filter(({ start }) => isoDay(start, timezone.current) === isoDay(date, 'UTC')).sort((a, b) => a.start - b.start);
      return onDate.length ? onDate.map(row) : dayOff(date, date < noon);
    }));

    twitch.parentElement.classList.toggle('live', live);
    // The box takes visitors to the channel only while it is on.
    box.classList.toggle('live', live);
    if (live) box.href = twitch.parentElement.href;
    else box.removeAttribute('href');
    if (!shown) return;
    setText('leaf-day', capitalize(formatter(timezone.current, { weekday: 'short' }).format(shown.start).replace('.', '')));
    setText('leaf-date', formatter(timezone.current, { day: 'numeric' }, 'en').format(shown.start));
    const [label, title, detail] = describe(next);
    setText('stream-label', label);
    if (time.textContent !== title.join(' ')) {
      time.replaceChildren(title.join(' '));
      // The calendar leaf already shows the day, so here it is only for screen readers.
      if (title.length > 1) {
        const day = child('span', title[0]);
        day.className = 'hidden-text';
        time.replaceChildren(day, ` ${title[1]}`);
      }
    }
    setText('stream-detail', detail);
  };

  let asked = 0;
  const loadCalendar = async () => {
    asked = Date.now();
    try {
      const response = await fetch(CALENDAR, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT) });
      if (!response.ok) throw new Error(response.status);
      events = parseCalendar(await response.text());
      failed = false;
    } catch {
      failed = true;
    }
  };
  // Twitch keeps each answer: one minute while the channel is off, five while it is on.
  const checkLive = async () => {
    try {
      const { ok } = await fetch(LIVE_PREVIEW, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT) });
      live = ok;
    } catch {
      live = false;
    }
  };

  render();
  setTimeout(() => { isSlow = true; if (!loaded) render(); }, SLOW);
  Promise.all([loadCalendar(), checkLive()]).then(() => {
    loaded = true;
    render();
  });
  setInterval(render, 30e3);
  const refresh = async () => {
    if (document.hidden || !loaded) return;
    await Promise.all([checkLive(), Date.now() - asked > FRESH && loadCalendar()]);
    render();
  };
  setInterval(refresh, MINUTE);
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('site:language', render);
  document.addEventListener('site:timezone', render);
})();

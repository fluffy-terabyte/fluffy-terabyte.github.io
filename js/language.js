const site = (() => {
  const STORAGE_KEY = 'language';

  // Spanish text for elements with data-i18n lives in the HTML. Only text that
  // scripts write needs an entry in `es`.
  const strings = {
    es: {
      title: document.title,
      switchTo: 'English',
      today: 'Hoy',
      tomorrow: 'Mañana',
      dayOff: 'Sin directo',
      now: 'ahora',
      nextStream: 'Próximo directo',
      usual: 'Sin confirmar',
      over: 'Terminó',
      loading: 'Leyendo mi calendario de Twitch…',
      liveTitle: 'En directo ahora',
      livePlace: 'Estoy en Twitch',
      liveNext: 'El siguiente: {when}',
      usualDetail: 'Suelo hacer directo este día, pero aún no lo confirmo.',
      offline: 'No pude leer mi calendario de Twitch. Estos son mis días habituales.',
      watch: 'Mírame en Twitch',
      watchLive: 'Entra al directo',
      at: '{day}, {time}',
    },
    en: {
      title: 'fluffy_byte: VTuber and electronic bunny',
      switchTo: 'Español',
      today: 'Today',
      tomorrow: 'Tomorrow',
      dayOff: 'No stream',
      now: 'now',
      nextStream: 'Next stream',
      usual: 'Not confirmed',
      over: 'Ended',
      loading: 'Reading my Twitch calendar…',
      liveTitle: 'Live right now',
      livePlace: 'I am on Twitch',
      liveNext: 'Next one: {when}',
      usualDetail: 'I usually stream this day, but it is not confirmed yet.',
      offline: 'I could not read my Twitch calendar. These are my usual days.',
      watch: 'Watch me on Twitch',
      watchLive: 'Join the stream',
      at: '{day}, {time}',
      role: 'VTuber and electronic bunny',
      avatar: 'Drawing of fluffy_byte, with black hair and purple eyes',
      week: 'Schedule',
      openWeek: 'See schedule',
      close: 'Close',
      timezone: 'Time zone for the schedule',
      follow: 'Follow me',
      support: 'Support me',
      kofi: 'Tip me on Ko-fi',
      throne: 'Gifts on Throne',
      love: 'Made with',
      code: 'See the code on GitHub',
    },
  };

  const translated = [...document.querySelectorAll('[data-i18n]')];
  const labelled = [...document.querySelectorAll('[data-i18n-label]')];
  const avatar = document.getElementById('avatar');
  for (const element of translated) strings.es[element.dataset.i18n] = element.textContent;
  for (const element of labelled) strings.es[element.dataset.i18nLabel] = element.getAttribute('aria-label');
  strings.es.avatar = avatar.alt;

  const base = (tag) => tag.toLowerCase().split('-')[0];
  const detect = () => {
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
    if (saved in strings) return saved;
    const preferred = navigator.languages.find((tag) => base(tag) in strings);
    return preferred ? base(preferred) : 'en';
  };

  let language = detect();

  const api = {
    t(key, values = {}) {
      return strings[language][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
    },
    // A regional tag decides between 8:30 p. m. and 20:30.
    get locale() {
      return navigator.languages.find((tag) => tag.includes('-') && base(tag) === language)
        || { es: 'es-CO', en: 'en-US' }[language];
    },
  };

  const toggle = document.getElementById('language');
  const render = () => {
    document.documentElement.lang = language;
    document.title = api.t('title');
    for (const element of translated) element.textContent = api.t(element.dataset.i18n);
    for (const element of labelled) element.setAttribute('aria-label', api.t(element.dataset.i18nLabel));
    avatar.alt = api.t('avatar');
    toggle.textContent = api.t('switchTo');
    toggle.lang = language === 'es' ? 'en' : 'es';
    toggle.hidden = false;
  };

  toggle.addEventListener('click', () => {
    language = language === 'es' ? 'en' : 'es';
    try { localStorage.setItem(STORAGE_KEY, language); } catch {}
    render();
    document.dispatchEvent(new Event('site:language'));
  });
  render();

  return api;
})();

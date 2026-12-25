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
      liveNext: 'El siguiente: {when}',
      usualDetail: 'Suelo hacer directo este día, pero aún no lo confirmo.',
      offline: 'No pude leer mi calendario de Twitch. Estos son mis días habituales.',
      watch: 'Mírame en Twitch',
      watchLive: 'Entra al directo',
      at: '{day}, {time}',
      sayHello: ['¡Holi, conejito! 💜'],
      sayLive: ['¡Corre, estoy en directo!', '¡Te lo estás perdiendo!'],
      sayBack: ['¡Volviste, conejito! 💜', '¡Otra vez por aquí! 💜'],
      sayNight: ['Son las {now}, ¿no duermes?'],
      sayBirthday: ['¡Hoy es mi cumpleaños! 🎂'],
      sayChristmas: ['¡Feliz Navidad, conejito! 💜'],
      sayNewYear: ['¡Feliz año, conejito! 💜'],
      sayPlanned: ['¡Nos vemos {left}!', 'Guárdame sitio en el chat', 'Trae algo de comer'],
      saySoon: ['¡Ya casi! Empiezo {left}', 'Ve por agua, que empiezo {left}'],
      sayUsual: ['Ese día, quizá', 'Los brotes aún no son zanahorias'],
      sayIdle: ['Cada zanahoria es un directo', 'Huele a zanahoria fresca', '¿Ya tomaste agua, conejito?', 'Apachúrrame OvO', 'Toca donde quieras y voy', 'Bitácora: otro experimento fallido', 'Conejito te manda saludos', 'En Discord están los demás conejitos', 'Buena vibra o timeout ^-^'],
      sayPet: ['¡Ay! Hola', 'Jeje, cosquillas', 'Otra vez, otra vez'],
      sayStroke: ['¡Caricias! 💜', 'Ahí, justo ahí…', 'Así no me enojo nunca', 'Un poquito más, conejito'],
      sayAnnoyed: ['Oye, que me despeinas', 'Ya, ya, suavecito'],
      sayAngry: ['¡Que me aplastas!', '¡No soy un botón!', '¡Te lo advierto!'],
      sayLeave: ['¡Ya! Me voy de aquí'],
      sayCry: ['¡Buaaa! Solo quería una zanahoria'],
      sayForgive: ['Bueno, ya se me pasó'],
      sayDizzy: ['Todo me da vueltas…'],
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
      liveNext: 'Next one: {when}',
      usualDetail: 'I usually stream this day, but it is not confirmed yet.',
      offline: 'I could not read my Twitch calendar. These are my usual days.',
      watch: 'Watch me on Twitch',
      watchLive: 'Join the stream',
      at: '{day}, {time}',
      sayHello: ['Hi hi, little bunny! 💜'],
      sayLive: ['Run, I am live!', 'You are missing it!'],
      sayBack: ['You came back, little bunny! 💜', 'You again! 💜'],
      sayNight: ['It is {now}, no sleep?'],
      sayBirthday: ['It is my birthday today! 🎂'],
      sayChristmas: ['Merry Christmas, little bunny! 💜'],
      sayNewYear: ['Happy new year, little bunny! 💜'],
      sayPlanned: ['See you {left}!', 'Save me a spot in chat', 'Bring snacks'],
      saySoon: ['Almost! I start {left}', 'Grab some water, I start {left}'],
      sayUsual: ['That day, maybe', 'Sprouts are not carrots yet'],
      sayIdle: ['Every carrot is a stream', 'Smells like fresh carrots', 'Did you drink water, little bunny?', 'Squish me OvO', 'Press anywhere and I will come', 'Lab log: another failed experiment', 'Conejito says hi', 'The other bunnies are on Discord', 'Good vibes or timeout ^-^'],
      sayPet: ['Oh! Hi', 'Hehe, that tickles', 'Again, again'],
      sayStroke: ['Head pats! 💜', 'Right there…', 'I could never get mad at this', 'A little more, bunny'],
      sayAnnoyed: ['Hey, watch the hair', 'Okay, okay, gently'],
      sayAngry: ['You are squishing me!', 'I am not a button!', 'I am warning you!'],
      sayLeave: ['That is it! I am leaving'],
      sayCry: ['Waaah! I just wanted a carrot'],
      sayForgive: ['Fine, I am over it'],
      sayDizzy: ['Everything is spinning…'],

      role: 'VTuber and electronic bunny',
      tagline: 'A talent for disaster, live',
      avatar: 'Drawing of fluffy_byte, with black hair and purple eyes',
      mascot: 'Squish Fluffysita, the mascot',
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
      const fill = (text) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);
      const text = strings[language][key];
      return Array.isArray(text) ? text.map(fill) : fill(text);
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

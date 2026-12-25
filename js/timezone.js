const timezone = (() => {
  const STORAGE_KEY = 'timezone';
  // Countries that span several zones also carry a city, in Spanish and English.
  const PLACES = [
    ['CO', 'America/Bogota'],
    ['AR', 'America/Argentina/Buenos_Aires'],
    ['BO', 'America/La_Paz'],
    ['BR', 'America/Sao_Paulo', 'São Paulo', 'São Paulo'],
    ['CL', 'America/Santiago'],
    ['CR', 'America/Costa_Rica'],
    ['DO', 'America/Santo_Domingo'],
    ['EC', 'America/Guayaquil'],
    ['GT', 'America/Guatemala'],
    ['MX', 'America/Mexico_City'],
    ['PE', 'America/Lima'],
    ['PR', 'America/Puerto_Rico'],
    ['UY', 'America/Montevideo'],
    ['VE', 'America/Caracas'],
    ['US', 'America/New_York', 'Nueva York', 'New York'],
    ['US', 'America/Chicago', 'Chicago', 'Chicago'],
    ['US', 'America/Denver', 'Denver', 'Denver'],
    ['US', 'America/Los_Angeles', 'Los Ángeles', 'Los Angeles'],
    ['CA', 'America/Toronto', 'Toronto', 'Toronto'],
    ['ES', 'Europe/Madrid'],
    ['DE', 'Europe/Berlin'],
    ['FR', 'Europe/Paris'],
    ['GB', 'Europe/London'],
    ['JP', 'Asia/Tokyo'],
    ['PH', 'Asia/Manila'],
    ['AU', 'Australia/Sydney', 'Sídney', 'Sydney'],
  ];

  // Browsers disagree on some names (Calcutta, Kolkata), so every zone goes through this one's.
  const canonical = (timeZone) => {
    try { return new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone; } catch { return null; }
  };
  const device = canonical();
  const places = PLACES.map(([country, zone, es, en]) => ({ country, zone: canonical(zone), city: { es, en } }));
  if (!places.some(({ zone }) => zone === device)) {
    const city = device.split('/').at(-1).replaceAll('_', ' ');
    places.unshift({ zone: device, city: { es: city, en: city } });
  }

  const read = () => {
    // ?tz=Europe/Madrid shows the page as someone there sees it.
    const requested = new URLSearchParams(location.search).get('tz');
    if (requested) return canonical(requested);
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  };
  const wanted = read();
  let current = places.some(({ zone }) => zone === wanted) ? wanted : device;

  const select = document.getElementById('timezone');
  const flag = (country) => String.fromCodePoint(...[...country].map((letter) => 0x1F1E6 + letter.charCodeAt(0) - 65));
  const render = () => {
    const language = document.documentElement.lang;
    const names = new Intl.DisplayNames(language, { type: 'region' });
    select.replaceChildren(...places.map(({ country, zone, city }) =>
      new Option(`${country ? flag(country) : '🌐'} ${city[language] || names.of(country)}`, zone, false, zone === current)));
    select.hidden = false;
  };
  select.addEventListener('change', () => {
    current = select.value;
    try {
      // Back on the device's own zone, the page follows the device again when it travels.
      if (current === device) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, current);
    } catch {}
    document.dispatchEvent(new Event('site:timezone'));
  });
  document.addEventListener('site:language', render);
  render();

  return { device, get current() { return current; } };
})();

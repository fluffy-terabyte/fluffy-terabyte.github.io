(() => {
  const STORAGE_KEY = 'motion';
  const root = document.documentElement;

  const readPreference = () => {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  };
  const savePreference = (value) => {
    try { localStorage.setItem(STORAGE_KEY, value); } catch {}
  };

  // Runs before the first paint, so a visitor who paused motion never sees it start.
  const preference = readPreference();
  const prefersStill = preference
    ? preference === 'off'
    : matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('still', prefersStill);

  document.addEventListener('DOMContentLoaded', () => {
    const avatar = document.getElementById('avatar');
    const toggle = document.getElementById('motion-toggle');

    const render = () => {
      const still = root.classList.contains('still');
      avatar.src = still ? '/img/avatar-still.webp' : '/img/avatar.webp';
      toggle.textContent = still ? 'Activar animación' : 'Pausar animación';
    };

    toggle.addEventListener('click', () => {
      savePreference(root.classList.toggle('still') ? 'off' : 'on');
      render();
    });
    toggle.hidden = false;
    render();
  });
})();

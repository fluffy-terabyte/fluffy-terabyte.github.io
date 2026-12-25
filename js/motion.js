(() => {
  // Runs before the first paint, so whoever asked their device for less motion never sees it start.
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');
  root.classList.toggle('still', reduced.matches);
  // The town follows the visitor's clock.
  const hour = new Date().getHours();
  if (hour < 6 || hour >= 19) root.classList.add('night');
  else if (hour < 8 || hour >= 17) root.classList.add('evening');

  document.addEventListener('DOMContentLoaded', () => {
    const avatar = document.getElementById('avatar');
    const render = () => {
      const drawing = reduced.matches ? '/img/avatar-still.webp' : '/img/avatar.webp';
      if (avatar.getAttribute('src') !== drawing) avatar.src = drawing;
    };
    reduced.addEventListener('change', () => {
      root.classList.toggle('still', reduced.matches);
      render();
      document.dispatchEvent(new Event('site:motion'));
    });
    render();
  });
})();

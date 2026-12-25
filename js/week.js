(() => {
  const week = document.getElementById('week');
  // fluffybyte.me/#horario opens the schedule, so it can be shared.
  const HASH = '#horario';
  const setHash = (hash) => history.replaceState(null, '', location.pathname + location.search + hash);
  const open = () => {
    if (week.open) return;
    week.showModal();
    setHash(HASH);
  };

  const opener = document.getElementById('open-week');
  opener.addEventListener('click', open);
  document.getElementById('close-week').addEventListener('click', () => week.close());
  // The panel fills the dialog, so a press on the dialog itself landed on the backdrop.
  week.addEventListener('pointerdown', ({ target }) => { if (target === week) week.close(); });
  week.addEventListener('close', () => setHash(''));
  const fromAddress = () => { if (location.hash === HASH) open(); };
  addEventListener('hashchange', fromAddress);
  fromAddress();
})();

(() => {
  // Joined here so spam bots do not find the address in the HTML.
  const address = ['collab', 'fluffybyte.me'].join('@');
  const link = document.getElementById('email');
  link.href = `mailto:${address}`;
  link.querySelector('span').textContent = address;
})();

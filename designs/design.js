// Tiny behaviour for the design mockups only: sticky header shadow + mobile drawer.
(function () {
  const head = document.querySelector('.site-head');
  const burger = document.querySelector('.burger');
  const drawer = document.querySelector('.drawer');

  const onScroll = () => {
    if (head) head.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (burger && drawer) {
    const setOpen = (open) => {
      drawer.classList.toggle('is-open', open);
      document.body.classList.toggle('is-menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
    };

    burger.addEventListener('click', () => {
      setOpen(!drawer.classList.contains('is-open'));
    });

    drawer.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }
})();

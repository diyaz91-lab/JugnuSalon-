/* =========================================================
   JUGNU SALON KOHAT — navigation
   Sticky header, mobile menu, in-page anchors, scroll bar
   and active-section highlighting.
   ========================================================= */
(function () {
  'use strict';
  var J = window.Jugnu;
  if (!J) return;

  J.onReady(function () {
    var $ = J.$, $$ = J.$$;
    var lenis = J.lenis;
    var reduce = J.reduce;

    var nav = $('#nav');
    var mb = $('#mb');
    var mbar = $('#mbar');
    var isHome = !!$('#hero');

    function setMenu(open) {
      if (!nav) return;
      nav.classList.toggle('open', open);
      if (mb) {
        mb.setAttribute('aria-expanded', open ? 'true' : 'false');
        mb.textContent = open ? 'Close' : 'Menu';
      }
      if (lenis) open ? lenis.stop() : lenis.start();
    }
    function closeMenu() {
      if (!nav || !nav.classList.contains('open')) return;
      setMenu(false);
    }

    if (mb) {
      mb.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav && nav.classList.contains('open')) closeMenu();
      });
    }

    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (nav && isHome) nav.classList.toggle('solid', y > 40);
      if (mbar) mbar.classList.toggle('show', y > window.innerHeight * 0.6);
    }, { passive: true });

    /* anchors */
    var anchorOffset = $('.page-hero') ? 84 : 72;
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var href = a.getAttribute('href');
        if (!href || href === '#') return;
        var el = document.querySelector(href);
        if (!el) return;
        e.preventDefault();
        closeMenu();
        if (lenis) lenis.start();
        var y = el.getBoundingClientRect().top + window.scrollY - anchorOffset;
        if (lenis && !reduce) lenis.scrollTo(y);
        else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
        history.replaceState(null, '', href);
      });
    });

    /* active nav link (home) */
    var navIds = ['story', 'services', 'bridal', 'gallery', 'reviews', 'contact'];
    var linkFor = function (id) { return $('.nav ul a[href="#' + id + '"]'); };
    if (isHome && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var link = linkFor(en.target.id);
          if (!link) return;
          if (en.isIntersecting) {
            $$('.nav ul a').forEach(function (a) { a.removeAttribute('aria-current'); });
            link.setAttribute('aria-current', 'true');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      navIds.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) io.observe(el);
      });
    }
  });
})();

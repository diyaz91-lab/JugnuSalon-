/* =========================================================
   JUGNU SALON KOHAT — core setup
   Shared helpers, motion flags, smooth scroll and the
   readiness hook used by every other module.
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var gsap = window.gsap || null;
  var ScrollTrigger = window.ScrollTrigger || null;
  var motion = !!(gsap && !reduce);

  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  var root = document.documentElement.getAttribute('data-root') || '';
  var asset = function (p) { return root + p; };

  /* ---------------------------------------------------------
     SMOOTH SCROLL
  --------------------------------------------------------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
    if (motion) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* ---------------------------------------------------------
     READY HOOK — wait for CMS hydration before binding
  --------------------------------------------------------- */
  var queue = [];
  var done = false;
  function run(fn) {
    try { fn(); } catch (err) { if (window.console) console.error(err); }
  }
  var hydration = (typeof window.__jugnuHydrate === 'function')
    ? window.__jugnuHydrate()
    : Promise.resolve();

  hydration.then(function () {
    done = true;
    queue.splice(0).forEach(run);
  });

  window.Jugnu = {
    $: $,
    $$: $$,
    reduce: reduce,
    finePointer: finePointer,
    gsap: gsap,
    ScrollTrigger: ScrollTrigger,
    motion: motion,
    lenis: lenis,
    asset: asset,
    onReady: function (fn) { if (done) run(fn); else queue.push(fn); }
  };
})();

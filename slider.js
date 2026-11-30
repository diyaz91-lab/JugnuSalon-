/* =========================================================
   JUGNU SALON KOHAT — sliders & carousels
   Before/after comparison, review carousel and the
   horizontal review deck on the services page.
   ========================================================= */
(function () {
  'use strict';
  var J = window.Jugnu;
  if (!J) return;

  J.onReady(function () {
    var $ = J.$, $$ = J.$$;
    var gsap = J.gsap;
    var ScrollTrigger = J.ScrollTrigger;
    var motion = J.motion;

    /* ---------------------------------------------------------
       BEFORE / AFTER SLIDER
    --------------------------------------------------------- */
    var ba = $('#ba');
    if (ba) {
      var dragging = false;
      var sweep = null;
      var clamp = function (v) { return Math.max(2, Math.min(98, v)); };
      var setP = function (v) { ba.style.setProperty('--p', clamp(v) + '%'); };
      var fromEvent = function (e) {
        var r = ba.getBoundingClientRect();
        setP(((e.clientX - r.left) / r.width) * 100);
      };
      ba.addEventListener('pointerdown', function (e) {
        dragging = true;
        if (sweep) { sweep.kill(); sweep = null; }
        if (ba.setPointerCapture) ba.setPointerCapture(e.pointerId);
        fromEvent(e);
      });
      ba.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
      ba.addEventListener('pointerup', function () { dragging = false; });
      ba.addEventListener('pointercancel', function () { dragging = false; });

      if (motion) {
        ScrollTrigger.create({
          trigger: ba, start: 'top 78%', once: true,
          onEnter: function () {
            var o = { v: 50 };
            sweep = gsap.timeline()
              .to(o, { v: 18, duration: 0.9, ease: 'power2.inOut', onUpdate: function () { setP(o.v); } })
              .to(o, { v: 82, duration: 1.2, ease: 'power2.inOut', onUpdate: function () { setP(o.v); } })
              .to(o, { v: 50, duration: 0.8, ease: 'power2.inOut', onUpdate: function () { setP(o.v); } });
          }
        });
      }
    }

    /* ---------------------------------------------------------
       REVIEWS CAROUSEL
    --------------------------------------------------------- */
    var revTrack = $('#revTrack');
    if (revTrack) {
      var slides = $$('.rev-slide', revTrack);
      var dotsWrap = $('#revDots');
      var ri = 0;
      var timer = null;
      slides.forEach(function (_, i) {
        var d = document.createElement('i');
        if (i === 0) d.className = 'on';
        d.addEventListener('click', function () { go(i); restart(); });
        dotsWrap.appendChild(d);
      });
      function go(i) {
        ri = (i + slides.length) % slides.length;
        revTrack.style.transform = 'translateX(-' + (ri * 100) + '%)';
        $$('i', dotsWrap).forEach(function (d, j) { d.classList.toggle('on', j === ri); });
      }
      function restart() {
        if (timer) clearInterval(timer);
        timer = setInterval(function () { go(ri + 1); }, 6500);
      }
      $('#revPrev').addEventListener('click', function () { go(ri - 1); restart(); });
      $('#revNext').addEventListener('click', function () { go(ri + 1); restart(); });
      revTrack.addEventListener('mouseenter', function () { if (timer) clearInterval(timer); });
      revTrack.addEventListener('mouseleave', restart);
      restart();
    }

    /* ---------------------------------------------------------
       REVIEW DECK ARROWS
    --------------------------------------------------------- */
    var deck = $('#revDeck');
    if (deck) {
      var prev = $('#revPrev');
      var next = $('#revNext');
      if (prev) prev.addEventListener('click', function () { deck.scrollBy({ left: -370, behavior: 'smooth' }); });
      if (next) next.addEventListener('click', function () { deck.scrollBy({ left: 370, behavior: 'smooth' }); });
    }
  });
})();

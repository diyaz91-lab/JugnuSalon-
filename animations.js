/* =========================================================
   JUGNU SALON KOHAT — animations
   Preloader, cinematic hero sequence, scroll reveals,
   split headings, parallax, counters and bridal video.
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
    var reduce = J.reduce;

    if (motion) document.documentElement.classList.add('motion-on');

    /* ---------------------------------------------------------
       PRELOADER + CINEMATIC HERO
    --------------------------------------------------------- */
    var loadEl = $('#load');
    var fg = $('#fg');
    var bgc = $('#bg');

    function setLoadProgress(p) {
      if (loadEl) loadEl.style.setProperty('--p', String(Math.min(1, Math.max(0, p))));
    }
    var loaderDone = false;
    function hideLoader(delay) {
      if (loaderDone) return;
      loaderDone = true;
      setLoadProgress(1);
      setTimeout(function () { if (loadEl) loadEl.classList.add('done'); }, delay || 0);
    }
    if (loadEl) setTimeout(function () { hideLoader(0); }, 5500);

    var SEQ_N = 123;
    var SEQ_SRC = function (i) { return J.asset('images/hero/hero-seq/f' + String(i + 1).padStart(3, '0') + '.webp'); };

    var W = 0, H = 0;
    var heroState = { f: 0 };
    var seq = [];
    var seqLoaded = 0;

    function cover(ctx, img, w, h, a) {
      if (!img || !img.naturalWidth) return;
      var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      ctx.globalAlpha = a;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }

    function nearestFrame(i) {
      for (var k = i; k >= 0; k--) {
        var im = seq[k];
        if (im && im.complete && im.naturalWidth) return im;
      }
      return null;
    }

    // Cross-blend neighbouring frames so the scrubbed sequence reads as fluid motion.
    function draw() {
      if (!W || !fg) return;
      var fx = fg.getContext('2d');
      var bx = bgc ? bgc.getContext('2d') : null;
      var f = Math.max(0, Math.min(SEQ_N - 1, heroState.f));
      var i = Math.floor(f), t = f - i;
      var a = nearestFrame(i);
      if (!a) return;
      var b = seq[Math.min(i + 1, SEQ_N - 1)];
      fx.clearRect(0, 0, W, H);
      cover(fx, a, W, H, 1);
      if (b && b !== a && b.complete && b.naturalWidth && t > 0.001) cover(fx, b, W, H, t);
      if (bx) {
        bx.clearRect(0, 0, 96, 170);
        cover(bx, a, 96, 170, 1);
        if (b && b !== a && b.complete && b.naturalWidth && t > 0.001) cover(bx, b, 96, 170, t);
      }
    }

    function sizeHero() {
      if (!fg) return;
      var r = fg.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 860 ? 1.5 : 2);
      W = fg.width = Math.max(1, Math.round(r.width * dpr));
      H = fg.height = Math.max(1, Math.round(r.height * dpr));
      if (bgc) { bgc.width = 96; bgc.height = 170; }
      draw();
    }

    if (fg) {
      for (var i = 0; i < SEQ_N; i++) {
        (function (idx) {
          var im = new Image();
          im.onload = im.onerror = function () {
            seqLoaded++;
            setLoadProgress(seqLoaded / SEQ_N);
            if (seqLoaded >= SEQ_N) hideLoader(220);
            if (Math.abs(idx - heroState.f) < 2.5) draw();
          };
          im.src = SEQ_SRC(idx);
          seq.push(im);
        })(i);
      }

      sizeHero();
      window.addEventListener('resize', sizeHero, { passive: true });
      window.addEventListener('load', sizeHero);

      if (!motion) {
        heroState.f = SEQ_N - 1;
        draw();
        if (gsap) {
          gsap.set(['#b1', '#b2', '#b3', '#cue'], { opacity: 0 });
          gsap.set('#b4', { opacity: 1, y: 0 });
          gsap.set('#glow', { opacity: 0.15 });
        } else {
          ['b1', 'b2', 'b3', 'cue'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.style.opacity = '0';
          });
          var b4 = document.getElementById('b4');
          if (b4) b4.style.opacity = '1';
          hideLoader(0);
        }
      } else {
        var tl = gsap.timeline({
          scrollTrigger: {
            trigger: '#hero',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.2
          }
        });
        var D = 10.27;
        tl.to(heroState, { f: SEQ_N - 1, duration: D, ease: 'power1.inOut', onUpdate: draw }, 0)
          .fromTo('#fg', { scale: 1 }, { scale: 1.07, duration: D + 1.2, ease: 'none' }, 0)
          .to('#cue', { opacity: 0, duration: 0.5 }, 0.3)
          .to('#b1', { opacity: 0, y: -40, duration: 1.1 }, 1.5)
          .fromTo('#b2', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 2.4)
          .to('#b2', { opacity: 0, y: -40, duration: 0.9 }, 4.3)
          .fromTo('#b3', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 5.4)
          .to('#b3', { opacity: 0, y: -40, duration: 0.8 }, 7.2)
          .fromTo('#glow', { opacity: 0 }, { opacity: 0.55, duration: 2.2, ease: 'sine.inOut' }, 6.6)
          .fromTo('#b4', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 8.7)
          .to({}, { duration: 0.01 }, D + 1.2);
      }
    }

    /* ---------------------------------------------------------
       SECTION REVEALS / SPLIT HEADINGS / PARALLAX / COUNTERS
    --------------------------------------------------------- */
    if (motion) {
      $$('.rv').forEach(function (el) {
        gsap.fromTo(el,
          { clipPath: 'inset(0 0 100% 0)', y: 44 },
          {
            clipPath: 'inset(0 0 -20% 0)', y: 0, duration: 1.15, ease: 'power3.out',
            clearProps: 'clipPath,transform',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true }
          });
      });

      var splitInners = [];
      $$('[data-split]').forEach(function (el) {
        var nodes = Array.from(el.childNodes);
        el.textContent = '';
        nodes.forEach(function (node) {
          if (node.nodeType === 3) {
            node.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(part)); return; }
              var w = document.createElement('span'); w.className = 'w';
              var inner = document.createElement('span'); inner.className = 'wi'; inner.textContent = part;
              w.appendChild(inner); el.appendChild(w); splitInners.push(inner);
            });
          } else {
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('span'); inner.className = 'wi';
            inner.appendChild(node);
            w.appendChild(inner); el.appendChild(w); splitInners.push(inner);
          }
        });
      });
      if (splitInners.length) {
        gsap.set(splitInners, { yPercent: 112 });
        $$('[data-split]').forEach(function (el) {
          var inners = $$('.wi', el);
          gsap.to(inners, {
            yPercent: 0, duration: 1.05, ease: 'power3.out', stagger: 0.045,
            scrollTrigger: { trigger: el, start: 'top 88%', once: true }
          });
        });
      }

      $$('.px').forEach(function (el) {
        gsap.fromTo(el, { yPercent: -6 }, {
          yPercent: 6, ease: 'none',
          scrollTrigger: { trigger: el.parentElement, scrub: true }
        });
      });

      $$('.num').forEach(function (el) {
        var end = parseInt(el.dataset.count, 10) || 0;
        var start = end > 1000 ? end - 30 : 0;
        var o = { v: start };
        gsap.to(o, {
          v: end, duration: 1.6, ease: 'power2.out',
          onUpdate: function () { el.textContent = String(Math.round(o.v)); },
          scrollTrigger: { trigger: el, start: 'top 90%', once: true }
        });
      });
    }

    /* ---------------------------------------------------------
       INTERIOR PAGE REVEALS
    --------------------------------------------------------- */
    var prs = $$('.pr');
    if (prs.length) {
      if (reduce || !('IntersectionObserver' in window)) {
        prs.forEach(function (el) { el.classList.add('in'); });
      } else {
        var pio = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            en.target.classList.add('in');
            pio.unobserve(en.target);
          });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
        prs.forEach(function (el) { pio.observe(el); });
      }
    }

    /* ---------------------------------------------------------
       BRIDAL VIDEO — plays only while on screen
    --------------------------------------------------------- */
    var bridalVideo = $('.bridal-video');
    if (bridalVideo && !reduce && 'IntersectionObserver' in window) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) bridalVideo.play().catch(function () {});
          else bridalVideo.pause();
        });
      }, { threshold: 0.3 });
      vio.observe(bridalVideo);
    }

    /* ---------------------------------------------------------
       REFRESH
    --------------------------------------------------------- */
    var refresh = function () { if (ScrollTrigger) ScrollTrigger.refresh(); };
    window.addEventListener('load', function () { setTimeout(refresh, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(refresh, 80); });
    setTimeout(refresh, 900);

    var rzTimer1, rzTimer2;
    window.addEventListener('resize', function () {
      clearTimeout(rzTimer1);
      rzTimer1 = setTimeout(function () { sizeHero(); refresh(); }, 200);
    }, { passive: true });
    window.addEventListener('orientationchange', function () {
      clearTimeout(rzTimer2);
      rzTimer2 = setTimeout(function () { sizeHero(); refresh(); }, 320);
    });

    if (!window.gsap) hideLoader(0);
  });
})();

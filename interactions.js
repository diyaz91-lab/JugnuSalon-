/* =========================================================
   JUGNU SALON KOHAT — interactions
   Lightbox, service filters & search, booking form,
   service pre-select, opening hours and cursor effects.
   ========================================================= */
(function () {
  'use strict';
  var J = window.Jugnu;
  if (!J) return;

  J.onReady(function () {
    var $ = J.$, $$ = J.$$;
    var lenis = J.lenis;
    var motion = J.motion;
    var finePointer = J.finePointer;
    var gsap = J.gsap;

    /* ---------------------------------------------------------
       LIGHTBOX (gallery + price lists)
    --------------------------------------------------------- */
    var lb = $('#lb');
    var lbImg = $('#lbImg');
    var lbCap = $('#lbCap');
    if (lb && lbImg) {
      var groupEls = function (g) { return $$('[data-lb="' + g + '"]'); };
      var lbGroup = [];
      var lbIndex = 0;
      var lastFocus = null;

      var showLb = function () {
        var el = lbGroup[lbIndex];
        if (!el) return;
        lbImg.src = el.dataset.full || '';
        lbImg.alt = el.dataset.cap || '';
        if (lbCap) lbCap.textContent = el.dataset.cap || '';
      };
      var openLb = function (g, i) {
        lbGroup = groupEls(g);
        if (!lbGroup.length) return;
        lbIndex = ((i % lbGroup.length) + lbGroup.length) % lbGroup.length;
        lastFocus = document.activeElement;
        showLb();
        lb.classList.add('on');
        document.body.style.overflow = 'hidden';
        if (lenis) lenis.stop();
        var x = $('#lbX');
        if (x) x.focus();
      };
      var closeLb = function () {
        lb.classList.remove('on');
        document.body.style.overflow = '';
        if (lenis) lenis.start();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      };
      var stepLb = function (d) {
        if (!lbGroup.length) return;
        lbIndex = (lbIndex + d + lbGroup.length) % lbGroup.length;
        showLb();
      };

      $$('[data-lb]').forEach(function (el) {
        var g = el.dataset.lb;
        var i = groupEls(g).indexOf(el);
        el.addEventListener('click', function () { openLb(g, i); });
        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(g, i); }
        });
      });

      var lbX = $('#lbX');
      if (lbX) lbX.addEventListener('click', closeLb);
      var lbP = $('#lbP');
      if (lbP) lbP.addEventListener('click', function () { stepLb(-1); });
      var lbN = $('#lbN');
      if (lbN) lbN.addEventListener('click', function () { stepLb(1); });
      lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
      window.addEventListener('keydown', function (e) {
        if (!lb.classList.contains('on')) return;
        if (e.key === 'Escape') closeLb();
        if (e.key === 'ArrowLeft') stepLb(-1);
        if (e.key === 'ArrowRight') stepLb(1);
      });
    }

    /* ---------------------------------------------------------
       MENU FILTER + SEARCH (home)
    --------------------------------------------------------- */
    var items = $$('.mi');
    if (items.length) {
      var chips = $$('.chips button');
      var search = $('#menuSearch');
      var empty = $('#miEmpty');
      var filter = 'all';

      var applyFilter = function () {
        var q = (search && search.value.trim().toLowerCase()) || '';
        var shown = 0;
        items.forEach(function (el) {
          var cats = (el.dataset.cat || '').split(' ');
          var inCat = filter === 'all' || cats.indexOf(filter) > -1;
          var hay = ((el.dataset.name || '') + ' ' + el.textContent).toLowerCase();
          var inSearch = !q || hay.indexOf(q) > -1;
          var show = inCat && inSearch;
          el.classList.toggle('hide', !show);
          if (show) shown++;
        });
        if (empty) empty.hidden = shown > 0;
        if (motion) {
          var visible = items.filter(function (el) { return !el.classList.contains('hide'); });
          gsap.fromTo(visible, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.03, overwrite: true });
        }
      };

      chips.forEach(function (ch) {
        ch.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('on'); });
          ch.classList.add('on');
          filter = ch.dataset.filter || 'all';
          applyFilter();
        });
      });
      if (search) search.addEventListener('input', applyFilter);
    }

    /* ---------------------------------------------------------
       CATEGORY FILTERS (interior pages)
    --------------------------------------------------------- */
    function wireFilter(btnSel, itemSel) {
      var btns = $$(btnSel);
      var list = $$(itemSel);
      if (!btns.length || !list.length) return;
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.dataset.svcFilter || btn.dataset.reelFilter || btn.dataset.tfFilter;
          btns.forEach(function (b) { b.classList.toggle('on', b === btn); });
          list.forEach(function (item) {
            var cat = item.dataset.svcCat || item.dataset.reelCat || item.dataset.tfCat;
            item.hidden = !(key === 'all' || cat === key);
          });
        });
      });
    }
    wireFilter('[data-svc-filter]', '[data-svc-cat]');
    wireFilter('[data-reel-filter]', '[data-reel-cat]');
    wireFilter('[data-tf-filter]', '[data-tf-cat]');

    /* ---------------------------------------------------------
       BOOKING FORM -> WHATSAPP
    --------------------------------------------------------- */
    var form = $('#bookForm');
    var statusEl = $('#formStatus');

    if (form) {
      var dateEl = $('#fDate');
      if (dateEl) {
        var d = new Date();
        var iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        dateEl.min = iso;
      }

      var setInvalid = function (el, bad) {
        if (!el) return;
        if (bad) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
      };

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = $('#fName');
        var phone = $('#fPhone');
        var service = $('#fService');
        var date = $('#fDate');
        var time = $('#fTime');
        var msg = $('#fMsg');

        var phoneOk = phone && /^[0-9+\-\s()]{7,}$/.test(phone.value.trim());
        var checks = [
          [name, !!name.value.trim()],
          [phone, phoneOk],
          [service, !!service.value],
          [date, !!date.value],
          [time, !!time.value]
        ];
        var firstBad = null;
        checks.forEach(function (pair) {
          var el = pair[0], ok = pair[1];
          setInvalid(el, !ok);
          if (!ok && !firstBad) firstBad = el;
        });

        if (firstBad) {
          if (statusEl) {
            statusEl.className = 'form-status bad';
            statusEl.textContent = 'Please complete the highlighted fields so we can prepare your request.';
          }
          firstBad.focus();
          return;
        }

        var lines = [
          'Assalam-o-Alaikum Jugnu Salon Kohat!',
          'I would like to book an appointment.',
          '',
          'Name: ' + name.value.trim(),
          'Phone: ' + phone.value.trim(),
          'Service: ' + service.value,
          'Preferred date: ' + date.value,
          'Preferred time: ' + time.value
        ];
        if (msg && msg.value.trim()) lines.push('Note: ' + msg.value.trim());
        var wa = 'https://wa.me/' + (window.__JUGNU_WA || '923331902062');
        var url = wa + '?text=' + encodeURIComponent(lines.join('\n'));

        window.open(url, '_blank', 'noopener');
        if (statusEl) {
          statusEl.className = 'form-status ok';
          statusEl.textContent = 'WhatsApp is opening with your request. Your booking is confirmed once the salon replies — we look forward to seeing you.';
        }
        form.reset();
        checks.forEach(function (pair) { setInvalid(pair[0], false); });
      });
    }

    /* ---------------------------------------------------------
       SERVICE PRE-SELECT
    --------------------------------------------------------- */
    var selectService = function (s) {
      var sel = $('#fService');
      var wanted = (s || '').trim().toLowerCase();
      if (!sel || !wanted) return;
      var opt = Array.from(sel.options).find(function (o) { return o.text.trim().toLowerCase() === wanted; });
      if (opt) sel.value = opt.value || opt.text;
    };

    $$('.book-jump').forEach(function (a) {
      a.addEventListener('click', function () {
        var s = (a.dataset.service || '').trim();
        if (!s) return;
        selectService(s);
        setTimeout(function () {
          var n = $('#fName');
          if (n) n.focus({ preventScroll: true });
        }, 700);
      });
    });

    var preService = new URLSearchParams(window.location.search).get('service');
    if (preService) {
      selectService(preService);
      if (window.location.hash === '#book') {
        var target = $('#book');
        if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 60);
      }
    }

    /* ---------------------------------------------------------
       HOURS — highlight today
    --------------------------------------------------------- */
    var today = new Date().getDay();
    var todayLi = $('#hrs li[data-day="' + today + '"]');
    if (todayLi) {
      todayLi.classList.add('today');
      var s = todayLi.querySelector('span:last-child');
      if (s) s.textContent = s.textContent + ' · Today';
    }

    /* ---------------------------------------------------------
       CUSTOM CURSOR + MAGNETIC BUTTONS
    --------------------------------------------------------- */
    if (motion && finePointer) {
      var cur = $('#cur');
      if (cur) {
        var cx = gsap.quickTo(cur, 'x', { duration: 0.3, ease: 'power3' });
        var cy = gsap.quickTo(cur, 'y', { duration: 0.3, ease: 'power3' });
        window.addEventListener('mousemove', function (e) { cx(e.clientX); cy(e.clientY); }, { passive: true });
        $$('a, button, [data-lb]').forEach(function (el) {
          el.addEventListener('mouseenter', function () { cur.classList.add('grow'); });
          el.addEventListener('mouseleave', function () { cur.classList.remove('grow'); });
        });
      }

      $$('.magnet').forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          gsap.to(el, {
            x: (e.clientX - r.left - r.width / 2) * 0.16,
            y: (e.clientY - r.top - r.height / 2) * 0.16,
            duration: 0.4, ease: 'power2.out'
          });
        });
        el.addEventListener('pointerleave', function () {
          gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'power3.out' });
        });
      });
    }
  });
})();

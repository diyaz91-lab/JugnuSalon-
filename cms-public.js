/* =========================================================
   JUGNU SALON KOHAT — public content hydration
   Loads published (or previewed draft) content from the admin
   CMS and applies it to the existing markup. If the API is not
   reachable the original static content is kept untouched.
   ========================================================= */
(function () {
  'use strict';

  var ROOT = document.documentElement.getAttribute('data-root') || '';

  function loadTiktokEmbeds() {
    if (!document.querySelector('.tiktok-embed')) return;
    var t = document.createElement('script');
    t.src = 'https://www.tiktok.com/embed.js';
    t.async = true;
    document.body.appendChild(t);
  }

  /* Modules wait on this promise before binding, so hydrated
     markup (CMS lists, prices, photos) is in place first. */
  window.__jugnuHydrate = function () {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    if (ctrl) setTimeout(function () { ctrl.abort(); }, 6000);

    return fetch('/api/content', { credentials: 'same-origin', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.settings) apply(data);
      })
      .catch(function () { /* keep the static site */ })
      .finally(loadTiktokEmbeds);
  };

  /* ---------------------------------------------------------
     helpers
  --------------------------------------------------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function rich(s) {
    var v = esc(s);
    v = v.replace(/\r\n/g, '\n').replace(/\n/g, '<br>');
    v = v.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    v = v.replace(/\*([^*]+)\*/g, '<i>$1</i>');
    return v;
  }
  function arr(v) { return Array.isArray(v) ? v : []; }

  var FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WEEK_ORDER = [2, 3, 4, 5, 6, 0, 1];

  function hourGroups(hours) {
    var groups = [];
    WEEK_ORDER.forEach(function (d) {
      var v = hours[String(d)] || 'Closed';
      var last = groups[groups.length - 1];
      if (last && last.value === v) last.days.push(d);
      else groups.push({ value: v, days: [d] });
    });
    return groups;
  }
  function groupLabel(g, mode) {
    // mode: 'footer' (short range / full single), 'full', 'short'
    if (g.days.length === 1) return mode === 'short' ? SHORT[g.days[0]] : FULL[g.days[0]];
    return SHORT[g.days[0]] + ' – ' + SHORT[g.days[g.days.length - 1]];
  }

  function apply(data) {
    var texts = data.texts || {};
    var images = data.images || {};
    var videos = data.videos || {};
    var lists = data.lists || {};
    var settings = data.settings || {};
    var contact = settings.contact || {};
    var social = settings.social || {};
    var hours = settings.hours || {};
    var booking = settings.booking || {};

    if (contact.phoneIntl) window.__JUGNU_WA = String(contact.phoneIntl).replace(/\D/g, '');
    if (contact.phoneDisplay) window.__JUGNU_PHONE_DISPLAY = contact.phoneDisplay;

    /* ---- text ---- */
    document.querySelectorAll('[data-cms]').forEach(function (el) {
      var key = el.getAttribute('data-cms');
      if (Object.prototype.hasOwnProperty.call(texts, key)) el.innerHTML = rich(texts[key]);
    });

    /* ---- image slots ---- */
    document.querySelectorAll('[data-cms-img]').forEach(function (el) {
      var item = images[el.getAttribute('data-cms-img')];
      if (!item || !item.src) return;
      el.setAttribute('src', item.src);
      if (item.alt) el.setAttribute('alt', item.alt);
      if (el.tagName === 'IMG' && item.alt) {
        var fig = el.closest('figure');
        if (fig) fig.setAttribute('data-full', item.src);
      }
    });

    /* ---- video slots ---- */
    document.querySelectorAll('[data-cms-video]').forEach(function (el) {
      var item = videos[el.getAttribute('data-cms-video')];
      if (!item) return;
      if (item.src) el.setAttribute('src', item.src);
      if (item.poster) el.setAttribute('poster', item.poster);
    });

    var phoneIntl = String(contact.phoneIntl || '923331902062').replace(/\D/g, '');
    var waBase = 'https://wa.me/' + phoneIntl;
    function waHref(message) {
      return waBase + '?text=' + encodeURIComponent(message || '');
    }
    function bookHref(service) {
      return ROOT + 'index.html?service=' + encodeURIComponent(service || '') + '#book';
    }

    /* ---- lists ---- */
    document.querySelectorAll('[data-cms-list]').forEach(function (box) {
      var name = box.getAttribute('data-cms-list');
      var items = lists[name];
      if (!Array.isArray(items)) return;
      var cat = box.getAttribute('data-cms-cat');
      var variant = box.getAttribute('data-cms-variant') || '';
      if (cat) items = items.filter(function (it) { return it.cat === cat; });

      if (name === 'menu') box.innerHTML = items.map(menuItem).join('') + '<p class="mi-empty" id="miEmpty" hidden>No services match your search.</p>';
      else if (name === 'svcCards') box.innerHTML = items.map(svcCard).join('');
      else if (name === 'pkgs') box.innerHTML = items.map(pkgCard).join('');
      else if (name === 'bridalPkgs') box.innerHTML = items.map(bridalPkg).join('');
      else if (name === 'reviews') box.innerHTML = items.map(reviewCard).join('');
      else if (name === 'lookbook') box.innerHTML = items.map(function (it) { return galleryFig(it, 'g', false, ''); }).join('');
      else if (name === 'transformations') {
        box.innerHTML = items.map(function (it) {
          return variant === 'compact' ? galleryFig(it, 'tk', false, '') : galleryFig(it, 'tr', false, 'tf');
        }).join('');
      } else if (name === 'pricelist') {
        box.innerHTML = items.map(function (it) {
          return '<figure data-lb="p" data-cap="Jugnu Salon Kohat — price list" data-full="' + esc(it.src) + '" tabindex="0" role="button" aria-label="View price list">' +
            '<img src="' + esc(it.src) + '" alt="' + esc(it.alt) + '" loading="lazy"></figure>';
        }).join('');
      } else if (name === 'socialPreviews') {
        box.innerHTML = items.map(function (it) { return socialPreview(it, social); }).join('');
      } else if (name === 'tiktokReels') {
        box.innerHTML = items.map(function (it, i) { return tiktokReel(it, i, social); }).join('');
      }

      if (box.classList.contains('tfg') && box.classList.contains('pr')) {
        box.querySelectorAll('.tfg-card').forEach(function (f) { f.classList.add('pr'); });
      }
    });

    function menuItem(it) {
      var catLabel = { bridal: 'Bridal', party: 'Party', mehndi: 'Mehndi', hair: 'Hair', skin: 'Skin', nails: 'Nails', body: 'Body' }[it.cat] || it.cat;
      return '<article class="mi rv" data-cat="' + esc(it.cat) + '" data-name="' + esc(it.name) + '">' +
        '<div><span class="cat">' + esc(catLabel) + '</span><h3>' + esc(it.name) + '</h3></div>' +
        '<p>' + rich(it.desc) + '</p>' +
        '<span class="price"><b>' + esc(it.price) + '</b>' + esc(it.note) + '</span>' +
        '<a class="btn mini book-jump" href="#book" data-service="' + esc(it.book) + '">Book</a>' +
        '</article>';
    }

    function svcCard(it) {
      return '<article class="svc-card"' + (it.wide ? ' style="grid-column:1/-1"' : '') + '>' +
        '<div><div class="svc-top"><h3>' + esc(it.name) + '</h3><span class="tag">' + esc(it.tag) + '</span></div>' +
        '<p>' + rich(it.desc) + '</p></div>' +
        '<div class="svc-foot"><span class="svc-price">' + esc(it.price) + '</span><span class="svc-actions">' +
        '<a class="btn" href="' + esc(waHref(it.wa)) + '" target="_blank" rel="noopener">Ask</a>' +
        '<a class="btn fill" href="' + esc(bookHref(it.book)) + '">Book</a>' +
        '</span></div></article>';
    }

    function pkgCard(it) {
      return '<article class="pkg pr' + (it.featured ? ' featured' : '') + '">' +
        (it.featured ? '<span class="flag">' + esc(it.flag || 'Featured') + '</span>' : '') +
        '<div><span class="no">' + esc(it.no) + '</span><h3>' + esc(it.title) + '</h3><p>' + rich(it.desc) + '</p></div>' +
        '<div class="pkg-foot"><span>' + esc(it.price) + '</span>' +
        '<a class="btn' + (it.featured ? ' fill' : '') + '" href="' + esc(waHref(it.wa)) + '" target="_blank" rel="noopener">' + esc(it.cta) + '</a></div>' +
        '</article>';
    }

    function bridalPkg(it) {
      var lis = String(it.items || '').split('\n').filter(Boolean).map(function (li) {
        return '<li>' + rich(li) + '</li>';
      }).join('');
      return '<article class="pk rv"><span class="pk-tag">' + esc(it.tag) + '</span><h3>' + esc(it.title) + '</h3>' +
        '<ul>' + lis + '</ul><p class="pk-price">' + esc(it.price) + '</p>' +
        '<a class="btn" href="' + esc(waHref(it.wa)) + '" target="_blank" rel="noopener">Enquire on WhatsApp</a></article>';
    }

    function reviewCard(it) {
      var stars = new Array(Math.max(1, Math.min(5, Number(it.stars) || 5)) + 1).join('★');
      var initial = String(it.name || 'G').trim().charAt(0).toUpperCase() || 'G';
      return '<article class="revc"><div>' +
        '<div class="stars"><span aria-label="' + stars.length + ' out of 5 stars">' + stars + '</span><span class="src">' + esc(it.source || 'Google') + '</span></div>' +
        '<blockquote>“' + rich(it.text) + '”</blockquote></div>' +
        '<div class="who"><div><b>' + esc(it.name) + '</b><span>' + esc(it.meta) + '</span></div><i aria-hidden="true">' + esc(initial) + '</i></div></article>';
    }

    function galleryFig(it, group, wide, tfFlag) {
      return '<figure class="tfg-card' + (tfFlag === 'tf' ? ' pr' : '') + '"' +
        (tfFlag ? ' data-tf-cat="' + esc(it.catKey) + '"' : '') +
        ' data-lb="' + group + '" data-cap="' + esc(it.caption) + '" data-full="' + esc(it.src) + '" tabindex="0" role="button" aria-label="View ' + esc(it.caption) + '">' +
        '<img src="' + esc(it.src) + '" width="' + esc(it.w || 736) + '" height="' + esc(it.h || 920) + '" alt="' + esc(it.alt) + '" loading="lazy">' +
        '<figcaption><span>' + esc(it.cat) + '</span>' + esc(it.caption) + '</figcaption></figure>';
    }

    function socialPreview(it, s) {
      return '<a class="tik rv" href="' + esc(s.tiktok || '') + '" target="_blank" rel="noopener" aria-label="Watch ' + esc(it.capTitle) + ' on TikTok">' +
        '<img src="' + esc(it.src) + '" width="' + esc(it.w || 736) + '" height="' + esc(it.h || 1104) + '" alt="' + esc(it.alt) + '" loading="lazy">' +
        '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>' +
        '<span class="tik-cap">' + esc(it.capTitle) + '<small>' + esc(it.capSub) + '</small></span></a>';
    }

    function tiktokReel(it, i, s) {
      var handle = String(s.tiktokHandle || '@jugnusalonkohat').replace(/^@/, '');
      var no = String(i + 1).padStart(2, '0') + ' / Reel';
      var page = 'https://www.tiktok.com/@' + handle + '/video/' + encodeURIComponent(it.vid);
      return '<article class="tt-card pr" data-reel-cat="' + esc(it.cat) + '">' +
        '<div class="tt-top"><span class="no">' + no + '</span><span class="tag">' + esc(it.tag) + '</span></div>' +
        '<div class="tt-embed"><blockquote class="tiktok-embed" cite="' + esc(page) + '" data-video-id="' + esc(it.vid) + '" style="max-width:100%;min-width:280px;margin:0 auto;">' +
        '<section><a target="_blank" title="@' + esc(handle) + '" href="https://www.tiktok.com/@' + esc(handle) + '?refer=embed">@' + esc(handle) + '</a></section></blockquote></div>' +
        '<div class="tt-foot"><span class="cap">' + esc(it.caption) + '</span><a href="' + esc(page) + '" target="_blank" rel="noopener">Open on TikTok ↗</a></div></article>';
    }

    /* ---- chip counts ---- */
    var tfChips = document.querySelectorAll('[data-tf-filter]');
    if (tfChips.length && lists.transformations) {
      var tfLabels = { all: 'All Looks', bridal: 'Bridal', eyes: 'Eye Artistry', soft: 'Soft Glam' };
      var tfCount = { all: lists.transformations.length };
      lists.transformations.forEach(function (it) { tfCount[it.catKey] = (tfCount[it.catKey] || 0) + 1; });
      tfChips.forEach(function (b) {
        var k = b.getAttribute('data-tf-filter');
        b.textContent = (tfLabels[k] || k) + ' (' + (tfCount[k] || 0) + ')';
      });
    }
    var reelChips = document.querySelectorAll('[data-reel-filter]');
    if (reelChips.length && lists.tiktokReels) {
      var rLabels = { all: 'All Reels', hair: 'Hair & Styling', bridal: 'Bridal & Glam', salon: 'Salon Moments' };
      var rCount = { all: lists.tiktokReels.length };
      lists.tiktokReels.forEach(function (it) { rCount[it.cat] = (rCount[it.cat] || 0) + 1; });
      reelChips.forEach(function (b) {
        var k = b.getAttribute('data-reel-filter');
        b.textContent = (rLabels[k] || k) + ' (' + (rCount[k] || 0) + ')';
      });
    }

    /* ---- booking options ---- */
    document.querySelectorAll('[data-cms-select="bookingOptions"]').forEach(function (sel) {
      var opts = arr(booking.options);
      if (!opts.length) return;
      var current = sel.value;
      sel.innerHTML = '<option value="">Select a service</option>' + opts.map(function (o) {
        return '<option>' + esc(o) + '</option>';
      }).join('');
      if (current) {
        var found = Array.prototype.some.call(sel.options, function (o) { return o.value === current; });
        if (found) sel.value = current;
      }
    });

    /* ---- service category CTAs ---- */
    document.querySelectorAll('[data-cms-cta]').forEach(function (a) {
      var cat = a.getAttribute('data-cms-cta');
      var service = texts['svc.cat.' + cat + '.ctaService'];
      if (service) a.setAttribute('href', bookHref(service));
    });

    /* ---- contact / hours / socials ---- */
    document.querySelectorAll('[data-cms-contact]').forEach(function (el) {
      var kind = el.getAttribute('data-cms-contact');
      var tel = 'tel:+' + phoneIntl;
      if (kind === 'address') {
        el.innerHTML = esc(contact.address1 || '') + (contact.address2 ? '<br>' + esc(contact.address2) : '');
      } else if (kind === 'footerAddress') {
        el.innerHTML = '<b>' + esc(contact.address1 || '') + '</b><br>' + esc(contact.address2 || '') +
          '<br><a href="' + tel + '">' + esc(contact.phoneDisplay || '') + '</a>';
      } else if (kind === 'contactPhone') {
        el.innerHTML = '<a href="' + tel + '">' + esc(contact.phoneDisplay || '') + '</a><br><a href="' + waBase + '" target="_blank" rel="noopener">WhatsApp us</a>';
      } else if (kind === 'sidePhone') {
        el.innerHTML = '<a href="' + tel + '">' + esc(contact.phoneDisplay || '') + '</a>';
      } else if (kind === 'email') {
        var has = !!contact.email;
        el.hidden = !has;
        var link = el.querySelector('[data-cms-email-link]');
        if (has && link) {
          link.textContent = contact.email;
          link.setAttribute('href', 'mailto:' + contact.email);
        }
      }
    });

    document.querySelectorAll('[data-hours]').forEach(function (el) {
      var kind = el.getAttribute('data-hours');
      var groups = hourGroups(hours);
      if (kind === 'contact') {
        var order = [1, 2, 3, 4, 5, 6, 0];
        el.innerHTML = order.map(function (d) {
          var v = hours[String(d)] || 'Closed';
          return '<li data-day="' + d + '"><span>' + FULL[d] + '</span><span' + (v === 'Closed' ? ' class="closed"' : '') + '>' + esc(v) + '</span></li>';
        }).join('');
      } else if (kind === 'footer') {
        el.innerHTML = groups.map(function (g) {
          return '<b>' + groupLabel(g, 'footer') + ':</b> ' + esc(g.value);
        }).join('<br>');
      } else if (kind === 'side') {
        el.innerHTML = groups.map(function (g) {
          return groupLabel(g, 'full') + ': ' + esc(g.value);
        }).join('<br>');
      } else if (kind === 'note') {
        var short = groups.map(function (g) {
          return groupLabel(g, 'short') + ' ' + (g.value === 'Closed' ? 'closed' : esc(g.value));
        }).join(' · ');
        el.textContent = 'Salon hours: ' + short + '. ' + (booking.formNote || '');
      }
    });

    document.querySelectorAll('[data-cms-social]').forEach(function (a) {
      var net = a.getAttribute('data-cms-social');
      var url = social[net];
      if (!url) return;
      a.setAttribute('href', url);
      var span = a.querySelector('span');
      var handle = social[net + 'Handle'];
      if (span && handle) span.textContent = handle;
    });

    /* ---- map ---- */
    var mapQ = contact.mapQuery || '';
    document.querySelectorAll('[data-cms-map]').forEach(function (f) {
      f.setAttribute('src', 'https://www.google.com/maps?q=' + encodeURIComponent(mapQ) + '&output=embed');
    });
    document.querySelectorAll('[data-cms-map-link]').forEach(function (a) {
      a.setAttribute('href', 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(mapQ));
    });

    /* ---- global WhatsApp / phone links ---- */
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (a) {
      a.href = a.href.replace(/^https:\/\/wa\.me\/\d+/, waBase);
    });
    if (contact.phoneDisplay) {
      document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
        a.href = 'tel:+' + phoneIntl;
        if (/^[+\d][\d\s\-().]{6,}$/.test(a.textContent.trim())) a.textContent = contact.phoneDisplay;
      });
    }

    /* ---- structured data ---- */
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      try {
        var j = JSON.parse(s.textContent);
        if (j && j['@type'] === 'BeautySalon') {
          j.telephone = contact.phoneDisplay || j.telephone;
          if (j.address) {
            j.address.streetAddress = contact.address1 || j.address.streetAddress;
          }
          if (social.instagram && social.facebook && social.tiktok) {
            j.sameAs = [social.instagram, social.facebook, social.tiktok];
          }
          s.textContent = JSON.stringify(j);
        }
      } catch (e) { /* leave as-is */ }
    });

    /* ---- og image follows the story photo ---- */
    if (images['home.story'] && images['home.story'].src) {
      var og = document.querySelector('meta[property="og:image"]');
      if (og) og.setAttribute('content', images['home.story'].src);
    }

    /* ---- preview ribbon ---- */
    if (data.meta && data.meta.preview) {
      var bar = document.createElement('div');
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:99999;background:#2A070B;color:#F2D7DB;border:1px solid #D88C9A;border-radius:999px;padding:10px 18px;font:500 12px/1.2 Jost,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;display:flex;gap:14px;align-items:center;box-shadow:0 18px 40px -20px rgba(0,0,0,.7);max-width:92vw';
      bar.innerHTML = '<span>Preview — draft changes (not published)</span><a href="/preview/exit" style="color:#D88C9A;text-decoration:underline;white-space:nowrap">Exit preview</a>';
      document.body.appendChild(bar);
    }
  }
})();

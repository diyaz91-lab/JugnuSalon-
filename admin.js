/* =========================================================
   JUGNU SALON KOHAT — owner dashboard
   Talks to /api/admin/* on the site's own server.
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var SECTION = (location.pathname.replace(/\/+$/, '').split('/').pop() || 'dashboard');

  var PAGES = {
    dashboard: { title: 'Overview', kicker: 'Dashboard', doc: 'Dashboard' },
    content: { title: 'Page Content', kicker: 'Edit headings, text & media', doc: 'Page Content' },
    services: { title: 'Services & Prices', kicker: 'Menus, service cards & packages', doc: 'Services & Prices' },
    gallery: { title: 'Gallery & Reviews', kicker: 'Photos, reels & testimonials', doc: 'Gallery & Reviews' },
    settings: { title: 'Settings', kicker: 'Contact, socials, hours & account', doc: 'Settings' }
  };
  if (!PAGES[SECTION]) SECTION = 'dashboard';

  var state = {
    texts: {}, images: {}, videos: {}, lists: {}, settings: {},
    status: { hasChanges: false, draftUpdatedAt: 0, publishedAt: 0, version: 1 },
    user: { email: '' }
  };
  var dirty = new Set();
  var modalCtx = null;

  /* ---------------------------------------------------------
     helpers
  --------------------------------------------------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fmt(ts) {
    if (!ts) return '—';
    try { return new Date(ts).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }
    catch (e) { return '—'; }
  }
  function toast(msg, kind) {
    var box = $('#aToasts');
    var el = document.createElement('div');
    el.className = 'a-toast' + (kind === 'ok' ? ' ok' : kind === 'err' ? ' err' : '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .35s';
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 380);
    }, 4600);
  }

  async function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || 'GET', credentials: 'same-origin', cache: 'no-store', headers: {} };
    if (init.method !== 'GET') init.headers['x-jugnu'] = '1';
    if (opts.json !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.json);
    }
    var r = await fetch(path, init);
    if (r.status === 401) { location.href = '/admin'; throw new Error('Your session has ended. Please sign in again.'); }
    var data = null;
    try { data = await r.json(); } catch (e) { /* not json */ }
    if (!r.ok) throw new Error((data && data.error) || ('Request failed (' + r.status + ')'));
    return data;
  }

  var IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var VIDEO_TYPES = ['video/mp4', 'video/webm'];

  function pickFile(accept, cb) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.onchange = function () { if (inp.files && inp.files[0]) cb(inp.files[0]); };
    inp.click();
  }

  async function uploadFile(file, kind) {
    var allowed = kind === 'video' ? VIDEO_TYPES : IMAGE_TYPES;
    var max = kind === 'video' ? 80 * 1024 * 1024 : 15 * 1024 * 1024;
    if (allowed.indexOf(file.type) < 0) {
      throw new Error(kind === 'video' ? 'Please choose an MP4 or WEBM video.' : 'Please choose a JPG, PNG or WEBP image.');
    }
    if (file.size > max) throw new Error('That file is larger than ' + (kind === 'video' ? '80' : '15') + ' MB.');
    var r = await fetch('/api/upload', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'x-jugnu': '1', 'Content-Type': file.type }, body: file
    });
    var data = null;
    try { data = await r.json(); } catch (e) { /* ignore */ }
    if (!r.ok) throw new Error((data && data.error) || 'Upload failed. Please try again.');
    return data.url;
  }

  function imageSize(url) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res([im.naturalWidth, im.naturalHeight]); };
      im.onerror = function () { res([0, 0]); };
      im.src = url;
    });
  }

  /* ---------------------------------------------------------
     content model helpers
  --------------------------------------------------------- */
  function applyBootstrap(d) {
    var c = d.content || {};
    state.texts = c.texts || {};
    state.images = c.images || {};
    state.videos = c.videos || {};
    state.lists = c.lists || {};
    state.settings = c.settings || {};
    ['home.story', 'home.baBefore', 'home.baAfter'].forEach(function (k) {
      if (!state.images[k]) state.images[k] = { src: '', alt: '' };
    });
    if (!state.videos['home.bridal']) state.videos['home.bridal'] = { src: '', poster: '' };
    state.status = d.status || state.status;
    state.user = d.user || state.user;
    var who = $('#aWho');
    if (who) who.textContent = state.user.email || '—';
  }

  function entryValue(key) {
    var i = key.indexOf(':');
    var type = key.slice(0, i);
    var name = key.slice(i + 1);
    if (type === 'text') return state.texts[name];
    if (type === 'img') return state.images[name];
    if (type === 'video') return state.videos[name];
    if (type === 'list') return state.lists[name];
    if (type === 'settings') return state.settings[name];
    return undefined;
  }

  function markDirty(key) {
    dirty.add(key);
    updatePill();
  }

  function updatePill() {
    var p = $('#aPill');
    var save = $('#aSave');
    if (!p) return;
    p.classList.remove('is-clean', 'is-draft', 'is-unsaved');
    if (dirty.size) {
      p.classList.add('is-unsaved');
      p.textContent = 'Unsaved changes (' + dirty.size + ')';
    } else if (state.status && state.status.hasChanges) {
      p.classList.add('is-draft');
      p.textContent = 'Draft saved — not published';
    } else {
      p.classList.add('is-clean');
      p.textContent = 'Published — website up to date';
    }
    if (save) save.disabled = !dirty.size;
  }

  async function saveDraft(silent) {
    if (!dirty.size) return { saved: 0 };
    var entries = {};
    dirty.forEach(function (k) { entries[k] = entryValue(k); });
    var res = await api('/api/admin/content', { method: 'PUT', json: { entries: entries } });
    if (res.status) state.status = res.status;
    dirty.clear();
    updatePill();
    if (!silent) toast((res.saved || 0) + ' change' + ((res.saved || 0) === 1 ? '' : 's') + ' saved as draft. Press Publish to make them live.', 'ok');
    return res;
  }

  async function reloadData() {
    var d = await api('/api/admin/bootstrap');
    applyBootstrap(d);
    updatePill();
    return d;
  }

  /* ---------------------------------------------------------
     top bar wiring
  --------------------------------------------------------- */
  function wireTopBar() {
    var sec = PAGES[SECTION];
    document.title = sec.doc + ' | Jugnu Salon Kohat';
    $('#aKicker').textContent = sec.kicker;
    $('#aTitle').textContent = sec.title;
    $$('.a-nav a[data-sec]').forEach(function (a) {
      if (a.getAttribute('data-sec') === SECTION) a.setAttribute('aria-current', 'page');
    });

    $('#aSave').addEventListener('click', async function () {
      try { await saveDraft(false); } catch (e) { toast(e.message, 'err'); }
    });

    $('#aPublish').addEventListener('click', async function () {
      if (!confirm('Publish these changes now?\n\nYour saved draft will replace the live website content straight away.')) return;
      try {
        await saveDraft(true);
        var r = await api('/api/admin/publish', { method: 'POST' });
        if (r.status) state.status = r.status;
        updatePill();
        toast('Published — your website is now updated.', 'ok');
        if (SECTION === 'dashboard') render();
      } catch (e) { toast(e.message, 'err'); }
    });

    $('#aPreview').addEventListener('click', async function () {
      var w = window.open('about:blank', '_blank');
      try {
        await saveDraft(true);
        var r = await api('/api/admin/preview-token', { method: 'POST' });
        if (w) w.location.href = r.url; else window.open(r.url, '_blank');
        toast('Preview opened in a new tab. It shows your saved draft — visitors still see the published site.', 'ok');
      } catch (e) {
        if (w) w.close();
        toast(e.message, 'err');
      }
    });

    $('#aLogout').addEventListener('click', async function () {
      if (dirty.size && !confirm('You have unsaved changes. Log out anyway?')) return;
      try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
      location.href = '/admin';
    });

    var burger = $('#aBurger');
    var side = $('#aSide');
    var overlay = $('#aOverlay');
    function setSide(open) {
      side.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      overlay.classList.toggle('on', open);
    }
    burger.addEventListener('click', function () { setSide(!side.classList.contains('open')); });
    overlay.addEventListener('click', function () { setSide(false); closeModal(); });
    $$('.a-nav a').forEach(function (a) { a.addEventListener('click', function () { setSide(false); }); });

    window.addEventListener('beforeunload', function (e) {
      if (!dirty.size) return;
      e.preventDefault();
      e.returnValue = '';
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
  }

  /* ---------------------------------------------------------
     field builders
  --------------------------------------------------------- */
  var BOOK_FALLBACK = ['Hair Styling', 'Haircut', 'Bridal Makeup', 'Party Makeup', 'Facial', 'Other'];

  function bookingOptions() {
    var b = state.settings.booking || {};
    return Array.isArray(b.options) && b.options.length ? b.options : BOOK_FALLBACK;
  }
  function bookSelectOptions(current) {
    var opts = bookingOptions().slice();
    if (current && opts.indexOf(current) < 0) opts.unshift(current);
    return '<option value="">Select a booking option…</option>' + opts.map(function (o) {
      return '<option' + (o === current ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }

  function textField(k, label, type) {
    var v = state.texts[k] == null ? '' : state.texts[k];
    var lbl = '<span class="lbl">' + esc(label) + '</span>';
    if (type === 'book') return '<label class="a-field">' + lbl + '<select class="a-select" data-k="' + k + '">' + bookSelectOptions(v) + '</select></label>';
    if (type === 'in') return '<label class="a-field">' + lbl + '<input type="text" data-k="' + k + '" value="' + esc(v) + '"></label>';
    return '<label class="a-field wide">' + lbl + '<textarea rows="3" data-k="' + k + '">' + esc(v) + '</textarea></label>';
  }

  function groupHtml(title, sub, inner, open, countText) {
    return '<details class="a-group"' + (open ? ' open' : '') + '><summary><h2>' + esc(title) + '</h2>' +
      (countText ? '<span class="a-count">' + esc(countText) + '</span>' : '') +
      '</summary><div class="a-group-body">' +
      (sub ? '<p class="a-sub">' + sub + '</p>' : '') + inner + '</div></details>';
  }

  function imgSlot(key, label) {
    var it = state.images[key] || { src: '', alt: '' };
    return '<div class="a-field wide">' +
      '<span class="lbl">' + esc(label) + '</span>' +
      '<div class="a-up" data-img-slot="' + key + '">' +
        '<div class="a-up-prev">' + (it.src ? '<img src="' + esc(it.src) + '" alt="">' : '<span class="none">No image</span>') + '</div>' +
        '<div class="a-up-body">' +
          '<input type="text" class="a-input a-up-url" data-img-src="' + key + '" value="' + esc(it.src) + '" placeholder="Image URL — e.g. assets/uploads/…">' +
          '<input type="text" class="a-input" data-img-alt="' + key + '" value="' + esc(it.alt) + '" placeholder="Alt text (short description of the photo)">' +
          '<div class="row"><button type="button" class="a-btn mini" data-act="upload-img-slot" data-key="' + key + '">Replace image</button><span class="hint">JPG, PNG or WEBP · up to 15 MB</span></div>' +
        '</div>' +
      '</div></div>';
  }

  function videoSlot() {
    var it = state.videos['home.bridal'] || { src: '', poster: '' };
    return '<div class="a-field wide">' +
      '<span class="lbl">Bridal section video</span>' +
      '<div class="a-up" data-video-slot="home.bridal">' +
        '<div class="a-up-prev">' + (it.src ? '<video src="' + esc(it.src) + '" poster="' + esc(it.poster) + '" muted playsinline preload="metadata"></video>' : '<span class="none">No video</span>') + '</div>' +
        '<div class="a-up-body">' +
          '<input type="text" class="a-input a-up-url" data-video-src="home.bridal" value="' + esc(it.src) + '" placeholder="Video URL — e.g. assets/uploads/…mp4">' +
          '<div class="row"><button type="button" class="a-btn mini" data-act="upload-video" data-key="home.bridal">Replace video</button><span class="hint">MP4 or WEBM · up to 80 MB</span></div>' +
          '<input type="text" class="a-input a-up-url" data-video-poster="home.bridal" value="' + esc(it.poster) + '" placeholder="Poster image URL (optional)">' +
          '<div class="row"><button type="button" class="a-btn mini" data-act="upload-poster" data-key="home.bridal">Replace poster</button><span class="hint">The still image shown before the video plays</span></div>' +
        '</div>' +
      '</div></div>';
  }

  /* ---------------------------------------------------------
     list schemas
  --------------------------------------------------------- */
  var MENU_CAT = { bridal: 'Bridal', party: 'Party', mehndi: 'Mehndi', hair: 'Hair', skin: 'Skin', nails: 'Nails', body: 'Body' };
  var SVC_CAT = { hair: 'Hair Styling & Care', bridal: 'Bridal Makeup', occasion: 'Occasion Services', skin: 'Facial & Skin Care' };
  var TF_CAT = { bridal: 'Bridal', eyes: 'Eye Artistry', soft: 'Soft Glam' };
  var REEL_CAT = { hair: 'Hair & Styling', bridal: 'Bridal & Glam', salon: 'Salon Moments' };

  function selOpts(obj) {
    return Object.keys(obj).map(function (k) { return [k, obj[k]]; });
  }

  var LISTS = {
    menu: {
      title: 'Salon menu items', itemLabel: 'menu item', addLabel: 'Add menu item', thumb: false,
      sub: 'Shown in the homepage “Services & Rituals” menu. The booking option links each item to the appointment form.',
      fields: [
        { k: 'cat', l: 'Category', t: 'select', opts: selOpts(MENU_CAT) },
        { k: 'name', l: 'Service name', required: true },
        { k: 'desc', l: 'Description', t: 'area' },
        { k: 'price', l: 'Price', ph: 'e.g. From Rs. 3,000' },
        { k: 'note', l: 'Small price note', ph: 'e.g. senior artist' },
        { k: 'book', l: 'Booking option', t: 'book' }
      ],
      make: function () { return { id: uid(), cat: 'hair', name: '', desc: '', price: '', note: '', book: 'Hair Styling' }; },
      rowTitle: function (it) { return it.name; },
      rowSub: function (it) { return (MENU_CAT[it.cat] || it.cat) + ' · ' + (it.price || ''); },
      badge: function (it) { return MENU_CAT[it.cat] || it.cat; }
    },
    svcCards: {
      title: 'Service cards (Services page)', itemLabel: 'service card', addLabel: 'Add service card', thumb: false,
      sub: 'These cards sit under each category on the Services page. Prices and descriptions update the public page when published.',
      fields: [
        { k: 'cat', l: 'Category', t: 'select', opts: selOpts(SVC_CAT) },
        { k: 'name', l: 'Service name', required: true },
        { k: 'tag', l: 'Small tag', ph: 'e.g. Tailored Cut' },
        { k: 'desc', l: 'Description', t: 'area' },
        { k: 'price', l: 'Price', ph: 'e.g. From Rs. 3,000' },
        { k: 'book', l: 'Booking option', t: 'book' },
        { k: 'wa', l: 'WhatsApp message for “Ask”', t: 'area' },
        { k: 'wide', l: 'Make this card full width', t: 'check' }
      ],
      make: function () { return { id: uid(), cat: 'hair', name: '', tag: '', desc: '', price: '', book: 'Hair Styling', wa: 'Hi Jugnu Salon, I would like to inquire about ', wide: false }; },
      rowTitle: function (it) { return it.name; },
      rowSub: function (it) { return (it.tag || '') + ' · ' + (it.price || ''); },
      badge: function (it) { return SVC_CAT[it.cat] || it.cat; }
    },
    pkgs: {
      title: 'Service packages', itemLabel: 'package', addLabel: 'Add package', thumb: false,
      sub: 'The four package cards on the Services page (Hair, Bridal, Occasion, Skin).',
      fields: [
        { k: 'no', l: 'Number label', ph: 'e.g. 01 / Hair' },
        { k: 'title', l: 'Package title', required: true },
        { k: 'desc', l: 'Description', t: 'area' },
        { k: 'price', l: 'Price line', ph: 'e.g. Price on request' },
        { k: 'cta', l: 'Button text', ph: 'e.g. Request Quote' },
        { k: 'wa', l: 'WhatsApp message', t: 'area' },
        { k: 'featured', l: 'Highlight this package', t: 'check' },
        { k: 'flag', l: 'Highlight label', ph: 'e.g. Bridal Special' }
      ],
      make: function () { return { id: uid(), no: '', title: '', desc: '', price: 'Price on request', cta: 'Request Quote', wa: 'Hi Jugnu Salon, I would like pricing for ', featured: false, flag: '' }; },
      rowTitle: function (it) { return it.title; },
      rowSub: function (it) { return (it.no || '') + ' · ' + (it.price || ''); },
      badge: function (it) { return it.featured ? 'Featured' : 'Package'; }
    },
    bridalPkgs: {
      title: 'Bridal packages', itemLabel: 'bridal package', addLabel: 'Add bridal package', thumb: false,
      sub: 'The package list in the homepage Bridal section.',
      fields: [
        { k: 'tag', l: 'Artist tag', ph: 'e.g. Signature artist' },
        { k: 'title', l: 'Package title', required: true },
        { k: 'items', l: 'What is included (one per line)', t: 'area' },
        { k: 'price', l: 'Price', ph: 'e.g. Rs. 80,000' },
        { k: 'wa', l: 'WhatsApp message', t: 'area' }
      ],
      make: function () { return { id: uid(), tag: '', title: '', items: '', price: '', wa: 'Assalam-o-Alaikum Jugnu Salon Kohat, I would like to enquire about the bridal package.' }; },
      rowTitle: function (it) { return it.title; },
      rowSub: function (it) { return (it.tag || '') + ' · ' + (it.price || ''); },
      badge: function () { return 'Bridal'; }
    },
    reviews: {
      title: 'Customer reviews', itemLabel: 'review', addLabel: 'Add review', thumb: false,
      sub: 'Shown on the Services page. Please only add feedback you can verify — never invent reviews.',
      fields: [
        { k: 'name', l: 'Client name', required: true },
        { k: 'meta', l: 'Small note', ph: 'e.g. Verified client / 3 months ago' },
        { k: 'stars', l: 'Rating (1–5)', t: 'num' },
        { k: 'source', l: 'Source', ph: 'e.g. Google' },
        { k: 'text', l: 'Review text', t: 'area' }
      ],
      make: function () { return { id: uid(), name: '', meta: 'Verified client', stars: 5, source: 'Google', text: '' }; },
      beforeSave: function (v) { v.stars = Math.max(1, Math.min(5, Number(v.stars) || 5)); return {}; },
      rowTitle: function (it) { return it.name; },
      rowSub: function (it) { return (it.stars || 5) + '★ · ' + (it.source || 'Google'); },
      badge: function () { return 'Review'; }
    },
    lookbook: {
      title: 'Homepage lookbook', itemLabel: 'lookbook photo', addLabel: 'Add photo', thumb: true,
      sub: 'The close-up gallery on the homepage. Tap-to-enlarge works automatically.',
      fields: [
        { k: 'src', l: 'Photo', t: 'image', required: true },
        { k: 'caption', l: 'Caption', required: true },
        { k: 'cat', l: 'Label under photo', ph: 'e.g. Bridal' },
        { k: 'alt', l: 'Alt text', t: 'area' },
        { k: 'w', l: 'Width (px)', t: 'num' },
        { k: 'h', l: 'Height (px)', t: 'num' }
      ],
      make: function () { return { id: uid(), src: '', caption: '', cat: 'Bridal', alt: '', w: 736, h: 920 }; },
      rowTitle: function (it) { return it.caption; },
      rowSub: function (it) { return it.cat + ' · ' + it.src; },
      badge: function (it) { return it.cat || 'Photo'; }
    },
    transformations: {
      title: 'Transformation gallery', itemLabel: 'transformation photo', addLabel: 'Add photo', thumb: true,
      sub: 'The Transformations page gallery. The category controls which filter chip the photo appears under.',
      fields: [
        { k: 'src', l: 'Photo', t: 'image', required: true },
        { k: 'catKey', l: 'Filter category', t: 'select', opts: selOpts(TF_CAT) },
        { k: 'caption', l: 'Caption', required: true },
        { k: 'alt', l: 'Alt text', t: 'area' },
        { k: 'w', l: 'Width (px)', t: 'num' },
        { k: 'h', l: 'Height (px)', t: 'num' }
      ],
      make: function () { return { id: uid(), src: '', catKey: 'bridal', cat: 'Bridal', caption: '', alt: '', w: 736, h: 920 }; },
      beforeSave: function (v) { v.cat = TF_CAT[v.catKey] || 'Bridal'; return {}; },
      rowTitle: function (it) { return it.caption; },
      rowSub: function (it) { return (TF_CAT[it.catKey] || it.cat) + ' · ' + it.src; },
      badge: function (it) { return TF_CAT[it.catKey] || it.cat; }
    },
    tiktokReels: {
      title: 'TikTok reels page', itemLabel: 'TikTok reel', addLabel: 'Add reel', thumb: false,
      sub: 'The embedded reels on the TikTok page. Use the video ID from the reel’s URL (tiktok.com/@handle/video/ID).',
      fields: [
        { k: 'cat', l: 'Filter category', t: 'select', opts: selOpts(REEL_CAT) },
        { k: 'tag', l: 'Small tag', ph: 'e.g. Bridal Glam' },
        { k: 'caption', l: 'Caption', required: true },
        { k: 'vid', l: 'TikTok video ID', required: true, ph: 'e.g. 7620891175267929362' }
      ],
      make: function () { return { id: uid(), cat: 'bridal', tag: 'Bridal Glam', caption: '', vid: '' }; },
      rowTitle: function (it) { return it.caption; },
      rowSub: function (it) { return (REEL_CAT[it.cat] || it.cat) + ' · ID ' + it.vid; },
      badge: function (it) { return REEL_CAT[it.cat] || it.cat; }
    },
    socialPreviews: {
      title: 'Homepage TikTok cards', itemLabel: 'social card', addLabel: 'Add card', thumb: true,
      sub: 'The three image cards in the homepage social section — each opens your TikTok profile.',
      fields: [
        { k: 'src', l: 'Photo', t: 'image', required: true },
        { k: 'capTitle', l: 'Card title', required: true },
        { k: 'capSub', l: 'Card subtitle', ph: 'e.g. @jugnusalonkohat' },
        { k: 'alt', l: 'Alt text', t: 'area' },
        { k: 'w', l: 'Width (px)', t: 'num' },
        { k: 'h', l: 'Height (px)', t: 'num' }
      ],
      make: function () { return { id: uid(), src: '', capTitle: '', capSub: '@jugnusalonkohat', alt: '', w: 736, h: 1104 }; },
      rowTitle: function (it) { return it.capTitle; },
      rowSub: function (it) { return (it.capSub || '') + ' · ' + it.src; },
      badge: function () { return 'Social'; }
    },
    pricelist: {
      title: 'Price list images', itemLabel: 'price list image', addLabel: 'Add price list', thumb: true,
      sub: 'Scanned pages of the published salon price list, shown in the homepage Pricing section.',
      fields: [
        { k: 'src', l: 'Photo', t: 'image', required: true },
        { k: 'alt', l: 'Alt text', t: 'area', required: true }
      ],
      make: function () { return { id: uid(), src: '', alt: '' }; },
      rowTitle: function (it) { return it.alt; },
      rowSub: function (it) { return it.src; },
      badge: function () { return 'Price list'; }
    }
  };

  function listRows(name) {
    var sc = LISTS[name];
    var items = state.lists[name] || [];
    if (!items.length) return '<div class="a-empty">Nothing here yet. Use “' + esc(sc.addLabel) + '” to add the first one.</div>';
    return items.map(function (it) {
      var thumb = sc.thumb ? '<div class="a-thumb' + (it.src ? '' : ' blank') + '">' +
        (it.src ? '<img src="' + esc(it.src) + '" alt="">' : 'No image') + '</div>' : '';
      return '<div class="a-row">' + thumb +
        '<div class="a-row-main"><b>' + esc(sc.rowTitle(it)) + '</b><span>' + esc(sc.rowSub(it)) + '</span></div>' +
        '<span class="a-cat">' + esc(sc.badge(it)) + '</span>' +
        '<div class="a-row-acts">' +
        '<button class="a-btn icon" type="button" data-act="up" data-list="' + name + '" data-id="' + esc(it.id) + '" title="Move up" aria-label="Move up">↑</button>' +
        '<button class="a-btn icon" type="button" data-act="down" data-list="' + name + '" data-id="' + esc(it.id) + '" title="Move down" aria-label="Move down">↓</button>' +
        '<button class="a-btn icon" type="button" data-act="edit" data-list="' + name + '" data-id="' + esc(it.id) + '" title="Edit" aria-label="Edit">✎</button>' +
        '<button class="a-btn icon danger" type="button" data-act="del" data-list="' + name + '" data-id="' + esc(it.id) + '" title="Delete" aria-label="Delete">✕</button>' +
        '</div></div>';
    }).join('');
  }

  function refreshList(name) {
    var rows = $('#rows-' + name);
    if (rows) rows.innerHTML = listRows(name);
    var c = $('#count-' + name);
    if (c) c.textContent = (state.lists[name] || []).length;
  }

  function listCard(name, open) {
    var sc = LISTS[name];
    return '<details class="a-group"' + (open ? ' open' : '') + '><summary><h2>' + esc(sc.title) + '</h2>' +
      '<span class="a-count" id="count-' + name + '">' + (state.lists[name] || []).length + '</span></summary>' +
      '<div class="a-group-body"><div class="a-listhead"><p class="a-sub">' + esc(sc.sub) + '</p>' +
      '<button class="a-btn mini primary" type="button" data-act="add" data-list="' + name + '">+ ' + esc(sc.addLabel) + '</button></div>' +
      '<div class="a-rows" id="rows-' + name + '">' + listRows(name) + '</div></div></details>';
  }

  /* ---------------------------------------------------------
     modal (add / edit list items)
  --------------------------------------------------------- */
  function modalField(f, item) {
    var v = item[f.k] == null ? '' : item[f.k];
    var lbl = '<span class="lbl">' + esc(f.l) + (f.required ? ' *' : '') + '</span>';
    if (f.t === 'select') {
      return '<label class="a-field">' + lbl + '<select class="a-select" name="f_' + f.k + '">' + f.opts.map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
      }).join('') + '</select></label>';
    }
    if (f.t === 'book') {
      return '<label class="a-field wide">' + lbl + '<select class="a-select" name="f_' + f.k + '">' + bookSelectOptions(v) + '</select></label>';
    }
    if (f.t === 'area') {
      return '<label class="a-field wide">' + lbl + '<textarea rows="3" name="f_' + f.k + '">' + esc(v) + '</textarea></label>';
    }
    if (f.t === 'check') {
      return '<label class="a-check a-field wide"><input type="checkbox" name="f_' + f.k + '"' + (v ? ' checked' : '') + '> ' + esc(f.l) + '</label>';
    }
    if (f.t === 'num') {
      return '<label class="a-field">' + lbl + '<input type="number" name="f_' + f.k + '" value="' + esc(v) + '"></label>';
    }
    if (f.t === 'image') {
      return '<div class="a-field wide"><span class="lbl">' + esc(f.l) + (f.required ? ' *' : '') + '</span>' +
        '<div class="a-up"><div class="a-up-prev">' + (v ? '<img src="' + esc(v) + '" alt="">' : '<span class="none">No image</span>') + '</div>' +
        '<div class="a-up-body"><input type="text" class="a-input a-up-url" name="f_' + f.k + '" value="' + esc(v) + '" placeholder="Image URL — upload below or paste a path">' +
        '<div class="row"><button type="button" class="a-btn mini" data-act="upload-modal-img">Upload photo</button><span class="hint">JPG, PNG or WEBP · up to 15 MB</span></div>' +
        '<div class="row"><img class="m-prev" src="' + esc(v) + '" alt="" style="width:100%;max-height:150px;object-fit:cover;border-radius:8px;border:1px solid var(--line-soft)' + (v ? '' : ';display:none') + '"></div>' +
        '</div></div></div>';
    }
    return '<label class="a-field">' + lbl + '<input type="text" name="f_' + f.k + '" value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '></label>';
  }

  function openModal(name, item, isNew) {
    modalCtx = { name: name, item: JSON.parse(JSON.stringify(item)), isNew: !!isNew };
    var sc = LISTS[name];
    var body = '<div class="a-modal-head"><h2 id="aModalTitle">' + (isNew ? 'Add ' : 'Edit ') + esc(sc.itemLabel) + '</h2>' +
      '<button class="a-btn icon" type="button" data-act="close-modal" aria-label="Close">✕</button></div>' +
      (isNew ? '' : '<p class="a-modal-note">Changes are kept as a draft until you press Save Changes, then Publish.</p>') +
      '<form class="a-form a-2col" id="mForm" novalidate>' +
      sc.fields.map(function (f) { return modalField(f, modalCtx.item); }).join('') +
      '<div class="a-msg" id="mErr"></div>' +
      '<div class="a-modal-foot a-field wide" style="display:flex;justify-content:flex-end;gap:9px;grid-column:1/-1">' +
      '<button type="button" class="a-btn" data-act="close-modal">Cancel</button>' +
      '<button type="submit" class="a-btn primary">' + (isNew ? 'Add' : 'Save') + ' ' + esc(sc.itemLabel) + '</button></div>' +
      '</form>';
    $('#aModalCard').innerHTML = body;
    $('#aModal').classList.add('on');
    $('#aOverlay').classList.add('on');
    $('#mForm').addEventListener('submit', commitModal);
    var first = $('#mForm input, #mForm textarea, #mForm select');
    if (first) setTimeout(function () { first.focus(); }, 60);
  }

  function closeModal() {
    if (!modalCtx) return;
    modalCtx = null;
    $('#aModal').classList.remove('on');
    $('#aOverlay').classList.remove('on');
  }

  function commitModal(e) {
    if (e) e.preventDefault();
    if (!modalCtx) return;
    var sc = LISTS[modalCtx.name];
    var form = $('#mForm');
    var err = $('#mErr');
    var values = {};
    for (var i = 0; i < sc.fields.length; i++) {
      var f = sc.fields[i];
      var inp = form.elements['f_' + f.k];
      if (!inp) continue;
      var v = f.t === 'check' ? inp.checked : (f.t === 'num' ? Number(inp.value) : String(inp.value || '').trim());
      if (f.required && (v === '' || v == null || (f.t === 'num' && !isFinite(v)))) {
        err.className = 'a-msg err';
        err.textContent = 'Please fill in “' + f.l + '”.';
        inp.focus();
        return;
      }
      values[f.k] = v;
    }
    if (sc.beforeSave) {
      var patch = sc.beforeSave(values) || {};
      Object.keys(patch).forEach(function (k) { values[k] = patch[k]; });
    }
    var name = modalCtx.name;
    var wasNew = modalCtx.isNew;
    var list = state.lists[name] || (state.lists[name] = []);
    if (wasNew) {
      values.id = uid();
      list.push(values);
    } else {
      var id = modalCtx.item.id;
      var idx = -1;
      for (var j = 0; j < list.length; j++) if (list[j].id === id) { idx = j; break; }
      if (idx >= 0) {
        values.id = id;
        Object.keys(values).forEach(function (k) { list[idx][k] = values[k]; });
      } else {
        values.id = uid();
        list.push(values);
      }
    }
    markDirty('list:' + name);
    closeModal();
    refreshList(name);
    toast((wasNew ? 'Added ' : 'Updated ') + sc.itemLabel + ' in the draft — press Save Changes to keep it.', 'ok');
  }

  /* ---------------------------------------------------------
     section renders
  --------------------------------------------------------- */
  function renderDashboard() {
    var L = state.lists;
    var looks = (L.lookbook || []).length + (L.transformations || []).length;
    var st = state.status || {};
    var statusLine = dirty.size ? 'You have unsaved edits.' : st.hasChanges ? 'Saved draft changes have not been published yet.' : 'The website matches the published content.';
    return '' +
      '<div class="a-stats">' +
        '<div class="a-stat"><span class="n">' + (L.menu || []).length + '</span><span class="k">Menu services</span></div>' +
        '<div class="a-stat"><span class="n">' + looks + '</span><span class="k">Gallery photos</span></div>' +
        '<div class="a-stat"><span class="n">' + (L.reviews || []).length + '</span><span class="k">Reviews</span></div>' +
        '<div class="a-stat accent"><span class="n">' + (L.tiktokReels || []).length + '</span><span class="k">TikTok reels</span></div>' +
      '</div>' +
      '<div class="a-cols">' +
        '<div class="a-card"><h2>Publishing</h2><p class="a-sub">' + esc(statusLine) + '</p>' +
          '<dl class="a-kv"><dt>Last published</dt><dd>' + esc(fmt(st.publishedAt)) + '</dd>' +
          '<dt>Draft last saved</dt><dd>' + esc(fmt(st.draftUpdatedAt)) + '</dd>' +
          '<dt>Content version</dt><dd>' + esc(st.version || 1) + '</dd></dl>' +
          '<div class="a-actions-row">' +
            '<button class="a-btn outline" type="button" data-act="dash-preview">Preview draft</button>' +
            '<button class="a-btn primary" type="button" data-act="dash-publish">Publish changes</button>' +
            '<button class="a-btn danger" type="button" data-act="dash-discard">Discard draft</button>' +
          '</div></div>' +
        '<div class="a-card"><h2>Quick links</h2><p class="a-sub">Everything on the website is edited from these five sections.</p>' +
          '<dl class="a-kv">' +
          '<dt>Page Content</dt><dd><a href="/admin/content">Headings, paragraphs, photos &amp; video</a></dd>' +
          '<dt>Services</dt><dd><a href="/admin/services">Menu, service cards, prices &amp; packages</a></dd>' +
          '<dt>Gallery</dt><dd><a href="/admin/gallery">Photos, TikTok reels &amp; reviews</a></dd>' +
          '<dt>Settings</dt><dd><a href="/admin/settings">Phone, WhatsApp, socials, hours &amp; account</a></dd>' +
          '</dl><div class="a-actions-row"><a class="a-btn" href="/" target="_blank" rel="noopener">Open live website</a></div></div>' +
      '</div>' +
      '<div class="a-cols" style="margin-top:16px">' +
        '<div class="a-card"><h2>How it works</h2><p class="a-sub">You can never break the live site by accident.</p>' +
          '<ol style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.9;color:var(--ink)">' +
          '<li>Edit anything and press <b>Save Changes</b> — it stays a hidden draft.</li>' +
          '<li>Press <b>Preview</b> to check the draft in a new tab.</li>' +
          '<li>Press <b>Publish</b> when you are happy — visitors see it instantly.</li></ol>' +
          '<p class="a-sub" style="margin:14px 0 0">Everything is stored on this server: content in <code>data/jugnu.db</code>, uploads in <code>assets/uploads/</code>. Closing the browser or restarting the website keeps all changes.</p></div>' +
        '<div class="a-card"><h2>Content at a glance</h2><p class="a-sub">What is currently in the draft you are editing.</p>' +
          '<dl class="a-kv">' +
          '<dt>Service cards</dt><dd>' + (L.svcCards || []).length + '</dd>' +
          '<dt>Packages</dt><dd>' + (L.pkgs || []).length + ' service · ' + (L.bridalPkgs || []).length + ' bridal</dd>' +
          '<dt>Price list pages</dt><dd>' + (L.pricelist || []).length + '</dd>' +
          '<dt>Homepage social cards</dt><dd>' + (L.socialPreviews || []).length + '</dd>' +
          '<dt>Signed in as</dt><dd>' + esc(state.user.email || '') + '</dd>' +
          '</dl></div>' +
      '</div>';
  }

  function renderContent() {
    var out = '<p class="a-sub" style="margin:0 0 16px">Wrap words in <code>*asterisks*</code> to make them italic — that is how the site’s styled headings keep their look. Changes stay hidden until you publish.</p>';

    out += '<h2 style="font-size:20px;font-style:italic;margin:26px 0 12px;color:var(--rich)">Homepage</h2>';

    out += groupHtml('Hero — first screen', 'The pinned opening sequence and its four text panels.', '<div class="a-form a-2col">' +
      textField('home.hero.eyebrow', 'Small line above the title', 'in') +
      textField('home.hero.eyebrowB', 'Accent text', 'in') +
      textField('home.hero.b1.title', 'Panel 1 heading') +
      textField('home.hero.b1.lead', 'Panel 1 subtitle', 'in') +
      textField('home.hero.b2.title', 'Panel 2 heading') +
      textField('home.hero.b2.lead', 'Panel 2 subtitle', 'in') +
      textField('home.hero.b3.title', 'Panel 3 heading') +
      textField('home.hero.b4.title', 'Final panel heading') +
      textField('home.hero.b4.lead', 'Final panel subtitle', 'in') +
      textField('home.hero.cta1', 'Main button text', 'in') +
      textField('home.hero.cta2', 'Second button text', 'in') +
      '</div>', true);

    out += groupHtml('Our Story', '', '<div class="a-form a-2col">' +
      textField('home.story.label', 'Section label', 'in') +
      textField('home.story.title', 'Section heading (italic markup)') +
      textField('home.story.p1', 'Paragraph 1') +
      textField('home.story.p2', 'Paragraph 2') +
      textField('home.story.p3', 'Paragraph 3') +
      textField('home.story.frameTag', 'Photo caption', 'in') +
      '</div>');

    out += groupHtml('Services intro & four cards', '', '<div class="a-form a-2col">' +
      textField('home.services.label', 'Section label', 'in') +
      textField('home.services.title', 'Section heading') +
      textField('home.services.lead', 'Section intro') +
      textField('home.card1.title', 'Card 1 title', 'in') +
      textField('home.card1.desc', 'Card 1 text') +
      textField('home.card2.title', 'Card 2 title', 'in') +
      textField('home.card2.desc', 'Card 2 text') +
      textField('home.card3.title', 'Card 3 title', 'in') +
      textField('home.card3.desc', 'Card 3 text') +
      textField('home.card4.title', 'Card 4 title', 'in') +
      textField('home.card4.desc', 'Card 4 text') +
      '</div>');

    out += groupHtml('The Menu — intro', 'Menu items themselves are managed in Services & Prices.', '<div class="a-form a-2col">' +
      textField('home.menu.label', 'Section label', 'in') +
      textField('home.menu.title', 'Section heading') +
      textField('home.menu.lead', 'Section intro') +
      '</div>');

    out += groupHtml('Bridal section', '', '<div class="a-form a-2col">' +
      textField('home.bridal.label', 'Section label', 'in') +
      textField('home.bridal.title', 'Section heading') +
      textField('home.bridal.p1', 'Paragraph 1') +
      textField('home.bridal.p2', 'Paragraph 2') +
      textField('home.bridal.frameTag', 'Video caption', 'in') +
      textField('home.bridal.note', 'Note under packages') +
      '</div>');

    out += groupHtml('Lookbook & Before/After headings', '', '<div class="a-form a-2col">' +
      textField('home.gallery.label', 'Lookbook label', 'in') +
      textField('home.gallery.title', 'Lookbook heading', 'in') +
      textField('home.gallery.lead', 'Lookbook intro') +
      textField('home.gallery.hint', 'Tap hint', 'in') +
      textField('home.ba.label', 'Before/After label', 'in') +
      textField('home.ba.title', 'Before/After heading', 'in') +
      textField('home.ba.lead', 'Before/After intro') +
      '</div>');

    out += groupHtml('Pricing section', '', '<div class="a-form a-2col">' +
      textField('home.pricing.label', 'Section label', 'in') +
      textField('home.pricing.title', 'Section heading', 'in') +
      textField('home.pricing.lead', 'Section intro') +
      textField('home.pricing.note', 'Note under price lists') +
      '</div>');

    out += groupHtml('TikTok / social section', '', '<div class="a-form a-2col">' +
      textField('home.social.label', 'Section label', 'in') +
      textField('home.social.title', 'Section heading', 'in') +
      textField('home.social.lead', 'Section intro') +
      textField('home.social.note', 'Small note', 'in') +
      '</div>');

    out += groupHtml('Reviews section text', 'The reviews themselves are managed in Gallery & Reviews.', '<div class="a-form a-2col">' +
      textField('home.reviews.label', 'Section label', 'in') +
      textField('home.reviews.title', 'Section heading', 'in') +
      textField('home.reviews.lead', 'Section intro') +
      textField('home.reviews.card1.title', 'Card 1 title', 'in') +
      textField('home.reviews.card1.desc', 'Card 1 text') +
      textField('home.reviews.card2.title', 'Card 2 title', 'in') +
      textField('home.reviews.card2.desc', 'Card 2 text') +
      textField('home.reviews.card3.title', 'Card 3 title', 'in') +
      textField('home.reviews.card3.desc', 'Card 3 text') +
      '</div>');

    out += groupHtml('Booking form & contact section', '', '<div class="a-form a-2col">' +
      textField('home.book.label', 'Booking label', 'in') +
      textField('home.book.title', 'Booking heading', 'in') +
      textField('home.book.lead', 'Booking intro') +
      textField('home.book.sideTitle', 'Side panel title', 'in') +
      textField('home.contact.label', 'Contact label', 'in') +
      textField('home.contact.title', 'Contact heading', 'in') +
      textField('home.contact.lead', 'Contact intro') +
      '</div>');

    out += groupHtml('Photos & bridal video', 'These replace the real images used across the homepage. Uploaded files are stored in assets/uploads.', '<div class="a-form a-2col">' +
      imgSlot('home.story', 'Our Story photo') +
      imgSlot('home.baBefore', 'Before / After — “Before” photo') +
      imgSlot('home.baAfter', 'Before / After — “After” photo') +
      videoSlot() +
      '</div>');

    out += '<h2 style="font-size:20px;font-style:italic;margin:26px 0 12px;color:var(--rich)">Interior pages</h2>';

    out += groupHtml('Services page — intro & closing text', 'Category headings and service cards are in Services & Prices.', '<div class="a-form a-2col">' +
      textField('svc.hero.label', 'Hero label', 'in') +
      textField('svc.hero.title', 'Hero heading') +
      textField('svc.hero.lead', 'Hero intro') +
      textField('svc.note', 'Note under categories') +
      textField('svc.packages.label', 'Packages label', 'in') +
      textField('svc.packages.title', 'Packages heading') +
      textField('svc.packages.lead', 'Packages intro') +
      textField('svc.packages.note', 'Packages note') +
      textField('svc.reviews.label', 'Reviews label', 'in') +
      textField('svc.reviews.title', 'Reviews heading') +
      textField('svc.reviews.lead', 'Reviews intro') +
      textField('svc.reviews.source', 'Reviews source line', 'in') +
      textField('svc.cta.label', 'Closing label', 'in') +
      textField('svc.cta.title', 'Closing heading') +
      textField('svc.cta.lead', 'Closing intro') +
      '</div>');

    out += groupHtml('Transformations page text', '', '<div class="a-form a-2col">' +
      textField('tf.hero.badge', 'Hero badge', 'in') +
      textField('tf.hero.title', 'Hero heading') +
      textField('tf.hero.lead', 'Hero intro') +
      textField('tf.note', 'Note under gallery') +
      textField('tf.cta.label', 'Closing label', 'in') +
      textField('tf.cta.title', 'Closing heading') +
      textField('tf.cta.lead', 'Closing intro') +
      '</div>');

    out += groupHtml('TikTok page text', '', '<div class="a-form a-2col">' +
      textField('tt.hero.badge', 'Hero badge', 'in') +
      textField('tt.hero.title', 'Hero heading') +
      textField('tt.hero.lead', 'Hero intro') +
      textField('tt.note', 'Note under reels') +
      textField('tt.closeup.label', 'Close-ups label', 'in') +
      textField('tt.closeup.title', 'Close-ups heading') +
      textField('tt.closeup.lead', 'Close-ups intro') +
      textField('tt.cta.label', 'Closing label', 'in') +
      textField('tt.cta.title', 'Closing heading') +
      textField('tt.cta.lead', 'Closing intro') +
      '</div>');

    out += groupHtml('Footer (all pages)', '', '<div class="a-form a-2col">' +
      textField('footer.brand', 'Footer description') +
      textField('footer.copyright', 'Copyright line', 'in') +
      textField('footer.tagline', 'Tagline', 'in') +
      '</div>');

    return out;
  }

  function renderServices() {
    var out = '<p class="a-sub" style="margin:0 0 16px">Prices, services and packages for the public Services page and the homepage menu. Remember to press <b>Save Changes</b>, then <b>Publish</b>.</p>';
    var cats = [['hair', 'Hair Styling & Care'], ['bridal', 'Bridal Makeup'], ['occasion', 'Occasion Services'], ['skin', 'Facial & Skin Care']];
    cats.forEach(function (c) {
      var cat = c[0];
      out += groupHtml(c[1], 'Heading and intro shown above this category’s service cards.', '<div class="a-form a-2col">' +
        textField('svc.cat.' + cat + '.title', 'Heading (italic markup)', 'in') +
        textField('svc.cat.' + cat + '.desc', 'Intro text') +
        textField('svc.cat.' + cat + '.cta', 'Book button text', 'in') +
        textField('svc.cat.' + cat + '.ctaService', 'Pre-selected booking service', 'book') +
        '</div>');
    });
    out += listCard('svcCards', true);
    out += listCard('menu');
    out += listCard('pkgs');
    out += listCard('bridalPkgs');
    return out;
  }

  function renderGallery() {
    var out = '<p class="a-sub" style="margin:0 0 16px">Every photo uploaded here is stored on your own server in <code>assets/uploads/</code>. Keep photos as close-up faces and finished looks, as on the live site today.</p>';
    out += listCard('lookbook', true);
    out += listCard('transformations');
    out += listCard('reviews');
    out += listCard('tiktokReels');
    out += listCard('socialPreviews');
    out += listCard('pricelist');
    return out;
  }

  var DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];

  function renderSettings() {
    var c = state.settings.contact || {};
    var s = state.settings.social || {};
    var h = state.settings.hours || {};
    var b = state.settings.booking || {};
    var out = '<p class="a-sub" style="margin:0 0 16px">Contact details, social links and opening hours feed the Contact section, footer, booking form and every call / WhatsApp button on the site.</p>';

    out += groupHtml('Contact details', 'These update the Contact section, footer, booking side panel and all phone & WhatsApp links.', '<div class="a-form a-2col">' +
      setField('contact', 'address1', 'Address line 1', c.address1, true) +
      setField('contact', 'address2', 'Address line 2', c.address2, true) +
      setField('contact', 'phoneDisplay', 'Phone number (shown)', c.phoneDisplay, true) +
      setField('contact', 'phoneIntl', 'WhatsApp number (digits only)', c.phoneIntl, true) +
      setField('contact', 'email', 'Email (optional)', c.email, true) +
      setField('contact', 'mapQuery', 'Google Maps search text', c.mapQuery, true) +
      '</div>', true) +
      '<p class="a-hint" style="font-size:12px;color:var(--muted);margin:-6px 0 16px">Example WhatsApp format: <code>923331902062</code> (country code, no + or spaces).</p>';

    out += groupHtml('Social links', 'Used by the social buttons, footer and the TikTok page.', '<div class="a-form a-2col">' +
      setField('social', 'instagram', 'Instagram URL', s.instagram) +
      setField('social', 'instagramHandle', 'Instagram handle', s.instagramHandle) +
      setField('social', 'facebook', 'Facebook URL', s.facebook) +
      setField('social', 'facebookHandle', 'Facebook handle', s.facebookHandle) +
      setField('social', 'tiktok', 'TikTok URL', s.tiktok) +
      setField('social', 'tiktokHandle', 'TikTok handle', s.tiktokHandle) +
      '</div>');

    out += groupHtml('Opening hours', 'Write “Closed” for closed days. Hours are grouped automatically in the footer and contact section.', '<div class="a-form a-2col">' +
      DAYS.map(function (d) {
        return '<label class="a-field"><span class="lbl">' + d[1] + '</span><input type="text" data-set="hours" data-key="' + d[0] + '" value="' + esc(h[String(d[0])] || '') + '" placeholder="e.g. 9am – 7pm"></label>';
      }).join('') + '</div>');

    out += groupHtml('Booking form', '', '<div class="a-form a-2col">' +
      '<label class="a-field wide"><span class="lbl">Service options (one per line)</span><textarea rows="10" data-act="bookopts">' + esc((b.options || []).join('\n')) + '</textarea></label>' +
      '<label class="a-field wide"><span class="lbl">Note under the form</span><input type="text" data-set="booking" data-key="formNote" value="' + esc(b.formNote || '') + '"></label>' +
      '</div>');

    out += groupHtml('Owner account', 'Change the email or password used to sign in to this dashboard.', '<div class="a-form a-2col">' +
      '<label class="a-field"><span class="lbl">Login email</span><input type="email" id="acctEmail" value="' + esc(state.user.email || '') + '"></label>' +
      '<label class="a-field"><span class="lbl">Current password</span><input type="password" id="acctCur" autocomplete="current-password"></label>' +
      '<label class="a-field"><span class="lbl">New password (optional)</span><input type="password" id="acctNew" autocomplete="new-password" placeholder="At least 8 characters"></label>' +
      '<div class="a-field wide"><button type="button" class="a-btn primary" data-act="account-save" id="acctSave">Update account</button>' +
      '<span class="hint" style="margin-top:6px">Changing the password signs out other devices.</span></div>' +
      '</div>', true);

    return out;
  }

  function setField(set, key, label, value, wide) {
    return '<label class="a-field' + (wide ? ' wide' : '') + '"><span class="lbl">' + esc(label) + '</span>' +
      '<input type="text" data-set="' + set + '" data-key="' + key + '" value="' + esc(value || '') + '"></label>';
  }

  function render() {
    var html = '';
    if (SECTION === 'dashboard') html = renderDashboard();
    else if (SECTION === 'content') html = renderContent();
    else if (SECTION === 'services') html = renderServices();
    else if (SECTION === 'gallery') html = renderGallery();
    else html = renderSettings();
    $('#aMain').innerHTML = html;
    updatePill();
  }

  /* ---------------------------------------------------------
     delegated events
  --------------------------------------------------------- */
  function bindDelegates() {
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.dataset) return;
      if (t.dataset.k) {
        state.texts[t.dataset.k] = t.value;
        markDirty('text:' + t.dataset.k);
        return;
      }
      if (t.dataset.set) {
        var set = t.dataset.set;
        if (!state.settings[set]) state.settings[set] = {};
        state.settings[set][t.dataset.key] = t.value;
        markDirty('settings:' + set);
        return;
      }
      if (t.dataset.imgSrc) {
        var k = t.dataset.imgSrc;
        if (!state.images[k]) state.images[k] = { src: '', alt: '' };
        state.images[k].src = t.value.trim();
        markDirty('img:' + k);
        var wrap = t.closest('.a-up');
        if (wrap) {
          var prev = wrap.querySelector('.a-up-prev');
          var cur = prev.querySelector('img');
          if (t.value.trim()) {
            if (cur) cur.src = t.value.trim();
            else prev.innerHTML = '<img src="' + esc(t.value.trim()) + '" alt="">';
          }
        }
        return;
      }
      if (t.dataset.imgAlt) {
        var ka = t.dataset.imgAlt;
        if (!state.images[ka]) state.images[ka] = { src: '', alt: '' };
        state.images[ka].alt = t.value;
        markDirty('img:' + ka);
        return;
      }
      if (t.dataset.videoSrc || t.dataset.videoPoster) {
        if (!state.videos['home.bridal']) state.videos['home.bridal'] = { src: '', poster: '' };
        if (t.dataset.videoSrc) state.videos['home.bridal'].src = t.value.trim();
        else state.videos['home.bridal'].poster = t.value.trim();
        markDirty('video:home.bridal');
        var wrap2 = t.closest('.a-up');
        if (wrap2) {
          var v = wrap2.querySelector('video');
          if (v) {
            if (state.videos['home.bridal'].src) v.src = state.videos['home.bridal'].src;
            if (state.videos['home.bridal'].poster) v.poster = state.videos['home.bridal'].poster;
          }
        }
        return;
      }
      if (t.dataset.act === 'bookopts') {
        if (!state.settings.booking) state.settings.booking = { options: [], formNote: '' };
        state.settings.booking.options = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        markDirty('settings:booking');
        return;
      }
      if (t.classList && t.classList.contains('m-prev')) return;
    });

    /* modal live preview for image URL typing */
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || t.name !== 'f_src' || !t.closest('#mForm')) return;
      var holder = t.closest('.a-field');
      var prev = holder && holder.querySelector('.m-prev');
      var small = holder && holder.querySelector('.a-up-prev');
      var url = t.value.trim();
      if (prev) { if (url) { prev.src = url; prev.style.display = 'block'; } else prev.style.display = 'none'; }
      if (small) small.innerHTML = url ? '<img src="' + esc(url) + '" alt="">' : '<span class="none">No image</span>';
    });

    document.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.dataset.act;
      var name = b.dataset.list;

      if (act === 'close-modal') { closeModal(); return; }
      if (act === 'add') { openModal(name, LISTS[name].make(), true); return; }
      if (act === 'edit') {
        var item = (state.lists[name] || []).filter(function (x) { return x.id === b.dataset.id; })[0];
        if (item) openModal(name, item, false);
        return;
      }
      if (act === 'del') {
        var victim = (state.lists[name] || []).filter(function (x) { return x.id === b.dataset.id; })[0];
        if (!victim) return;
        if (!confirm('Remove “' + LISTS[name].rowTitle(victim) + '” from the website?\n\nIt will be removed from the draft — press Save Changes to keep the removal.')) return;
        state.lists[name] = state.lists[name].filter(function (x) { return x.id !== b.dataset.id; });
        markDirty('list:' + name);
        refreshList(name);
        toast('Removed from the draft — press Save Changes to keep it.', 'ok');
        return;
      }
      if (act === 'up' || act === 'down') {
        var arr = state.lists[name] || [];
        var i = arr.map(function (x) { return x.id; }).indexOf(b.dataset.id);
        var j = act === 'up' ? i - 1 : i + 1;
        if (i < 0 || j < 0 || j >= arr.length) return;
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        markDirty('list:' + name);
        refreshList(name);
        return;
      }
      if (act === 'upload-img-slot') {
        pickFile('image/jpeg,image/png,image/webp', async function (file) {
          try {
            b.disabled = true; b.textContent = 'Uploading…';
            var url = await uploadFile(file, 'img');
            var key = b.dataset.key;
            if (!state.images[key]) state.images[key] = { src: '', alt: '' };
            state.images[key].src = url;
            markDirty('img:' + key);
            var wrap = b.closest('.a-up');
            if (wrap) {
              var srcInput = wrap.querySelector('[data-img-src]');
              if (srcInput) srcInput.value = url;
              var prev = wrap.querySelector('.a-up-prev');
              if (prev) prev.innerHTML = '<img src="' + esc(url) + '" alt="">';
            }
            toast('Image uploaded. Press Save Changes to keep it.', 'ok');
          } catch (err) { toast(err.message, 'err'); }
          finally { b.disabled = false; b.textContent = 'Replace image'; }
        });
        return;
      }
      if (act === 'upload-video') {
        pickFile('video/mp4,video/webm', async function (file) {
          try {
            b.disabled = true; b.textContent = 'Uploading…';
            var url = await uploadFile(file, 'video');
            state.videos['home.bridal'].src = url;
            markDirty('video:home.bridal');
            var wrap = b.closest('.a-up');
            if (wrap) {
              var srcInput = wrap.querySelector('[data-video-src]');
              if (srcInput) srcInput.value = url;
              var prev = wrap.querySelector('.a-up-prev');
              if (prev) prev.innerHTML = '<video src="' + esc(url) + '" muted playsinline preload="metadata"></video>';
            }
            toast('Video uploaded. Press Save Changes to keep it.', 'ok');
          } catch (err) { toast(err.message, 'err'); }
          finally { b.disabled = false; b.textContent = 'Replace video'; }
        });
        return;
      }
      if (act === 'upload-poster') {
        pickFile('image/jpeg,image/png,image/webp', async function (file) {
          try {
            b.disabled = true; b.textContent = 'Uploading…';
            var url = await uploadFile(file, 'img');
            state.videos['home.bridal'].poster = url;
            markDirty('video:home.bridal');
            var wrap = b.closest('.a-up');
            if (wrap) {
              var pIn = wrap.querySelector('[data-video-poster]');
              if (pIn) pIn.value = url;
              var v = wrap.querySelector('video');
              if (v) v.poster = url;
            }
            toast('Poster uploaded. Press Save Changes to keep it.', 'ok');
          } catch (err) { toast(err.message, 'err'); }
          finally { b.disabled = false; b.textContent = 'Replace poster'; }
        });
        return;
      }
      if (act === 'upload-modal-img') {
        var form = $('#mForm');
        var srcInput = form && form.elements['f_src'];
        if (!srcInput) return;
        pickFile('image/jpeg,image/png,image/webp', async function (file) {
          try {
            b.disabled = true; b.textContent = 'Uploading…';
            var url = await uploadFile(file, 'img');
            srcInput.value = url;
            var holder = b.closest('.a-field');
            var prev = holder.querySelector('.m-prev');
            var small = holder.querySelector('.a-up-prev');
            if (prev) { prev.src = url; prev.style.display = 'block'; }
            if (small) small.innerHTML = '<img src="' + esc(url) + '" alt="">';
            var dims = await imageSize(url);
            if (dims[0] && dims[1]) {
              if (form.elements['f_w']) form.elements['f_w'].value = dims[0];
              if (form.elements['f_h']) form.elements['f_h'].value = dims[1];
            }
          } catch (err) { toast(err.message, 'err'); }
          finally { b.disabled = false; b.textContent = 'Upload photo'; }
        });
        return;
      }
      if (act === 'dash-preview') { $('#aPreview').click(); return; }
      if (act === 'dash-publish') { $('#aPublish').click(); return; }
      if (act === 'dash-discard') {
        if (!confirm('Discard all unpublished draft changes and go back to what is live on the website?')) return;
        try {
          await api('/api/admin/discard', { method: 'POST' });
          dirty.clear();
          await reloadData();
          render();
          toast('Draft discarded — the draft now matches the live website.', 'ok');
        } catch (err) { toast(err.message, 'err'); }
        return;
      }
      if (act === 'account-save') {
        var email = $('#acctEmail').value.trim();
        var cur = $('#acctCur').value;
        var nw = $('#acctNew').value;
        if (!cur) { toast('Enter your current password to save account changes.', 'err'); $('#acctCur').focus(); return; }
        try {
          b.disabled = true;
          var payload = { currentPassword: cur, email: email };
          if (nw) payload.newPassword = nw;
          var r = await api('/api/admin/account', { method: 'POST', json: payload });
          state.user.email = r.email || email;
          $('#aWho').textContent = state.user.email;
          $('#acctCur').value = '';
          $('#acctNew').value = '';
          toast('Account updated.', 'ok');
        } catch (err) { toast(err.message, 'err'); }
        finally { b.disabled = false; }
        return;
      }
    });
  }

  /* ---------------------------------------------------------
     boot
  --------------------------------------------------------- */
  async function init() {
    wireTopBar();
    bindDelegates();
    try {
      var d = await api('/api/admin/bootstrap');
      applyBootstrap(d);
      render();
    } catch (e) {
      $('#aMain').innerHTML = '<div class="a-empty">Could not load the dashboard: ' + esc(e.message) + '</div>';
      toast(e.message, 'err');
    }
  }

  init();
})();

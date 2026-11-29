/* Rasodu Chulha — cart, checkout and WhatsApp ordering.
 *
 * Progressive enhancement: the full menu is plain HTML, so it is never empty.
 * This script only adds the cart, the checkout drawer and small UI behaviour.
 * Product data lives in the HTML: <article data-product data-id data-name data-price>.
 */
(function () {
  'use strict';

  /* ---------------- Config (edit js/config.js, not this file) ---------------- */
  var CONFIG = Object.assign({ storageKey: 'rc_cart_v1', maxQty: 20, codCharge: 30, campaign: { approved: false } }, window.RC_CONFIG || {});

  /* ---------------- Helpers ---------------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rupee = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };

  /* ---------------- Analytics (no personal data is ever sent) ---------------- */
  (function loadAnalytics() {
    if (!CONFIG.gaMeasurementId || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.gaMeasurementId);
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.gaMeasurementId, { anonymize_ip: true });
  })();
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* ignore */ }
  }

  /* ---------------- Products (read from the HTML) ---------------- */
  var products = {};
  $$('[data-product]').forEach(function (el) {
    var price = parseInt(el.getAttribute('data-price'), 10);
    if (!el.dataset.id || !(price > 0)) return;
    products[el.dataset.id] = { id: el.dataset.id, name: el.dataset.name, price: price, promo: el.dataset.promo !== 'no' };
  });

  /* ---------------- State ---------------- */
  var cart = [];            // [{id, qty}]
  var payment = 'online';   // 'online' | 'cod'
  var promo = { code: '', first: false };   // requested offer code; never persisted
  var lastMessage = '';
  var checkoutStarted = false;

  function loadCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(CONFIG.storageKey) || '{}');
      if (raw.payment === 'cod' || raw.payment === 'online') payment = raw.payment;
      if (Array.isArray(raw.items)) {
        cart = raw.items.filter(function (i) {
          return i && products[i.id] && Number.isInteger(i.qty) && i.qty >= 1 && i.qty <= CONFIG.maxQty;
        }).map(function (i) { return { id: i.id, qty: i.qty }; });
      }
    } catch (e) { cart = []; }
  }
  function saveCart() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify({ items: cart, payment: payment })); } catch (e) { /* storage unavailable */ }
  }

  /* ---------------- Campaign / promo ---------------- */
  // Active only if the business approved it AND the current time is inside [start, end] (IST).
  function campaignActive() {
    var c = CONFIG.campaign;
    if (!c || c.approved !== true) return false;
    var now = Date.now();
    return now >= Date.parse(c.start) && now <= Date.parse(c.end);
  }
  // Returns the *requested* discount. The website cannot verify first-order status or the
  // first-50 limit, so the discount is always "subject to confirmation" in the WhatsApp message.
  function promoState(eligible) {
    var c = CONFIG.campaign;
    var code = String(promo.code || '').trim().toUpperCase();
    if (!code) return { status: 'none', discount: 0 };
    if (!c || c.approved !== true || code !== String(c.code).toUpperCase()) return { status: 'invalid', discount: 0 };
    if (!campaignActive()) return { status: 'expired', discount: 0 };
    if (!promo.first) return { status: 'needfirst', discount: 0 };
    if (eligible < c.minSubtotal) return { status: 'below', discount: 0, need: c.minSubtotal - eligible };
    return { status: 'ok', discount: Math.min(c.maxDiscount, Math.floor(eligible * c.percent / 100)) };
  }

  /* ---------------- Totals ---------------- */
  function totals() {
    var subtotal = 0, eligible = 0;
    cart.forEach(function (i) {
      var line = products[i.id].price * i.qty;
      subtotal += line;
      if (products[i.id].promo) eligible += line;
    });
    var ps = promoState(eligible);
    var cod = (payment === 'cod' && subtotal > 0) ? CONFIG.codCharge : 0;
    return {
      subtotal: subtotal, eligible: eligible, promo: ps, discount: ps.discount, cod: cod,
      total: subtotal - ps.discount + cod,
      count: cart.reduce(function (s, i) { return s + i.qty; }, 0)
    };
  }

  /* ---------------- Cart actions ---------------- */
  function clampQty(q) { return Math.max(1, Math.min(CONFIG.maxQty, Math.floor(Number(q)) || 1)); }

  function addToCart(id, qty) {
    if (!products[id]) return;
    qty = clampQty(qty);
    var line = cart.filter(function (i) { return i.id === id; })[0];
    if (line) line.qty = Math.min(CONFIG.maxQty, line.qty + qty);
    else cart.push({ id: id, qty: qty });
    afterChange();
    track('add_to_cart', { item_id: id, quantity: qty, value: products[id].price * qty, currency: 'INR' });
    toast(products[id].name + ' added to cart');
  }
  function setQty(id, qty) {
    var line = cart.filter(function (i) { return i.id === id; })[0];
    if (!line) return;
    line.qty = clampQty(qty);
    afterChange();
  }
  function removeItem(id) {
    cart = cart.filter(function (i) { return i.id !== id; });
    afterChange();
  }
  function clearCart() {
    cart = [];
    afterChange();
  }
  function afterChange() {
    hide($('#sent'));
    saveCart();
    render();
  }

  /* ---------------- Rendering ---------------- */
  function hide(el) { if (el) el.hidden = true; }
  function show(el) { if (el) el.hidden = false; }

  function render() {
    var t = totals();

    // header badge + mobile bar
    var badge = $('#cartCount');
    badge.textContent = t.count;
    badge.hidden = t.count === 0;
    $('#cartBtn').setAttribute('aria-label', t.count ? 'Open cart, ' + t.count + (t.count === 1 ? ' item' : ' items') : 'Open cart');
    var mb = $('#mbarCart');
    mb.setAttribute('data-action', t.count ? 'open-cart' : 'order-now');
    mb.textContent = t.count ? 'View Cart · ' + t.count + (t.count === 1 ? ' item' : ' items') + ' · ' + rupee(t.subtotal) : 'Order Now';

    // drawer
    var empty = cart.length === 0;
    $('#cartEmpty').hidden = !empty;
    $('#checkoutForm').hidden = empty;
    if (empty) return;

    var list = $('#cartItems');
    list.innerHTML = '';
    cart.forEach(function (i) {
      var p = products[i.id];
      var div = document.createElement('div');
      div.className = 'cart-item';
      div.setAttribute('data-line', i.id);
      div.innerHTML =
        '<div class="cart-item__top"><div><div class="cart-item__name"></div><div class="cart-item__unit"></div></div><div class="cart-item__total"></div></div>' +
        '<div class="cart-item__bot"><div class="qty qty--sm" role="group">' +
        '<button type="button" data-line-qty="-1">−</button><output aria-live="polite"></output><button type="button" data-line-qty="1">+</button></div>' +
        '<button type="button" class="link-btn" data-line-remove>Remove</button></div>';
      $('.cart-item__name', div).textContent = p.name;
      $('.cart-item__unit', div).textContent = rupee(p.price) + ' each';
      $('.cart-item__total', div).textContent = rupee(p.price * i.qty);
      $('.qty', div).setAttribute('aria-label', 'Quantity for ' + p.name);
      $('output', div).textContent = i.qty;
      var minus = $('[data-line-qty="-1"]', div), plus = $('[data-line-qty="1"]', div);
      minus.setAttribute('aria-label', 'Decrease quantity of ' + p.name);
      plus.setAttribute('aria-label', 'Increase quantity of ' + p.name);
      minus.disabled = i.qty <= 1;
      plus.disabled = i.qty >= CONFIG.maxQty;
      $('[data-line-remove]', div).setAttribute('aria-label', 'Remove ' + p.name + ' from cart');
      list.appendChild(div);
    });

    $$('input[name="payment"]').forEach(function (r) { r.checked = r.value === payment; });
    $('#tSub').textContent = rupee(t.subtotal);
    $('#tCodRow').hidden = t.cod === 0;
    $('#tCod').textContent = rupee(t.cod);
    $('#tDiscRow').hidden = t.discount === 0;
    $('#tDisc').textContent = '−' + rupee(t.discount);
    $('#tTotalLbl').textContent = t.discount ? 'Estimated total' : 'Total';
    $('#tTotal').textContent = rupee(t.total);
    renderPromo(t);
  }

  var PROMO_MSG = {
    none: '',
    invalid: "That code isn't valid.",
    expired: 'This offer has ended.',
    needfirst: 'Please confirm this is your first order to request the offer.'
  };
  function renderPromo(t) {
    var box = $('#promoBox'), msg = $('#promoMsg');
    box.hidden = !campaignActive();
    var st = t.promo, text = PROMO_MSG[st.status] || '';
    if (st.status === 'below') text = 'Add ' + rupee(st.need) + ' more of eligible items to qualify (minimum ' + rupee(CONFIG.campaign.minSubtotal) + ').';
    if (st.status === 'ok') text = 'Requested: ' + rupee(st.discount) + ' off. Subject to confirmation of first-order eligibility by Rasodu Chulha.';
    msg.textContent = text;
    msg.className = 'promo__msg' + (st.status === 'ok' ? ' is-ok' : (st.status === 'none' ? '' : ' is-warn'));
  }

  /* ---------------- Toast ---------------- */
  var toastTimer;
  function toast(msg) {
    $('#toastMsg').textContent = msg;
    var el = $('#toast');
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 3500);
  }

  /* ---------------- Drawer (dialog) ---------------- */
  var drawer = $('#drawer'), scrim = $('#scrim'), lastFocus = null;
  var pageRegions = ['#siteHeader', '#main', '#siteFooter', '#mbar'];

  function setInert(on) {
    pageRegions.forEach(function (s) {
      var el = $(s); if (!el) return;
      if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
  }
  function openCart() {
    if (drawer.classList.contains('is-open')) return;
    lastFocus = document.activeElement;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.classList.add('is-on');
    document.body.style.overflow = 'hidden';
    setInert(true);
    $('#toast').classList.remove('is-on');
    track('cart_open', { item_count: totals().count });
    var target = cart.length ? $('#drawerBody') : $('#cartEmpty .btn');
    (target || drawer).focus();
  }
  function closeCart() {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('is-on');
    document.body.style.overflow = '';
    setInert(false);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  function focusables() {
    return $$('button, a[href], input, textarea, [tabindex]:not([tabindex="-1"])', drawer).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (drawer.classList.contains('is-open')) closeCart();
      else closeNav();
      return;
    }
    if (e.key === 'Tab' && drawer.classList.contains('is-open')) {
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === drawer)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  scrim.addEventListener('click', closeCart);

  /* ---------------- Mobile nav ---------------- */
  var navToggle = $('#navToggle'), nav = $('#siteNav');
  function closeNav() {
    if (!nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }
  navToggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
  document.addEventListener('click', function (e) {
    if (nav.classList.contains('is-open') && !e.target.closest('#siteNav') && !e.target.closest('#navToggle')) closeNav();
  });

  /* ---------------- Order Now behaviour ---------------- */
  function orderNow() {
    closeNav();
    if (cart.length) { openCart(); return; }
    var target = $('#signature');
    if (target) target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    var sig = $('[data-action="add-signature"]');
    if (sig) setTimeout(function () { try { sig.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 400);
  }

  /* ---------------- Delegated clicks ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;

    var tr = t.closest('[data-track]');
    if (tr) track(tr.getAttribute('data-track'), tr.getAttribute('data-label') ? { label: tr.getAttribute('data-label') } : {});

    var card = t.closest('[data-product]');
    if (card && !t.closest('[data-add]') && !t.closest('[data-qty]')) track('product_click', { item_id: card.dataset.id });

    // product card quantity stepper
    var q = t.closest('[data-qty]');
    if (q && card) {
      var out = $('.qty output', card);
      var next = clampQty(parseInt(out.textContent, 10) + parseInt(q.getAttribute('data-qty'), 10));
      out.textContent = next;
      $('[data-qty="-1"]', card).disabled = next <= 1;
      $('[data-qty="1"]', card).disabled = next >= CONFIG.maxQty;
      return;
    }
    // product card add
    if (t.closest('[data-add]') && card) {
      var o = $('.qty output', card);
      addToCart(card.dataset.id, parseInt(o.textContent, 10));
      o.textContent = '1';
      $('[data-qty="-1"]', card).disabled = true;
      $('[data-qty="1"]', card).disabled = false;
      return;
    }
    // cart line controls
    var line = t.closest('[data-line]');
    if (line) {
      var id = line.getAttribute('data-line');
      var lq = t.closest('[data-line-qty]');
      if (lq) {
        var cur = cart.filter(function (i) { return i.id === id; })[0];
        if (cur) setQty(id, cur.qty + parseInt(lq.getAttribute('data-line-qty'), 10));
        var again = $('[data-line="' + id + '"] [data-line-qty="' + lq.getAttribute('data-line-qty') + '"]');
        if (again && !again.disabled) again.focus(); else { var any = $('[data-line="' + id + '"] button:not(:disabled)'); if (any) any.focus(); }
        return;
      }
      if (t.closest('[data-line-remove]')) {
        removeItem(id);
        var nf = $('#cartItems button:not(:disabled)') || $('#cartEmpty .btn');
        if (nf) nf.focus();
        return;
      }
    }

    var a = t.closest('[data-action]');
    if (!a) return;
    switch (a.getAttribute('data-action')) {
      case 'order-now': e.preventDefault(); orderNow(); break;
      case 'open-cart': e.preventDefault(); openCart(); break;
      case 'claim-offer': e.preventDefault(); claimOffer(); break;
      case 'close-cart': closeCart(); break; // anchors keep their default scroll
      case 'add-signature':
        addToCart('royal-thali', 1);
        openCart();
        break;
      case 'clear-cart':
        if (window.confirm('Remove everything from your cart?')) { clearCart(); var eb = $('#cartEmpty .btn'); if (eb) eb.focus(); }
        break;
    }
  });

  /* ---------------- Payment toggle ---------------- */
  $$('input[name="payment"]').forEach(function (r) {
    r.addEventListener('change', function () {
      payment = r.value;
      saveCart();
      hide($('#sent'));
      render();
    });
  });

  /* ---------------- Checkout ---------------- */
  var form = $('#checkoutForm');
  form.addEventListener('focusin', function () {
    if (checkoutStarted) return;
    checkoutStarted = true;
    track('checkout_start', { item_count: totals().count, value: totals().subtotal, currency: 'INR' });
  });

  function normalisePhone(raw) {
    var d = String(raw || '').replace(/[\s\-().]/g, '');
    if (d.indexOf('+91') === 0) d = d.slice(3);
    else if (/^91\d{10}$/.test(d)) d = d.slice(2);
    else if (/^0\d{10}$/.test(d)) d = d.slice(1);
    return d;
  }
  function setErr(field, msg) {
    var input = $('#f' + field), err = $('#e' + field);
    if (msg) {
      err.textContent = msg; err.hidden = false; input.setAttribute('aria-invalid', 'true');
    } else {
      err.hidden = true; err.textContent = ''; input.removeAttribute('aria-invalid');
    }
    return !msg;
  }
  function validate() {
    var name = $('#fName').value.trim();
    var phone = normalisePhone($('#fPhone').value);
    var address = $('#fAddress').value.trim();
    var bad = [];
    if (!setErr('Name', name.length < 2 ? 'Please enter your name.' : '')) bad.push('#fName');
    if (!setErr('Phone', !/^[6-9]\d{9}$/.test(phone) ? 'Please enter a valid 10-digit Indian mobile number.' : '')) bad.push('#fPhone');
    if (!setErr('Address', address.length < 8 ? 'Please enter your full delivery address.' : '')) bad.push('#fAddress');
    return { ok: bad.length === 0, first: bad[0], name: name, phone: phone, address: address };
  }
  ['Name', 'Phone', 'Address'].forEach(function (f) {
    $('#f' + f).addEventListener('input', function () { if (!$('#e' + f).hidden) validate(); });
  });

  function buildMessage(c) {
    var t = totals();
    var L = [];
    L.push('Hello Rasodu Chulha! I would like to place an order.');
    L.push('');
    L.push('*Items*');
    cart.forEach(function (i, idx) {
      var p = products[i.id];
      L.push((idx + 1) + '. ' + p.name + ' × ' + i.qty + ' — ' + rupee(p.price) + ' each = ' + rupee(p.price * i.qty));
    });
    L.push('');
    L.push('Subtotal: ' + rupee(t.subtotal));
    if (t.discount) {
      L.push('Promo code: ' + String(CONFIG.campaign.code).toUpperCase());
      L.push('Requested discount: −' + rupee(t.discount) + ' (first-time customer, to be confirmed by you)');
    }
    if (t.cod) L.push('COD charge: ' + rupee(t.cod));
    L.push('*Estimated total: ' + rupee(t.total) + '*');
    L.push('Payment: ' + (payment === 'cod' ? 'Cash on Delivery' : 'Online payment'));
    L.push('');
    L.push('*Customer*');
    L.push('Name: ' + c.name);
    L.push('Phone: ' + c.phone);
    L.push('Address: ' + c.address);
    if (c.landmark) L.push('Landmark: ' + c.landmark);
    if (c.time) L.push('Preferred delivery time: ' + c.time);
    if (c.notes) L.push('Delivery instructions: ' + c.notes);
    L.push('');
    L.push('Please confirm availability and my order. (This is an order request; it is confirmed only after you reply.)');
    return L.join('\n');
  }
  function waUrl(msg) { return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msgBox = $('#formMsg');
    hide(msgBox);
    if (!cart.length) {
      msgBox.textContent = 'Your cart is empty. Please add an item before ordering.';
      show(msgBox);
      return;
    }
    var v = validate();
    if (!v.ok) {
      msgBox.textContent = 'Please fix the highlighted fields.';
      show(msgBox);
      var f = $(v.first); if (f) f.focus();
      return;
    }
    lastMessage = buildMessage({
      name: v.name, phone: v.phone, address: v.address,
      landmark: $('#fLandmark').value.trim(),
      time: $('#fTime').value.trim(),
      notes: $('#fNotes').value.trim()
    });
    var url = waUrl(lastMessage);
    var t = totals();
    track('whatsapp_order_click', { value: t.total, item_count: t.count, payment_method: payment, currency: 'INR' });

    $('#sentLink').href = url;
    show($('#sent'));
    hide($('#copyNote'));
    var w = null;
    try { w = window.open(url, '_blank'); if (w) w.opener = null; } catch (err) { w = null; }
    // If the browser blocked the window, the visible "Open WhatsApp" link below is the fallback.
    $('#sent').scrollIntoView({ block: 'center' });
    if (!w) $('#sentLink').focus();
  });

  $('#copyBtn').addEventListener('click', function () {
    var done = function () { show($('#copyNote')); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastMessage).then(done, fallbackCopy);
    } else fallbackCopy();
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = lastMessage; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { window.prompt('Copy your order message:', lastMessage); }
      document.body.removeChild(ta);
    }
  });

  /* ---------------- Promo inputs ---------------- */
  $('#fPromo').addEventListener('input', function (e) { promo.code = e.target.value; hide($('#sent')); render(); });
  $('#fFirst').addEventListener('change', function (e) { promo.first = e.target.checked; hide($('#sent')); render(); });

  /* ---------------- Campaign UI (only rendered when approved and in date) ---------------- */
  function esc(v) { return String(v).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function renderCampaign() {
    var c = CONFIG.campaign;
    $$('#announce, #winter-feast').forEach(function (el) { el.remove(); });
    if (!campaignActive()) return;
    var name = esc(String(c.name).toUpperCase()), code = esc(String(c.code).toUpperCase());
    var wa = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent('Hello Rasodu Chulha! I would like to claim the ' + c.name + ' offer with code ' + String(c.code).toUpperCase() + '. Please confirm if my first order is eligible.');

    var bar = document.createElement('div');
    bar.id = 'announce'; bar.className = 'announce';
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Current offer');
    bar.innerHTML = '<p><strong>' + name + '</strong> · ' + esc(c.percent) + '% off your first order · Code <b>' + code + '</b> · Valid until ' + esc(c.endLabel) + ' <a href="#winter-feast">Details</a></p>';
    document.body.insertBefore(bar, $('#siteHeader'));

    var sec = document.createElement('section');
    sec.id = 'winter-feast'; sec.className = 'feast'; sec.setAttribute('aria-labelledby', 'feast-title');
    sec.innerHTML =
      '<div class="wrap"><div class="feast__card">' +
      '<div class="feast__copy">' +
      '<img class="feast__logo" src="assets/logo/logo-symbol.svg" alt="" width="56" height="56">' +
      '<p class="feast__eyebrow">Limited December Offer</p>' +
      '<h2 id="feast-title">' + name + '</h2>' +
      '<p class="feast__big">' + esc(c.percent) + '% OFF <span>your first order</span></p>' +
      '<p class="feast__code">Use code <b>' + code + '</b></p>' +
      '<p class="feast__meta">First ' + esc(c.firstOrderLimit) + ' eligible orders · Valid until ' + esc(c.endLabel) + '</p>' +
      '<p class="feast__tag">' + esc(c.tagline) + '</p>' +
      '<div class="cta-row"><button type="button" class="btn btn--gold" data-action="claim-offer">Claim Your Offer</button>' +
      '<a class="btn btn--outline-light" href="' + wa + '" target="_blank" rel="noopener" data-track="offer_whatsapp_click">Order on WhatsApp</a></div>' +
      '<details class="feast__terms"><summary>Offer terms</summary><ul>' +
      '<li>' + esc(c.percent) + '% off eligible items, up to ₹' + esc(c.maxDiscount) + '.</li>' +
      '<li>Minimum eligible order ₹' + esc(c.minSubtotal) + '.</li>' +
      '<li>First-time customers only.</li>' +
      '<li>Valid until ' + esc(c.endLabel) + ', for the first ' + esc(c.firstOrderLimit) + ' eligible orders.</li>' +
      '<li>Monthly meal plans are not included.</li>' +
      '<li>Cannot be combined with another offer.</li>' +
      '<li>Eligibility and the discount are confirmed by Rasodu Chulha on WhatsApp. Your order is confirmed only after we reply.</li>' +
      '</ul></details></div>' +
      '<div class="feast__media"><img src="assets/img/baati.webp" width="720" height="464" loading="lazy" decoding="async" alt="Golden Rajasthani baatis, one broken open"></div>' +
      '</div></div>';
    $('#home').insertAdjacentElement('afterend', sec);
  }

  function claimOffer() {
    promo.code = String(CONFIG.campaign.code).toUpperCase();
    $('#fPromo').value = promo.code;
    track('offer_claim_click');
    render();
    if (cart.length) { openCart(); return; }
    toast('Code ' + promo.code + ' saved. Add items to use it.');
    var sig = $('#signature'); if (sig) sig.scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------------- Misc ---------------- */
  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  if ('IntersectionObserver' in window && $('#menu')) {
    var seen = false;
    new IntersectionObserver(function (entries, obs) {
      if (!seen && entries.some(function (en) { return en.isIntersecting; })) { seen = true; track('menu_view'); obs.disconnect(); }
    }, { threshold: 0.2 }).observe($('#menu'));
  }

  /* ---------------- Init ---------------- */
  loadCart();
  renderCampaign();
  render();
})();

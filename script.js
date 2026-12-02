/* KODIWARAN — cart, menu and product rendering */
(() => {
  'use strict';

  // TODO: replace with your real WhatsApp number (country code + number, digits only)
  const WHATSAPP_NUMBER = '91XXXXXXXXXX';
  const STORE_KEY = 'kodiwaran-cart-v2';

  const SOAP_PRICE = 249; // TODO: set the real price per soap (100g). Override one soap in SOAP_OVERRIDES.
  const SOAP_NAMES = [
    'Coconut Milk Soap', 'Jasmine Soap', 'Honey Soap', 'Orange Soap', 'Turmeric Soap', 'Beetroot Soap',
    'Charcoal Soap (scented)', 'Multhani Mitti Soap', 'Coffee Soap', 'Aloevera Soap', 'Lemon Soap',
    'Kuppaimeni Soap', 'Neem & Tulsi Soap', 'Rose Soap', 'Mixed Herbs Soap', 'Vertiver Soap',
    'Dead Sea Mud Soap', 'Green Gram Soap', 'Moringa Soap', 'Strawberry Soap', 'Milk Soap',
    'Chocolate Soap with Oats Scrub', 'Carrot Soap', 'Almond Milk Soap', 'Papaya Soap', 'Avarampoo Soap',
    'Lavender Soap', 'Sandal Soap', 'Red Wine Soap', 'Goatmilk Soap'
  ];
  // Per-soap overrides: price, img (file path), href (detail page), note
  const SOAP_OVERRIDES = {
    'Almond Milk Soap': { id: '101', img: 'https://images.unsplash.com/photo-1607006307137-b765446059d6?auto=format&fit=crop&w=700&q=80', href: 'Cold%20Process%20Soap/almond-soap.html' }
  };
  const FEATURED = ['Almond Milk Soap', 'Coconut Milk Soap', 'Honey Soap', 'Rose Soap'];   // shown on the homepage

  const SOAP_FOLDER = 'Cold%20Process%20Soap/';   // folder that holds the soap pages
  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const SOAPS = SOAP_NAMES.map((name) => Object.assign({
    id: 'soap-' + slugify(name), href: SOAP_FOLDER + slugify(name) + '.html',
    cat: 'Cold-Process Soap', name, price: SOAP_PRICE, note: 'Handcrafted • 100g',
    img: '', icon: 'fa-soap', featured: FEATURED.includes(name)
  }, SOAP_OVERRIDES[name]));

  // TODO: replace these sample items with your real products (categories: Skincare, Haircare, Serums, Lip Care)
  const OTHERS = [
    { id: 'p1', cat: 'Skincare', name: 'Herbal Face Pack', price: 249, note: 'Sandalwood & turmeric', img: '' },
    { id: 'p2', cat: 'Haircare', name: 'Hair Growth Oil',  price: 349, note: 'Cold-pressed herbal oil', img: '' },
    { id: 'p3', cat: 'Skincare', name: 'Aloe Body Butter', price: 299, note: 'Aloe & shea', img: '' },
    { id: 'p4', cat: 'Lip Care', name: 'Rose Lip Balm',    price: 149, note: 'Beeswax & rose', img: '' },
    { id: 'p5', cat: 'Serums',   name: 'Vitamin C Serum',  price: 449, note: 'Amla & orange peel', img: '' },
    { id: 'p6', cat: 'Haircare', name: 'Herbal Hair Mask', price: 399, note: 'Hibiscus & fenugreek', img: '' }
  ];

  const PRODUCTS = OTHERS;                    // products page grid (soaps have their own page)
  const ALL = SOAPS.concat(OTHERS);           // everything that can go in the bag
  const SOAP_IMG = SOAP_OVERRIDES['Almond Milk Soap'].img;
  // The one "Cold-Process Soap" card shown on the products page and homepage
  const COLLECTIONS = [{
    cat: 'Cold-Process Soap', name: 'Cold-Process Soap Collection', img: SOAP_IMG, href: 'soaps.html',
    note: `${SOAPS.length} handcrafted varieties, from Coconut Milk to Sandal. Slow-cured for 4–6 weeks.`
  }];

  const $ = (s) => document.querySelector(s);
  const money = (n) => '₹' + Number(n).toLocaleString('en-IN');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Cart state: { id: { q: quantity, n: name, p: price } } ---------- */
  let cart = {};
  try { const raw = JSON.parse(localStorage.getItem(STORE_KEY)); if (raw && typeof raw === 'object') cart = raw; } catch (e) { cart = {}; }
  Object.keys(cart).forEach((id) => {
    const it = cart[id];
    if (!it || !(it.q > 0) || typeof it.n !== 'string' || !isFinite(it.p)) delete cart[id];
  });
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {} };

  const els = {
    grid: $('#featuredGrid'), soaps: $('#soapGrid'), search: $('#soapSearch'), soapCount: $('#soapCount'), all: $('#allProductsGrid'), bar: $('#filterBar'), result: $('#resultCount'),
    count: $('#cartCount'), items: $('#cartItems'), total: $('#cartTotal'),
    drawer: $('#cartDrawer'), overlay: $('#overlay'), open: $('#cartOpenBtn'), close: $('#cartCloseBtn'),
    checkout: $('#checkoutBtn'), menuBtn: $('#menuToggleBtn'), nav: $('#navLinks')
  };
  if (!els.drawer || !els.open || !els.close || !els.overlay || !els.items || !els.total || !els.count || !els.checkout || !els.menuBtn || !els.nav) return;

  /* Floating bag summary on long product lists (soaps / products pages) */
  let cartBar = null;
  if (els.soaps || els.all) {
    cartBar = document.createElement('button');
    cartBar.type = 'button'; cartBar.className = 'cart-bar';
    cartBar.innerHTML = '<span class="info"></span><span class="go">View bag</span>';
    cartBar.addEventListener('click', openCart);
    document.body.append(cartBar);
  }

  /* ---------- Products ---------- */
  const card = (p, i) => {
    const link = (inner, cls) => p.href ? `<a ${cls ? `class="${cls}" ` : ''}href="${esc(p.href)}">${inner}</a>` : inner;
    const media = p.img
      ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" width="400" height="400" loading="lazy" decoding="async" />`
      : `<i class="fa-solid ${esc(p.icon || 'fa-leaf')}" aria-hidden="true"></i>`;
    return `
      <article class="product-card reveal" style="--d:${(i % 6) * 90}ms">
        <div class="product-media">${link(media, 'media-link')}</div>
        <div class="product-body">
          <span class="tag">${esc(p.cat)}</span>
          <h3>${link(esc(p.name), 'card-link')}</h3>
          <p class="product-note">${esc(p.note)}</p>
          <div class="product-foot">
            <span class="price">${money(p.price)}</span>
            <button type="button" class="btn-secondary" data-add="${esc(p.id)}" aria-label="Add ${esc(p.name)} to bag">Add to bag</button>
          </div>
        </div>
      </article>`;
  };

  const collectionCard = (c, i) => `
      <article class="product-card collection-card reveal" style="--d:${(i % 6) * 90}ms">
        <div class="product-media">
          <a class="media-link" href="${esc(c.href)}" tabindex="-1" aria-hidden="true"><img src="${esc(c.img)}" alt="" width="700" height="700" loading="lazy" decoding="async" /></a>
          <span class="count-badge"><i class="fa-solid fa-soap" aria-hidden="true"></i> ${SOAPS.length} varieties</span>
        </div>
        <div class="product-body">
          <span class="tag">${esc(c.cat)}</span>
          <h3><a class="card-link" href="${esc(c.href)}">${esc(c.name)}</a></h3>
          <p class="product-note">${esc(c.note)}</p>
          <span class="collect-cta">Explore collection <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>
        </div>
      </article>`;

  function renderProducts() {
    if (els.grid) els.grid.innerHTML = COLLECTIONS.map(collectionCard).join('') + SOAPS.filter((s) => s.featured).map((p, i) => card(p, i + 1)).join('');
  }

  let filter = 'All';
  function renderAll() {
    if (!els.all) return;
    const cols = COLLECTIONS.filter((c) => filter === 'All' || filter === c.cat);
    const list = PRODUCTS.filter((p) => filter === 'All' || p.cat === filter);
    const html = cols.map(collectionCard).join('') + list.map((p, i) => card(p, i + cols.length)).join('');
    els.all.innerHTML = html || '<p class="empty">No products in this category yet.</p>';
    const n = cols.length + list.length;
    if (els.result) els.result.textContent = `${n} item${n === 1 ? '' : 's'} shown`;
    if (window.KodiFx) window.KodiFx.refresh();
  }

  function renderSoaps() {
    if (!els.soaps) return;
    const q = els.search ? els.search.value.trim().toLowerCase() : '';
    const list = q ? SOAPS.filter((p) => p.name.toLowerCase().includes(q)) : SOAPS;
    els.soaps.innerHTML = list.length ? list.map(card).join('') : `<p class="empty">No soaps match “${esc(q)}”.</p>`;
    if (els.soapCount) els.soapCount.textContent = `${list.length} soap${list.length === 1 ? '' : 's'} shown`;
    if (window.KodiFx) window.KodiFx.refresh();
  }

  /* ---------- Cart UI ---------- */
  function renderCart() {
    const ids = Object.keys(cart);
    let total = 0, qty = 0;
    els.items.innerHTML = ids.length ? ids.map((id) => {
      const it = cart[id]; total += it.p * it.q; qty += it.q;
      return `<div class="cart-item">
        <h4>${esc(it.n)}</h4><span class="line">${money(it.p * it.q)}</span>
        <div class="qty" role="group" aria-label="Quantity for ${esc(it.n)}">
          <button type="button" data-act="dec" data-id="${esc(id)}" aria-label="Decrease quantity">−</button>
          <span aria-live="polite">${it.q}</span>
          <button type="button" data-act="inc" data-id="${esc(id)}" aria-label="Increase quantity">+</button>
        </div>
        <button type="button" class="remove-btn" data-act="del" data-id="${esc(id)}" aria-label="Remove ${esc(it.n)}">Remove</button>
      </div>`;
    }).join('') : '<p class="empty">Your bag is empty. Add a product to get started.</p>';
    els.total.textContent = money(total);
    els.count.textContent = qty;
    els.checkout.disabled = !ids.length;
    if (cartBar) {
      cartBar.firstChild.textContent = `${qty} item${qty === 1 ? '' : 's'} • ${money(total)}`;
      cartBar.classList.toggle('show', qty > 0);
    }
  }

  function change(id, delta) {
    const it = cart[id];
    if (!it) return;
    it.q = Math.min(99, it.q + delta);
    if (it.q <= 0) delete cart[id];
    save(); renderCart();
  }

  /* Add any product: { id, name, price } — also available to other pages as window.addToCart */
  function addItem(item) {
    const id = String(item && item.id || '');
    const name = String(item && item.name || '').slice(0, 120);
    const price = Number(item && item.price);
    if (!id || !name || !isFinite(price) || price < 0) return false;
    if (!cart[id]) cart[id] = { q: 0, n: name, p: price };
    cart[id].q = Math.min(99, cart[id].q + 1);
    save(); renderCart();
    els.count.classList.remove('bump'); void els.count.offsetWidth; els.count.classList.add('bump');
    return true;
  }
  window.addToCart = addItem;

  /* Brief "Added" feedback on the pressed button */
  function flash(btn) {
    if (btn.dataset.busy) return;
    btn.dataset.busy = '1';
    const html = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Added';
    btn.classList.add('added');
    setTimeout(() => { btn.innerHTML = html; btn.classList.remove('added'); delete btn.dataset.busy; }, 1300);
  }

  let lastFocus = null;
  function openCart() {
    lastFocus = document.activeElement;
    els.drawer.classList.add('open'); els.overlay.classList.add('show');
    document.body.classList.add('lock'); els.open.setAttribute('aria-expanded', 'true');
    els.items.classList.add('anim');
    setTimeout(() => els.items.classList.remove('anim'), 900);
    setTimeout(() => els.close.focus(), 50);
  }
  function closeCart() {
    els.drawer.classList.remove('open'); els.overlay.classList.remove('show');
    document.body.classList.remove('lock'); els.open.setAttribute('aria-expanded', 'false');
    if (lastFocus) lastFocus.focus();
  }
  const isCartOpen = () => els.drawer.classList.contains('open');

  function note(msg) {
    let n = document.querySelector('.cart-note');
    if (!n) { n = document.createElement('p'); n.className = 'cart-note'; n.setAttribute('role', 'alert'); els.checkout.before(n); }
    n.textContent = msg;
  }
  function checkout() {
    const ids = Object.keys(cart);
    if (!ids.length) return;
    if (/x/i.test(WHATSAPP_NUMBER)) { note('Checkout is not available right now. Please contact us directly.'); return; }
    if (els.checkout.dataset.busy) return;            // prevent double submissions
    els.checkout.dataset.busy = '1';
    setTimeout(() => { delete els.checkout.dataset.busy; }, 1500);
    let total = 0;
    const lines = ids.map((id) => { const it = cart[id]; total += it.p * it.q; return `• ${it.n} × ${it.q} = ${money(it.p * it.q)}`; });
    const msg = `Hello KODIWARAN, I'd like to order:\n${lines.join('\n')}\nTotal: ${money(total)}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  }

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    els.nav.classList.toggle('open', open);
    els.menuBtn.setAttribute('aria-expanded', String(open));
    els.menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    els.menuBtn.firstElementChild.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) { const p = ALL.find((x) => x.id === add.dataset.add); if (p && addItem(p)) flash(add); return; }
    const one = e.target.closest('[data-item-id]');   // detail pages: data-item-id / -name / -price
    if (one) { if (addItem({ id: one.dataset.itemId, name: one.dataset.itemName, price: one.dataset.itemPrice })) flash(one); return; }
    const act = e.target.closest('[data-act]');
    if (act) change(act.dataset.id, act.dataset.act === 'inc' ? 1 : act.dataset.act === 'dec' ? -1 : -99);
  });
  els.open.addEventListener('click', openCart);
  els.close.addEventListener('click', closeCart);
  els.overlay.addEventListener('click', closeCart);
  els.checkout.addEventListener('click', checkout);
  els.menuBtn.addEventListener('click', () => setMenu(!els.nav.classList.contains('open')));
  els.nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('resize', () => { if (innerWidth >= 768) setMenu(false); });

  if (els.bar) els.bar.addEventListener('click', (e) => {
    const b = e.target.closest('.filter-btn');
    if (!b) return;
    filter = b.dataset.category;
    els.bar.querySelectorAll('.filter-btn').forEach((x) => {
      const on = x === b;
      x.classList.toggle('active', on);
      x.setAttribute('aria-pressed', String(on));
    });
    renderAll();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (isCartOpen()) closeCart(); else setMenu(false); }
    if (e.key === 'Tab' && isCartOpen()) {
      const f = [...els.drawer.querySelectorAll('button:not(:disabled),a[href]')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE_KEY) return;
    try { cart = JSON.parse(e.newValue) || {}; } catch (err) { cart = {}; }
    renderCart();
  });

  /* If a product image fails to load, fall back to the leaf icon */
  document.addEventListener('error', (e) => {
    const im = e.target;
    if (im && im.tagName === 'IMG' && im.closest('.product-media')) {
      const i = document.createElement('i');
      i.className = 'fa-solid fa-leaf'; i.setAttribute('aria-hidden', 'true');
      im.replaceWith(i);
    }
  }, true);

  if (els.search) els.search.addEventListener('input', renderSoaps);

  /* Detail pages: show the price from this file so it is changed in one place */
  document.querySelectorAll('[data-price-for]').forEach((el) => {
    const p = PRODUCTS.find((x) => x.id === el.dataset.priceFor);
    if (p) el.textContent = money(p.price);
  });

  renderProducts();
  renderAll();
  renderSoaps();
  renderCart();
})();

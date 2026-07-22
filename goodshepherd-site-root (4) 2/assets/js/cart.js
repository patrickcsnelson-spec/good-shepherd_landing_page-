/* Good Shepherd Smokehouse — order cart (cart.js)
 * Builds an order panel on the Take-Out tab, maintains a cart, and submits it to
 * /api/create-checkout (Cloudflare Pages Function), which recomputes prices from a
 * server-side trusted catalog and returns a Square-hosted checkout URL.
 *
 * NOTE: The CATALOG here is for display/UX only. The server re-validates every price.
 */
(function () {
  'use strict';

  // Checkout endpoint. For testing this points at the standalone checkout Worker's
  // absolute URL; for production (Worker routed to the site domain) set to '/api/create-checkout'.
  var CHECKOUT_URL = 'https://goodshepherd-checkout.patrick-2ae.workers.dev';

  // Display catalog — must match the server CATALOG in the checkout Worker.
  var CATALOG = [
    { group: 'Family Packs', items: [
      { sku: 'family-pack-1', name: 'Family Pack #1', desc: 'Serves 4–5 · 2 lbs meat, two sides, bread & sauce', price: 5499 },
      { sku: 'family-pack-2', name: 'Family Pack #2', desc: 'Serves 6–8 · up to 2 meats, three sides, bread & sauce', price: 8999 },
      { sku: 'family-pack-3', name: 'Family Pack #3', desc: 'Serves 10–12 · up to 3 meats, three sides, bread & sauce', price: 13999 },
    ]},
    { group: 'Meats (per lb)', items: [
      { sku: 'brisket', name: 'Smoked Beef Brisket', desc: 'Signature · per lb', price: 2799 },
      { sku: 'pulled-pork', name: 'Pulled Pork', desc: 'Per lb', price: 1799 },
      { sku: 'sausage', name: 'Smoked Sausage', desc: 'Per lb', price: 1499 },
      { sku: 'burnt-ends', name: 'Pork Belly Burnt Ends', desc: 'Per lb', price: 2699 },
    ]},
    { group: 'Smoked Chicken', items: [
      { sku: 'chicken-qtr', name: 'Smoked Chicken — Quarter', desc: '', price: 899 },
      { sku: 'chicken-half', name: 'Smoked Chicken — Half', desc: '', price: 1599 },
      { sku: 'chicken-whole', name: 'Smoked Chicken — Whole', desc: '', price: 2799 },
    ]},
    { group: 'Ribs', items: [
      { sku: 'ribs-half', name: 'Smoked Pork Ribs — Half Rack', desc: '', price: 1699 },
      { sku: 'ribs-full', name: 'Smoked Pork Ribs — Full Rack', desc: '', price: 2999 },
    ]},
    { group: 'Sides', items: [
      { sku: 'beans-pint', name: 'Cowboy Beans — Pint', desc: 'Signature side', price: 899 },
      { sku: 'beans-quart', name: 'Cowboy Beans — Quart', desc: 'Signature side', price: 1599 },
      { sku: 'rice-pint', name: 'Road-House Rice — Pint', desc: 'Signature side', price: 899 },
      { sku: 'rice-quart', name: 'Road-House Rice — Quart', desc: 'Signature side', price: 1599 },
      { sku: 'potato-salad-pint', name: 'Marry Me Potato Salad — Pint', desc: 'Signature side', price: 899 },
      { sku: 'potato-salad-quart', name: 'Marry Me Potato Salad — Quart', desc: 'Signature side', price: 1599 },
      { sku: 'slaw-pint', name: 'Marry Me Coleslaw — Pint', desc: 'Signature side', price: 899 },
      { sku: 'slaw-quart', name: 'Marry Me Coleslaw — Quart', desc: 'Signature side', price: 1599 },
    ]},
    { group: 'Appetizers (per dozen)', items: [
      { sku: 'poppers', name: "Papa Pat's Jalapeño Poppers", desc: 'Bacon-wrapped, cream cheese · per dozen', price: 2099 },
      { sku: 'stuffed-mushrooms', name: 'Stuffed Mushrooms w/ Pulled Pork', desc: 'Per dozen', price: 2499 },
    ]},
    { group: 'Dessert', items: [
      { sku: 'banana-pudding', name: 'Banana Pudding', desc: 'Signature dessert · per cup', price: 499 },
    ]},
  ];

  var cart = {}; // sku -> qty

  function money(cents) {
    return '$' + (cents / 100).toFixed(2);
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function renderProducts() {
    var root = document.getElementById('cart-products');
    if (!root) return;
    root.innerHTML = '';
    CATALOG.forEach(function (section) {
      var grp = el('div', 'cart-group');
      grp.appendChild(el('h4', 'cart-group-title', section.group));
      section.items.forEach(function (item) {
        var row = el('div', 'cart-row');
        row.setAttribute('data-sku', item.sku);

        var info = el('div', 'cart-row-info');
        info.appendChild(el('span', 'cart-row-name', item.name));
        if (item.desc) info.appendChild(el('span', 'cart-row-desc', item.desc));
        row.appendChild(info);

        row.appendChild(el('span', 'cart-row-price', money(item.price)));

        var step = el('div', 'qty');
        var minus = el('button', 'qty-btn qty-minus');
        minus.type = 'button';
        minus.setAttribute('aria-label', 'Decrease ' + item.name);
        minus.innerHTML = '&minus;';
        var count = el('span', 'qty-val', '0');
        count.setAttribute('data-qty', item.sku);
        var plus = el('button', 'qty-btn qty-plus');
        plus.type = 'button';
        plus.setAttribute('aria-label', 'Increase ' + item.name);
        plus.innerHTML = '+';

        minus.addEventListener('click', function () { changeQty(item.sku, -1); });
        plus.addEventListener('click', function () { changeQty(item.sku, 1); });

        step.appendChild(minus);
        step.appendChild(count);
        step.appendChild(plus);
        row.appendChild(step);

        grp.appendChild(row);
      });
      root.appendChild(grp);
    });
  }

  function changeQty(sku, delta) {
    var next = (cart[sku] || 0) + delta;
    if (next < 0) next = 0;
    if (next > 50) next = 50;
    cart[sku] = next;
    var valEl = document.querySelector('[data-qty="' + sku + '"]');
    if (valEl) valEl.textContent = next;
    var row = document.querySelector('.cart-row[data-sku="' + sku + '"]');
    if (row) row.classList.toggle('in-cart', next > 0);
    renderSummary();
  }

  function renderSummary() {
    var list = document.getElementById('cart-lines');
    var totalEl = document.getElementById('cart-total');
    var summary = document.getElementById('cart-summary');
    var checkoutBtn = document.getElementById('cart-checkout');
    if (!list || !totalEl || !summary) return;

    var items = [];
    var total = 0;
    CATALOG.forEach(function (section) {
      section.items.forEach(function (item) {
        var q = cart[item.sku] || 0;
        if (q > 0) {
          items.push({ item: item, qty: q });
          total += item.price * q;
        }
      });
    });

    list.innerHTML = '';
    if (!items.length) {
      summary.classList.remove('has-items');
      list.appendChild(el('p', 'cart-empty', 'Your order is empty. Add items above.'));
      totalEl.textContent = money(0);
      if (checkoutBtn) checkoutBtn.disabled = true;
      return;
    }

    summary.classList.add('has-items');
    items.forEach(function (entry) {
      var li = el('div', 'cart-line');
      li.appendChild(el('span', 'cart-line-name', entry.qty + ' × ' + entry.item.name));
      li.appendChild(el('span', 'cart-line-price', money(entry.item.price * entry.qty)));
      list.appendChild(li);
    });
    totalEl.textContent = money(total);
    if (checkoutBtn) checkoutBtn.disabled = false;
  }

  function getCatalogItem(sku) {
    for (var i = 0; i < CATALOG.length; i++) {
      for (var j = 0; j < CATALOG[i].items.length; j++) {
        if (CATALOG[i].items[j].sku === sku) return CATALOG[i].items[j];
      }
    }
    return null;
  }

  function showError(msg) {
    var box = document.getElementById('cart-error');
    if (!box) return;
    box.textContent = msg;
    box.style.display = msg ? 'block' : 'none';
  }

  function submit() {
    var checkoutBtn = document.getElementById('cart-checkout');
    var name = (document.getElementById('ff-name') || {}).value || '';
    var contact = (document.getElementById('ff-contact') || {}).value || '';
    var method = (document.getElementById('ff-method') || {}).value || '';
    var when = (document.getElementById('ff-when') || {}).value || '';
    var notes = (document.getElementById('ff-notes') || {}).value || '';

    showError('');
    if (!name.trim()) { showError('Please enter your name.'); return; }
    if (!contact.trim()) { showError('Please enter a phone number or email.'); return; }

    var items = [];
    Object.keys(cart).forEach(function (sku) {
      if (cart[sku] > 0) items.push({ sku: sku, quantity: cart[sku] });
    });
    if (!items.length) { showError('Your cart is empty.'); return; }

    if (checkoutBtn) { checkoutBtn.disabled = true; checkoutBtn.textContent = 'Preparing payment…'; }

    fetch(CHECKOUT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items,
        fulfillment: { name: name, contact: contact, method: method, when: when, notes: notes },
      }),
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (r) {
        if (r.ok && r.data && r.data.url) {
          window.location.href = r.data.url;
          return;
        }
        if (checkoutBtn) { checkoutBtn.disabled = false; checkoutBtn.textContent = 'Proceed to Payment'; }
        showError((r.data && r.data.error) || 'Something went wrong. Please try again or call us.');
      })
      .catch(function () {
        if (checkoutBtn) { checkoutBtn.disabled = false; checkoutBtn.textContent = 'Proceed to Payment'; }
        showError('Network error. Please check your connection and try again.');
      });
  }

  function init() {
    renderProducts();
    renderSummary();
    var checkoutBtn = document.getElementById('cart-checkout');
    if (checkoutBtn) checkoutBtn.addEventListener('click', submit);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

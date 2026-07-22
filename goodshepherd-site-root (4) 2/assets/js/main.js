/* Good Shepherd Smokehouse — main.js */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- Theme toggle ---------- */
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var theme = prefersDark ? 'dark' : 'light';
  root.setAttribute('data-theme', theme);

  function setToggleIcon(t) {
    var btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;
    if (t === 'dark') {
      btn.setAttribute('aria-label', 'Switch to light mode');
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    } else {
      btn.setAttribute('aria-label', 'Switch to dark mode');
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
    }
  }
  setToggleIcon(theme);

  document.querySelector('[data-theme-toggle]').addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    setToggleIcon(theme);
  });

  /* ---------- Header scroll state ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (window.scrollY > 8) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile nav ---------- */
  var navToggle = document.getElementById('navToggle');
  var mobileNav = document.getElementById('mobileNav');
  var mobileClose = document.getElementById('mobileClose');
  function openNav() {
    mobileNav.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeNav() {
    mobileNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  if (navToggle) navToggle.addEventListener('click', openNav);
  if (mobileClose) mobileClose.addEventListener('click', closeNav);
  document.querySelectorAll('[data-mobile-link]').forEach(function (a) {
    a.addEventListener('click', closeNav);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileNav.classList.contains('open')) closeNav();
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Menu tabs ---------- */
  var tabBtns = document.querySelectorAll('.tab[data-tab]');
  var panels = document.querySelectorAll('.tab-panel[data-panel]');
  function activateTab(name) {
    tabBtns.forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-panel') === name);
    });
  }
  tabBtns.forEach(function (b) {
    b.addEventListener('click', function () { activateTab(b.getAttribute('data-tab')); });
  });
  document.querySelectorAll('[data-tab-link]').forEach(function (a) {
    a.addEventListener('click', function () {
      activateTab(a.getAttribute('data-tab-link'));
    });
  });
  if (location.hash === '#catering' || location.hash === '#takeout') {
    activateTab(location.hash.slice(1));
  }
  window.addEventListener('hashchange', function () {
    if (location.hash === '#catering' || location.hash === '#takeout') {
      activateTab(location.hash.slice(1));
    }
  });

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Inquiry form (mailto) ---------- */
  var form = document.getElementById('inquiryForm');
  var success = document.getElementById('formSuccess');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var get = function (name) {
        var el = form.elements[name];
        return el && el.value ? el.value.trim() : '';
      };
      var name = get('name');
      var contact = get('contact');
      if (!name) { form.elements['name'].focus(); return; }
      if (!contact) { form.elements['contact'].focus(); return; }

      var lines = [
        'Name: ' + name,
        'Phone/Email: ' + contact,
        'Order Type: ' + (get('event') || '\u2014'),
        'Date Needed: ' + (get('date') || '\u2014'),
        'Guest Count: ' + (get('guests') || '\u2014'),
        'Package Interest: ' + (get('package') || '\u2014'),
        '',
        'Details:',
        get('message') || '(none)',
        '',
        '\u2014 Sent from goodshepherdsmokehouse.net'
      ];
      var subject = 'Pre-Order / Catering Request \u2014 ' + name;
      var mailto = 'mailto:info@goodshepherdsmokehouse.net'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(lines.join('\n'));
      if (success) {
        success.classList.add('show');
        success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      window.location.href = mailto;
      form.reset();
    });
  }
})();

// ============================================================
// Grace Bible Mission — Main JavaScript
// ============================================================
// This file handles:
//   1. Main menu (end of this file)
//   2. Scroll-reveal animations (gentle fade-in on scroll)
//   3. Active nav link highlighting
// ============================================================

document.addEventListener('DOMContentLoaded', function () {

  // ── Navbar: add a shadow once the page is scrolled ───────
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    const onScroll = function () { navbar.classList.toggle('scrolled', window.scrollY > 12); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ── 2. Scroll-reveal animations ────────────────────────────
  // Adds a class 'revealed' when elements enter the viewport.
  // CSS uses this for gentle fade-in (see below).
  // Elements to animate: add class 'reveal' in HTML.
  const revealEls = document.querySelectorAll('.reveal');

  if (revealEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    // Fallback: just show everything if IntersectionObserver not supported
    revealEls.forEach(function (el) { el.classList.add('revealed'); });
  }

});


/* ── Reveal animation CSS (injected via JS to keep HTML clean) ─ */
(function () {
  const style = document.createElement('style');
  style.textContent = `
    .reveal {
      opacity: 0;
      transform: translateY(24px);
      transition: opacity 0.7s cubic-bezier(.2,.7,.2,1), transform 0.7s cubic-bezier(.2,.7,.2,1);
      transition-delay: var(--delay, 0ms);
    }
    .reveal.revealed {
      opacity: 1;
      transform: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .reveal { opacity: 1; transform: none; transition: none; }
    }
  `;
  document.head.appendChild(style);
})();

/* ── Main menu (same code on the church, hymns and Daily Grace sites) ── */
(function () {
  'use strict';
  function start() {
    var btns = Array.prototype.slice.call(document.querySelectorAll('.gm-btn'));
    var toggle = document.querySelector('.gm-toggle'), sheet = document.querySelector('.gm-sheet');
    function set(b, on) { b.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    function isOpen(b) { return b.getAttribute('aria-expanded') === 'true'; }
    function only(b) { btns.forEach(function (x) { set(x, x === b); }); }
    function setSheet(on) { if (toggle && sheet) { set(toggle, on); sheet.hidden = !on; } }

    btns.forEach(function (b) {
      var group = b.parentNode, timer, byHover = false;
      // A mouse opens a group by pointing at it; touch and keyboard use the button.
      group.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(timer); if (!isOpen(b)) { byHover = true; only(b); }
      });
      group.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'mouse') timer = setTimeout(function () { set(b, false); }, 180);
      });
      b.addEventListener('click', function () {
        // The click that follows pointing must not close what pointing just opened.
        if (byHover && isOpen(b)) { byHover = false; return; }
        byHover = false; only(isOpen(b) ? null : b);
      });
      group.addEventListener('focusout', function (e) { if (e.relatedTarget && !group.contains(e.relatedTarget)) set(b, false); });
    });

    if (toggle && sheet) {
      toggle.addEventListener('click', function () { setSheet(!isOpen(toggle)); });
      sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setSheet(false); });
    }
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.gm-group')) only(null);
      if (!e.target.closest('.gm-sheet, .gm-toggle')) setSheet(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      btns.forEach(function (b) { if (isOpen(b)) { set(b, false); if (b.parentNode.contains(document.activeElement)) b.focus(); } });
      if (toggle && isOpen(toggle)) { setSheet(false); toggle.focus(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

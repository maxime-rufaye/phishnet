/*
 * Phish Net — shared code for every page: header/footer, saved progress,
 * badges and small helpers.
 *
 * All progress is kept in this browser's localStorage under keys that start
 * with "phishnet:". Nothing is sent to a server, and no password typed into
 * the simulator is ever stored (see simulator.js).
 */
(function () {
  'use strict';

  var PREFIX = 'phishnet:';

  var store = {
    get: function (key, fallback) {
      try {
        var v = localStorage.getItem(PREFIX + key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
    },
    clearAll: function () {
      Object.keys(localStorage).filter(function (k) { return k.indexOf(PREFIX) === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
    }
  };

  /** Escape text before putting it into HTML (stops script injection in community posts). */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3800);
  }

  // ---------------------------------------------------------------------------
  // Badges
  // ---------------------------------------------------------------------------
  var BADGES = [
    { id: 'sharp-eye', icon: '🔎', name: 'Sharp Eye', how: 'Find all 5 red flags on the home page' },
    { id: 'first-lesson', icon: '📘', name: 'First Lesson', how: 'Finish any lesson' },
    { id: 'scholar', icon: '🎓', name: 'Scholar', how: 'Finish all 8 lessons' },
    { id: 'quiz-pass', icon: '✅', name: 'Quiz Pass', how: 'Score 8 or more on the quiz' },
    { id: 'quiz-ace', icon: '🏆', name: 'Quiz Ace', how: 'Score 10 out of 10' },
    { id: 'lab-tech', icon: '🧪', name: 'Lab Tech', how: 'Use all three checkers' },
    { id: 'inbox-defender', icon: '🛡️', name: 'Inbox Defender', how: 'Get all 6 simulator emails right' },
    { id: 'no-bait', icon: '🐟', name: 'Didn\'t Take the Bait', how: 'Finish the simulator without typing into a fake login' },
    { id: 'helper', icon: '🤝', name: 'Community Helper', how: 'Post a report or answer a question' }
  ];

  function earned() { return store.get('badges', {}); }

  function award(id) {
    var b = earned();
    if (b[id]) return false;
    b[id] = new Date().toISOString();
    store.set('badges', b);
    var badge = BADGES.filter(function (x) { return x.id === id; })[0];
    if (badge) toast('Badge earned: ' + badge.icon + ' ' + badge.name);
    return true;
  }

  function renderBadges(el) {
    var b = earned();
    el.innerHTML = BADGES.map(function (x) {
      return '<div class="badge' + (b[x.id] ? ' earned' : '') + '" title="' + esc(b[x.id] ? 'Earned: ' + x.how : x.how) + '">' +
        '<span class="ico" aria-hidden="true">' + x.icon + '</span>' +
        '<span class="name">' + esc(x.name) + '</span>' +
        '<span class="how">' + (b[x.id] ? 'Earned' : esc(x.how)) + '</span></div>';
    }).join('');
  }

  // ---------------------------------------------------------------------------
  // Profile (a display name only; no real accounts in this version)
  // ---------------------------------------------------------------------------
  function userName() { return store.get('name', ''); }

  // In-page dialog (window.prompt/confirm are blocked when the site is embedded)
  function dialog(opts, done) {
    var wrap = document.createElement('div');
    wrap.className = 'pn-dialog';
    wrap.innerHTML = '<div class="pn-box" role="dialog" aria-modal="true">' +
      '<p>' + esc(opts.text) + '</p>' +
      (opts.input ? '<input type="text" maxlength="30" class="pn-in">' : '') +
      '<div class="row" style="margin-top:12px;justify-content:flex-end">' +
      '<button class="btn ghost sm pn-no">Cancel</button><button class="btn sm pn-yes">' + esc(opts.ok || 'OK') + '</button></div></div>';
    document.body.appendChild(wrap);
    var inp = wrap.querySelector('.pn-in');
    if (inp) { inp.value = opts.value || ''; inp.focus(); } else wrap.querySelector('.pn-yes').focus();
    function close(ok) { var v = inp ? inp.value : true; wrap.remove(); done(ok ? v : null); }
    wrap.querySelector('.pn-yes').onclick = function () { close(true); };
    wrap.querySelector('.pn-no').onclick = function () { close(false); };
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close(false);
      if (e.key === 'Enter') { e.preventDefault(); close(true); }
    });
  }

  function askName(cb) {
    dialog({ text: 'What name should Phish Net show on the leaderboard and community posts?', input: true, value: userName(), ok: 'Save' }, function (n) {
      if (n !== null) {
        n = String(n).trim().slice(0, 30);
        store.set('name', n);
        renderHeader();
      }
      if (cb) cb(userName());
    });
  }

  // ---------------------------------------------------------------------------
  // Header and footer
  // ---------------------------------------------------------------------------
  var PAGES = [
    { id: 'home', href: 'index.html', label: 'Home' },
    { id: 'learn', href: 'learn.html', label: 'Learn' },
    { id: 'quiz', href: 'quiz.html', label: 'Quiz' },
    { id: 'lab', href: 'lab.html', label: 'Testing Lab' },
    { id: 'simulator', href: 'simulator.html', label: 'Simulator' },
    { id: 'community', href: 'community.html', label: 'Community' }
  ];

  var LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="M5.5 12.5c2.5-3.5 7.5-4 10.5-.5-3 3.5-8 3-10.5.5z" fill="currentColor"/><path d="M16 12l3-2.2v4.4z" fill="currentColor"/></svg>';

  function renderHeader() {
    var el = document.getElementById('site-header');
    if (!el) return;
    var page = document.body.getAttribute('data-page');
    var name = userName();
    el.innerHTML = '<header class="site-header"><div class="wrap">' +
      '<a class="logo" href="index.html">' + LOGO + '<span>Phish Net</span></a>' +
      '<nav class="nav" aria-label="Main">' + PAGES.map(function (p) {
        return '<a href="' + p.href + '"' + (p.id === page ? ' class="active" aria-current="page"' : '') + '>' + p.label + '</a>';
      }).join('') + '</nav>' +
      '<div class="user-chip">' + (name ? esc(name) : 'Guest') +
      ' · <button id="change-name">' + (name ? 'change' : 'set name') + '</button></div>' +
      '</div></header>';
    document.getElementById('change-name').onclick = function () { askName(); };
  }

  function renderFooter() {
    var el = document.getElementById('site-footer');
    if (!el) return;
    el.innerHTML = '<footer class="site-footer"><div class="wrap row">' +
      '<span>Phish Net · CSIT 460 project. Results are guidance, not a guarantee.</span>' +
      '<span class="spacer"></span>' +
      '<span>Progress is saved in this browser only · <button id="reset-all">Reset</button></span>' +
      '</div></footer>';
    document.getElementById('reset-all').onclick = function () {
      dialog({ text: 'Erase all Phish Net progress, badges, scores and posts saved in this browser?', ok: 'Erase' }, function (ok) {
        if (ok) { store.clearAll(); location.reload(); }
      });
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHeader();
    renderFooter();
  });

  window.PN = {
    store: store, esc: esc, $: $, $all: $all, toast: toast,
    BADGES: BADGES, award: award, earned: earned, renderBadges: renderBadges,
    userName: userName, askName: askName
  };
})();

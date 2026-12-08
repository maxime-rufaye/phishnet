/* Phish Net — quiz with instant feedback and a local leaderboard. */
(function () {
  'use strict';
  var $ = PN.$, esc = PN.esc;
  var Q = window.PHISHNET_QUIZ;
  var state = { i: 0, score: 0, answered: false };

  function start() { state = { i: 0, score: 0, answered: false }; renderQuestion(); }

  function renderQuestion() {
    var item = Q[state.i];
    $('#quiz').innerHTML =
      '<div class="row small muted"><span>Question ' + (state.i + 1) + ' of ' + Q.length + '</span><span class="spacer"></span><span>Score ' + state.score + '</span></div>' +
      '<div class="bar" style="margin:8px 0 24px"><span style="width:' + (state.i / Q.length * 100) + '%"></span></div>' +
      '<h2>' + esc(item.q) + '</h2>' +
      item.choices.map(function (c, k) { return '<button class="choice" data-k="' + k + '">' + esc(c) + '</button>'; }).join('') +
      '<div id="fb"></div>';
    PN.$all('#quiz .choice').forEach(function (b) { b.onclick = function () { answer(+b.getAttribute('data-k')); }; });
  }

  function answer(k) {
    if (state.answered) return;
    state.answered = true;
    var item = Q[state.i], right = k === item.answer;
    if (right) state.score++;
    PN.$all('#quiz .choice').forEach(function (b) {
      var bk = +b.getAttribute('data-k');
      b.disabled = true;
      if (bk === item.answer) b.classList.add('right');
      else if (bk === k) b.classList.add('wrong');
    });
    $('#fb').innerHTML = '<div class="feedback"><strong>' + (right ? 'Correct.' : 'Not quite.') + '</strong> ' + esc(item.why) + '</div>' +
      '<div class="row" style="margin-top:14px"><span class="spacer"></span><button class="btn" id="next">' + (state.i === Q.length - 1 ? 'See my score' : 'Next question →') + '</button></div>';
    $('#next').onclick = function () {
      state.answered = false;
      if (state.i < Q.length - 1) { state.i++; renderQuestion(); } else finish();
    };
    $('#next').focus();
  }

  function finish() {
    var s = state.score;
    var best = PN.store.get('quizBest', null);
    if (best == null || s > best) PN.store.set('quizBest', s);
    if (s >= 8) PN.award('quiz-pass');
    if (s === Q.length) PN.award('quiz-ace');
    var msg = s === 10 ? 'Perfect score. You know your phish.' : s >= 8 ? 'Great job. You spotted most of the tricks.' : s >= 5 ? 'Good start. The lessons cover the ones you missed.' : 'Worth another look at the lessons, then try again.';
    $('#quiz').innerHTML = '<h2>You scored ' + s + ' / ' + Q.length + '</h2><p>' + msg + '</p>' +
      '<div class="row"><button class="btn" id="save">Save to leaderboard</button><button class="btn ghost" id="again">Try again</button><a class="btn ghost" href="learn.html">Review lessons</a></div>';
    $('#again').onclick = start;
    $('#save').onclick = function () {
      var save = function (name) {
        if (!name) return;
        var board = PN.store.get('leaderboard', []);
        board.push({ name: name, score: s, date: new Date().toISOString() });
        board.sort(function (a, b) { return b.score - a.score || a.date.localeCompare(b.date); });
        PN.store.set('leaderboard', board.slice(0, 50));
        $('#save').disabled = true; $('#save').textContent = 'Saved';
        renderBoard();
      };
      if (PN.userName()) save(PN.userName()); else PN.askName(save);
    };
  }

  function renderBoard() {
    var board = PN.store.get('leaderboard', []);
    // Keep each person's best score only.
    var seen = {}, top = [];
    board.forEach(function (e) { if (!seen[e.name]) { seen[e.name] = 1; top.push(e); } });
    $('#board').innerHTML = top.length ? '<ol>' + top.slice(0, 10).map(function (e) {
      return '<li><div class="row"><span>' + esc(e.name) + '</span><span class="spacer"></span><strong>' + e.score + ' / 10</strong></div></li>';
    }).join('') + '</ol>' : '<p class="muted">No scores yet. Be the first.</p>';
  }

  document.addEventListener('DOMContentLoaded', function () { start(); renderBoard(); });
})();

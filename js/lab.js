/* Phish Net — Testing Lab page: wires the three checkers to the form. */
(function () {
  'use strict';
  var $ = PN.$, $all = PN.$all, esc = PN.esc, C = window.PhishNetCheckers;
  var tab = 'link';

  // Example inputs. Phishing-style examples use reserved/test domains or obvious fakes.
  var EXAMPLES = {
    link: [
      ['Real Microsoft login', 'https://login.microsoftonline.com/common/oauth2/authorize'],
      ['Brand in the wrong place', 'http://paypal.com.secure-login.info/webscr'],
      ['Misspelled brand', 'https://goggle.com'],
      ['https fake', 'https://docusign-mail.review/view'],
      ['IP address + @ trick', 'https://www.bank.com@198.51.100.7/login'],
      ['Real site on http', 'http://www.wikipedia.org']
    ],
    text: [
      ['Normal login code', 'Your Chase verification code is 482913. Don\'t share it with anyone. Chase will never call you for this code.'],
      ['Normal delivery', 'UPS: Your package 1Z999AA10123456784 is out for delivery today. Track at https://www.ups.com/track?tracknum=1Z999AA10123456784'],
      ['"New number" scam', 'Hi Mum, this is my new number, I dropped my phone. Can you send me $200 for a bill today? I\'ll pay you back'],
      ['Toll scam', 'E-ZPass: You have an unpaid toll balance of $4.35. Pay within 24 hours to avoid a late fee: https://ezpass-toll-pay.top/pay'],
      ['Code theft', 'This is Google support. We sent you a code, please reply with the 6-digit code to verify your account.']
    ],
    headers: [
      ['Forged sender', 'Return-Path: <x9a2@bulk-sender.xyz>\nReceived: from unknown (HELO bulk-sender.xyz) (198.51.100.23)\nAuthentication-Results: mx.google.com;\n       spf=fail smtp.mailfrom=bulk-sender.xyz;\n       dkim=none;\n       dmarc=fail (p=NONE) header.from=paypal.com\nFrom: "PayPal Service" <service@paypal.com>\nReply-To: paypal.resolution.center@gmail.com\nTo: you@example.org\nSubject: URGENT: Your account has been limited'],
      ['Lookalike domain that passes', 'Return-Path: <info@micros0ft-security.com>\nAuthentication-Results: mx.example.net;\n       spf=pass smtp.mailfrom=micros0ft-security.com;\n       dkim=pass header.d=micros0ft-security.com;\n       dmarc=pass header.from=micros0ft-security.com\nDKIM-Signature: v=1; d=micros0ft-security.com; s=k1;\nFrom: Microsoft Account Team <info@micros0ft-security.com>\nSubject: Unusual sign-in activity'],
      ['Normal email', 'Return-Path: <bounce@mail.examplebank.com>\nAuthentication-Results: mx.google.com;\n       dkim=pass header.i=@examplebank.com;\n       spf=pass smtp.mailfrom=mail.examplebank.com;\n       dmarc=pass (p=REJECT) header.from=examplebank.com\nDKIM-Signature: v=1; a=rsa-sha256; d=examplebank.com; s=s1;\nFrom: Example Bank <alerts@examplebank.com>\nTo: you@example.org\nSubject: Your monthly statement is ready']
    ]
  };

  function input() { return $('#in-' + tab); }

  function setTab(t) {
    tab = t;
    $all('.tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === t)); });
    $all('[data-panel]').forEach(function (p) { p.classList.toggle('hidden', p.getAttribute('data-panel') !== t); });
    $('#examples').innerHTML = EXAMPLES[t].map(function (e, i) { return '<button class="btn ghost sm" data-i="' + i + '">' + esc(e[0]) + '</button>'; }).join('');
    $all('#examples button').forEach(function (b) {
      b.onclick = function () { input().value = EXAMPLES[t][+b.getAttribute('data-i')][1]; run(); };
    });
  }

  function run() {
    var fn = { link: C.checkLink, text: C.checkText, headers: C.checkHeaders }[tab];
    var r = fn(input().value);
    if (r.error) {
      $('#result').innerHTML = '<p class="muted">' + esc(r.error) + '</p>';
      return;
    }
    var used = PN.store.get('checkersUsed', {});
    used[tab] = true;
    PN.store.set('checkersUsed', used);
    if (Object.keys(used).length === 3) PN.award('lab-tech');
    render(r);
  }

    var COLOR = { high: 'var(--high)', medium: 'var(--medium)', low: 'var(--low)' };

  function render(r) {
    var lv = r.verdict.level;
    var pct = Math.min(100, Math.round(r.score / 80 * 100));
    var html = '<div class="verdict ' + lv + '">' +
      '<div class="v-title">' + esc(r.verdict.label) + '</div>' +
      '<div class="meter" aria-hidden="true"><span style="width:' + pct + '%;background:' + COLOR[lv] + '"></span></div>' +
      '<div class="small muted">' + r.score + ' points</div></div>';

    if (r.summary) {
      var s = r.summary;
      html += '<div style="margin-top:28px"><h3>What the headers say</h3><table class="data">' +
        row('From', s.displayName ? s.displayName + ' <' + s.from + '>' : s.from) + row('Reply-To', s.replyTo || 'Same as From') +
        row('Bounce address', s.returnPath || 'Not shown') + row('SPF', s.spf || 'Not found') + row('DKIM', s.dkim || 'Not found') + row('DMARC', s.dmarc || 'Not found') +
        '</table></div>';
    }

    html += '<div style="margin-top:28px"><h3>' + (r.findings.length ? 'Warning signs' : 'No warning signs found') + '</h3><ul class="findings">' +
      r.findings.map(function (f) {
        return '<li><span class="pts">+' + f.points + '</span><div><strong>' + esc(f.title) + '</strong><div class="small muted">' + esc(f.detail) + '</div></div></li>';
      }).join('') +
      r.notes.map(function (n) { return '<li><span class="pts note">note</span><div class="small">' + esc(n) + '</div></li>'; }).join('') +
      '</ul></div>';

    if (r.links && r.links.length) {
      html += '<div style="margin-top:28px"><h3>Links in the message</h3><ul class="findings">' + r.links.map(function (l) {
        return '<li><span class="pill ' + l.verdict.level + '">' + l.score + '</span><div class="mono small" style="word-break:break-all">' + esc(l.link) + '</div></li>';
      }).join('') + '</ul></div>';
    }
    $('#result').innerHTML = html;
  }

  function row(k, v) { return '<tr><th>' + esc(k) + '</th><td class="mono" style="word-break:break-all">' + esc(v) + '</td></tr>'; }

  document.addEventListener('DOMContentLoaded', function () {
    $all('.tabs [role=tab]').forEach(function (b) { b.onclick = function () { setTab(b.getAttribute('data-tab')); history.replaceState(null, '', '#' + b.getAttribute('data-tab')); }; });
    $('#run').onclick = run;
    $('#clear').onclick = function () { input().value = ''; input().focus(); };
    $('#in-link').addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    var fromHash = function () { var h = location.hash.replace('#', ''); setTab(EXAMPLES[h] ? h : 'link'); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  });
})();

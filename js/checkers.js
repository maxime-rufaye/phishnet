/*
 * Phish Net — checking tools (link, text message, email header).
 *
 * Every checker is points-based: each warning sign adds points, and the total
 * picks one of three verdicts. Nothing here ever opens, fetches or visits the
 * link being checked; it only reads the text.
 *
 * Works in the browser (window.PhishNetCheckers) and in Node (module.exports),
 * so the same rules are used on the site and in tests/checkers.test.js.
 *
 * Changes from the prototype described in the progress report:
 *   1. Brand names match only as whole words ("ups" no longer matches "groups").
 *   2. Each brand lists the real domains it owns (e.g. login.microsoftonline.com).
 *   3. More brands, including DocuSign, Dropbox and LinkedIn.
 *   4. One-letter misspellings and number-for-letter swaps of brand names are caught.
 *   5. Text checker: a "new number" family-scam rule, and code/delivery texts are
 *      only flagged when they also ask you to do something risky.
 *   6. http adds only a few points and cannot cause a warning by itself; https is
 *      never treated as a sign of safety.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PhishNetCheckers = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Verdicts
  // ---------------------------------------------------------------------------
  var THRESHOLDS = { likely: 40, careful: 15 };

  function verdictFor(score) {
    if (score >= THRESHOLDS.likely) return { level: 'high', label: 'Likely phishing' };
    if (score >= THRESHOLDS.careful) return { level: 'medium', label: 'Be careful' };
    return { level: 'low', label: 'No obvious warning signs' };
  }

  // ---------------------------------------------------------------------------
  // Brand list: name, words that identify it, and the domains it really owns.
  // A domain "belongs" to a brand if it equals one of these or is a subdomain.
  // ---------------------------------------------------------------------------
  var BRANDS = [
    { name: 'PayPal', words: ['paypal'], domains: ['paypal.com', 'paypal.me', 'paypalobjects.com', 'paypal-community.com'] },
    { name: 'Microsoft', words: ['microsoft', 'office365', 'outlook', 'onedrive', 'sharepoint', 'hotmail'],
      domains: ['microsoft.com', 'microsoftonline.com', 'live.com', 'outlook.com', 'hotmail.com', 'office.com', 'office.net',
        'office365.com', 'microsoft365.com', 'sharepoint.com', 'onedrive.com', 'azure.com', 'windows.net', 'windows.com',
        'bing.com', 'msn.com', 'xbox.com', 'skype.com', 'microsoftedge.com', 'msft.net', 'aka.ms'] },
    { name: 'Apple', words: ['apple', 'icloud', 'itunes'], domains: ['apple.com', 'icloud.com', 'me.com', 'mac.com', 'itunes.com', 'apple.co'] },
    { name: 'Google', words: ['google', 'gmail', 'youtube'],
      domains: ['google.com', 'gmail.com', 'youtube.com', 'youtu.be', 'googleusercontent.com', 'gstatic.com', 'googleapis.com',
        'withgoogle.com', 'google.co.uk', 'google.ca', 'google.co.in', 'google.com.au', 'google.de', 'google.fr', 'blogger.com', 'g.co'] },
    { name: 'Amazon', words: ['amazon', 'amzn'],
      domains: ['amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de', 'amazon.fr', 'amazon.in', 'amazon.com.au', 'amazon.co.jp',
        'amazonaws.com', 'amazon.dev', 'primevideo.com', 'a.co', 'amzn.to', 'amzn.com'] },
    { name: 'Netflix', words: ['netflix'], domains: ['netflix.com', 'nflxext.com', 'nflximg.net'] },
    { name: 'Bank of America', words: ['bankofamerica', 'bofa'], domains: ['bankofamerica.com', 'bofa.com', 'mbna.com'] },
    { name: 'Chase', words: ['chase', 'jpmorgan'], domains: ['chase.com', 'jpmorganchase.com', 'jpmorgan.com'] },
    { name: 'Wells Fargo', words: ['wellsfargo'], domains: ['wellsfargo.com', 'wf.com'] },
    { name: 'USPS', words: ['usps'], domains: ['usps.com', 'usps.gov'] },
    { name: 'UPS', words: ['ups'], domains: ['ups.com'] },
    { name: 'FedEx', words: ['fedex'], domains: ['fedex.com'] },
    { name: 'DHL', words: ['dhl'], domains: ['dhl.com', 'dhl.de'] },
    { name: 'IRS', words: ['irs'], domains: ['irs.gov'] },
    { name: 'Facebook / Meta', words: ['facebook', 'meta', 'instagram', 'whatsapp'],
      domains: ['facebook.com', 'fb.com', 'fb.me', 'meta.com', 'instagram.com', 'whatsapp.com', 'messenger.com'] },
    { name: 'DocuSign', words: ['docusign'], domains: ['docusign.com', 'docusign.net'] },
    { name: 'Dropbox', words: ['dropbox'], domains: ['dropbox.com', 'dropboxusercontent.com', 'db.tt'] },
    { name: 'LinkedIn', words: ['linkedin'], domains: ['linkedin.com', 'lnkd.in', 'licdn.com'] },
    { name: 'Coinbase', words: ['coinbase'], domains: ['coinbase.com'] },
    { name: 'Venmo', words: ['venmo'], domains: ['venmo.com'] },
    { name: 'Zelle', words: ['zelle', 'zellepay'], domains: ['zellepay.com', 'zelle.com'] },
    { name: 'Steam', words: ['steampowered', 'steamcommunity'], domains: ['steampowered.com', 'steamcommunity.com', 'steamgames.com'] },
    { name: 'Adobe', words: ['adobe'], domains: ['adobe.com', 'adobe.io', 'adobelogin.com'] },
    { name: 'eBay', words: ['ebay'], domains: ['ebay.com', 'ebay.co.uk'] },
    { name: 'Walmart', words: ['walmart'], domains: ['walmart.com'] },
    { name: 'Spotify', words: ['spotify'], domains: ['spotify.com', 'spotify.link'] },
    { name: 'AT&T', words: ['att'], domains: ['att.com', 'att.net'] },
    { name: 'Verizon', words: ['verizon'], domains: ['verizon.com', 'verizonwireless.com', 'vzw.com'] },
    { name: 'E-ZPass', words: ['ezpass'], domains: ['e-zpassny.com', 'ezpassnj.com', 'ezpassva.com', 'ezpassmd.com', 'e-zpassiag.com'] }
  ];

  // Endings that are cheap and common in phishing reports.
  var RISKY_TLDS = ['top', 'xyz', 'zip', 'mov', 'click', 'gq', 'tk', 'ml', 'cf', 'ga', 'work', 'rest', 'icu', 'cyou',
    'buzz', 'review', 'loan', 'win', 'bid', 'cam', 'quest', 'sbs', 'lol', 'monster', 'country', 'support'];

  var SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly',
    'shorturl.at', 'rb.gy', 't.ly', 'tiny.cc', 'v.gd', 's.id', 'qrco.de'];

  // Free hosting / site builders: anyone can make a page here, so treat each
  // subdomain as its own site (like a public suffix).
  var FREE_HOSTS = ['web.app', 'firebaseapp.com', 'weebly.com', 'wixsite.com', '000webhostapp.com', 'github.io',
    'netlify.app', 'vercel.app', 'pages.dev', 'blogspot.com', 'glitch.me', 'herokuapp.com', 'repl.co', 'ngrok.io',
    'ngrok-free.app', 'r2.dev', 'workers.dev', 'square.site', 'godaddysites.com', 'webflow.io'];

  // Two-part endings, so that "amazon.co.uk" is read as one registered name.
  var MULTI_SUFFIXES = ['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'co.in', 'com.br',
    'co.nz', 'com.mx', 'co.za', 'com.sg', 'com.cn', 'com.tr', 'co.kr'];

  var SUSPICIOUS_HOST_WORDS = ['login', 'signin', 'verify', 'verification', 'secure', 'account', 'update', 'billing',
    'unlock', 'confirm', 'wallet', 'support', 'recovery', 'suspended', 'alert', 'auth', 'webscr', 'password'];

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------
  function endsWithDomain(host, domain) {
    return host === domain || host.slice(-(domain.length + 1)) === '.' + domain;
  }

  function isIPv4(host) {
    return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  }

  function isIP(host) {
    return isIPv4(host) || /^\[?[0-9a-f:]+\]?$/i.test(host) && host.indexOf(':') !== -1;
  }

  /** Registered domain (e.g. "login.microsoftonline.com" -> "microsoftonline.com"). */
  function registrableDomain(host) {
    if (isIP(host)) return host;
    for (var i = 0; i < FREE_HOSTS.length; i++) {
      var fh = FREE_HOSTS[i];
      if (host !== fh && endsWithDomain(host, fh)) {
        var rest = host.slice(0, -(fh.length + 1)).split('.');
        return rest[rest.length - 1] + '.' + fh;
      }
    }
    var parts = host.split('.');
    if (parts.length <= 2) return host;
    var lastTwo = parts.slice(-2).join('.');
    if (MULTI_SUFFIXES.indexOf(lastTwo) !== -1) return parts.slice(-3).join('.');
    return lastTwo;
  }

  function brandOwning(host) {
    for (var i = 0; i < BRANDS.length; i++) {
      for (var j = 0; j < BRANDS[i].domains.length; j++) {
        if (endsWithDomain(host, BRANDS[i].domains[j])) return BRANDS[i];
      }
    }
    return null;
  }

  function tokens(text) {
    return String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  }

  /** Damerau-Levenshtein distance (optimal string alignment), small strings only. */
  function editDistance(a, b) {
    var d = [];
    for (var i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (var j = 0; j <= b.length; j++) { d[0][j] = j; }
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }

  /** Undo common number-for-letter tricks: paypa1 -> paypal, micros0ft -> microsoft. */
  function normalizeLookalikes(s) {
    return s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a')
      .replace(/5/g, 's').replace(/7/g, 't').replace(/\$/g, 's').replace(/@/g, 'a')
      .replace(/rn/g, 'm').replace(/vv/g, 'w');
  }

  /**
   * Find brands mentioned in a piece of text as whole words.
   * Long brand words (6+ letters) also match when glued to another word
   * ("paypallogin", "mynetflix"); short ones never do, so "ups" is not found
   * in "groups" and "chase" is not found in "purchase".
   */
  function findBrandWords(text) {
    var toks = tokens(text);
    var found = [];
    BRANDS.forEach(function (brand) {
      brand.words.forEach(function (w) {
        toks.forEach(function (t) {
          var kind = null;
          if (t === w) kind = 'exact';
          else if (w.length >= 6 && (t.indexOf(w) === 0 || t.slice(-w.length) === w)) kind = 'glued';
          if (kind && !found.some(function (f) { return f.brand === brand && f.kind === kind; })) {
            found.push({ brand: brand, word: w, token: t, kind: kind });
          }
        });
      });
    });
    return found;
  }

  /** Lookalike spelling of a brand word: one-letter change, or digits for letters. */
  // Ordinary words that happen to be one letter away from a brand word.
  var NOT_LOOKALIKES = ['cloud', 'clouds', 'outlooks', 'amazing', 'googly', 'goggles', 'meta', 'beta', 'zelda'];

  function findLookalike(token) {
    if (token.length < 4 || NOT_LOOKALIKES.indexOf(token) !== -1) return null;
    var norm = normalizeLookalikes(token);
    for (var i = 0; i < BRANDS.length; i++) {
      var words = BRANDS[i].words;
      for (var j = 0; j < words.length; j++) {
        var w = words[j];
        if (token === w) continue;
        if (norm === w) return { brand: BRANDS[i], word: w, token: token, how: 'swaps numbers or letters to look like' };
        // Only words of 6+ letters, so ordinary words ("phase" vs "chase") are not caught.
        if (w.length >= 6 && Math.abs(token.length - w.length) <= 1 && editDistance(token, w) === 1) {
          return { brand: BRANDS[i], word: w, token: token, how: 'is one letter away from' };
        }
      }
    }
    return null;
  }

  function add(findings, points, title, detail) {
    findings.push({ points: points, title: title, detail: detail || '' });
  }

  function total(findings) {
    return findings.reduce(function (s, f) { return s + Math.max(0, f.points); }, 0);
  }

  function result(findings, notes, extra) {
    var score = total(findings);
    var out = { score: score, verdict: verdictFor(score), findings: findings, notes: notes };
    if (extra) for (var k in extra) out[k] = extra[k];
    return out;
  }

  // ---------------------------------------------------------------------------
  // Link checker
  // ---------------------------------------------------------------------------
  function parseLink(input) {
    var raw = String(input || '').trim();
    if (!raw) return null;
    var hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
    var url;
    try { url = new URL(hasScheme ? raw : 'http://' + raw); } catch (e) { return null; }
    return { raw: raw, url: url, hadScheme: hasScheme };
  }

  function checkLink(input) {
    var findings = [];
    var notes = [];
    var parsed = parseLink(input);
    if (!parsed) {
      return { error: 'That does not look like a web address. Try something like https://example.com/login.' };
    }
    var url = parsed.url;
    var scheme = url.protocol.replace(':', '').toLowerCase();

    if (scheme === 'javascript' || scheme === 'data') {
      add(findings, 45, 'Not a normal web link', 'A "' + scheme + ':" link runs code or shows content straight from the link instead of taking you to a website.');
      return result(findings, notes, { host: '', domain: '' });
    }
    if (scheme !== 'http' && scheme !== 'https') {
      return { error: 'Only web links (http or https) can be checked here.' };
    }

    var host = url.hostname.toLowerCase().replace(/\.$/, '');
    var domain = registrableDomain(host);
    var owner = brandOwning(host);
    var rawHostPart = parsed.raw.replace(/^[a-z]+:\/\//i, '').split(/[\/?#]/)[0];

    // --- The @ trick: everything before @ is ignored by the browser.
    if (url.username || url.password || /@/.test(rawHostPart)) {
      add(findings, 30, 'Uses the "@" trick',
        'Your browser ignores everything before the "@". This link really goes to ' + host + ', not to "' + decodeURIComponent(url.username) + '".');
    }

    // --- Raw IP address instead of a name.
    if (isIP(host)) {
      add(findings, 30, 'Uses a number (IP address) instead of a website name',
        'Real companies use their name in links. A bare address like ' + host + ' hides who runs the site.');
    }

    // --- Lookalike characters from other alphabets (shown as xn-- after conversion).
    if (/(^|\.)xn--/.test(host) || /[^\x00-\x7f]/.test(rawHostPart)) {
      add(findings, 35, 'Contains lookalike characters',
        'The address uses letters from another alphabet that can look identical to normal ones (for example a Cyrillic "а" instead of "a").');
    }

    if (owner) {
      notes.push('This address belongs to ' + owner.name + ' (' + domain + '). That makes it the real ' + owner.name +
        ' site, but still type the address yourself if a message pushed you here.');
    } else if (!isIP(host)) {
      // --- Brand name used on a domain the brand does not own.
      var hostLabels = host.split('.');
      var hostBrands = findBrandWords(hostLabels.join(' '));
      var pathBrands = findBrandWords(decodeSafe(url.pathname + ' ' + url.search));
      var brandHit = hostBrands.filter(function (b) { return b.kind === 'exact'; })[0] || hostBrands[0];

      if (brandHit) {
        var inSub = domain !== host && tokens(host.slice(0, -domain.length)).indexOf(brandHit.token) !== -1;
        add(findings, brandHit.kind === 'exact' ? 40 : 25,
          'Uses the ' + brandHit.brand.name + ' name, but ' + domain + ' is not owned by ' + brandHit.brand.name,
          (inSub ? 'The brand name is only in the first part of the address. The part that matters is the end: ' + domain + '. ' : '') +
          'Real ' + brandHit.brand.name + ' sites end in: ' + brandHit.brand.domains.slice(0, 4).join(', ') + '.');
      } else if (pathBrands.length) {
        add(findings, 15, 'Mentions ' + pathBrands[0].brand.name + ' after the website name',
          'The site is ' + domain + ', which is not ' + pathBrands[0].brand.name + '. Putting a brand name in the rest of the link is a common way to look official.');
      }

      // --- One-letter misspellings / digit swaps (goggle.com, paypa1.com, linkedln.com).
      if (!brandHit) {
        var look = null;
        var labelToks = tokens(host.replace(/\.[^.]+$/, '')); // ignore the ending (.com)
        for (var i = 0; i < labelToks.length && !look; i++) look = findLookalike(labelToks[i]);
        if (!look) {
          // Also try each whole label with hyphens removed, e.g. "pay-pal".
          var labels = host.split('.').slice(0, -1);
          for (var k = 0; k < labels.length && !look; k++) {
            var joined = labels[k].replace(/-/g, '');
            if (joined !== labels[k]) {
              look = findLookalike(joined);
              if (!look && findBrandWords(joined).some(function (b) { return b.kind === 'exact'; })) {
                var b0 = findBrandWords(joined)[0];
                look = { brand: b0.brand, word: b0.word, token: labels[k], how: 'splits up the name' };
              }
            }
          }
        }
        if (look) {
          add(findings, 40, 'Looks like a misspelling of ' + look.brand.name,
            '"' + look.token + '" ' + look.how + ' "' + look.word + '". Fake sites register names that are easy to misread.');
        }
      }

      // --- Risky domain endings.
      var tld = host.split('.').pop();
      if (RISKY_TLDS.indexOf(tld) !== -1) {
        add(findings, 15, 'Unusual domain ending (.' + tld + ')',
          'This ending is cheap and shows up often in phishing reports. Most banks and big companies use .com or a country ending.');
      }

      // --- Link shorteners.
      if (SHORTENERS.some(function (s) { return endsWithDomain(host, s); })) {
        add(findings, 15, 'Shortened link hides the real address',
          'You cannot see where ' + host + ' leads until you click it. Use a link expander or ask the sender.');
      }

      // --- Free hosting / site builders.
      var freeHost = FREE_HOSTS.filter(function (fh) { return endsWithDomain(host, fh); })[0];
      if (freeHost) {
        add(findings, 10, 'Hosted on a free website service (' + freeHost + ')',
          'Anyone can create a page here in minutes. Real banks and big brands do not put their login pages on free hosting.');
      }

      // --- Login-style words in the website name.
      var hostToks = tokens(host);
      var sus = SUSPICIOUS_HOST_WORDS.filter(function (w) {
        return hostToks.some(function (t) { return t === w || (w.length >= 5 && t.indexOf(w) !== -1); });
      });
      if (sus.length) {
        add(findings, 10, 'Website name contains "' + sus.slice(0, 3).join('", "') + '"',
          'Words like these are used to make a site sound official. They mean nothing about who runs it.');
      }
    }

    // --- Long or crowded addresses.
    var subCount = isIP(host) ? 0 : Math.max(0, host.split('.').length - domain.split('.').length);
    if (subCount >= 3) {
      add(findings, 10, 'Lots of parts before the real website name',
        'There are ' + subCount + ' extra parts in front of ' + domain + '. Long addresses are used to push the real name out of view.');
    }
    var hyphens = (domain.replace(/xn--/g, '').match(/-/g) || []).length;
    if (!owner && hyphens >= 2) {
      add(findings, 10, 'Website name has many hyphens', domain + ' strings several words together, a common pattern in fake sites.');
    }

    // --- Unusual port.
    if (url.port && url.port !== '80' && url.port !== '443') {
      add(findings, 10, 'Uses an unusual port (:' + url.port + ')', 'Normal websites do not need a port number in the address.');
    }

    // --- http / https: small weight only. Neither one proves anything about honesty.
    if (scheme === 'http' && parsed.hadScheme) {
      add(findings, 5, 'Not encrypted (http)',
        'Anything you type could be read in transit. On its own this is not a sign of phishing; some real sites still use http.');
    }
    if (scheme === 'https') {
      notes.push('The link uses https. That only means the connection is encrypted. Scammers can get https for free, so it does not mean the site is honest.');
    }

    return result(findings, notes, { host: host, domain: domain, owner: owner ? owner.name : null });
  }

  function decodeSafe(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  // ---------------------------------------------------------------------------
  // Text message checker
  // ---------------------------------------------------------------------------
  var URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9-]+\.)+(?:com|net|org|info|top|xyz|io|co|me|ly|gl|link|click|us|app|site|online|live|vip|shop|cc|tk|ml|ga|cf|gq|icu|cyou|buzz|sbs|win|lol|rest|support|review|work)(?:\/[^\s<>"']*)?)/gi;

  function has(text, patterns) {
    for (var i = 0; i < patterns.length; i++) {
      var m = text.match(patterns[i]);
      if (m) return m[0];
    }
    return null;
  }

  function checkText(input) {
    var text = String(input || '').trim();
    if (!text) return { error: 'Paste the text message you want to check.' };
    var lower = text.toLowerCase();
    var findings = [];
    var notes = [];

    // --- Links in the message are run through the link checker.
    var links = (text.match(URL_RE) || []).map(function (l) { return l.replace(/[).,!?]+$/, ''); });
    var linkResults = links.map(function (l) { return { link: l, result: checkLink(l) }; }).filter(function (x) { return !x.result.error; });
    var worst = linkResults.slice().sort(function (a, b) { return b.result.score - a.result.score; })[0];
    var unknownLink = linkResults.some(function (x) { return !x.result.owner; });

    // What is the message asking you to do?
    var askPay = has(lower, [/\b(pay|payment|fee|fine|charge|settle|balance due|owe)\b/]);
    var askUpdate = has(lower, [/\b(update|confirm|verify|re-?enter|provide)\b.{0,30}\b(address|details|information|info|account|payment|card|identity)\b/,
      /\breschedule\b/]);
    var askReplyCode = has(lower, [/\b(send|share|reply|text|tell|give|forward|read)\b[^.?!]{0,40}\b(code|pin|passcode|otp)s?\b/,
      /\b(code|pin|passcode|otp)s?\b[^.?!]{0,20}\b(back to|to me|to us)\b/]);
    var askCall = has(lower, [/\bcall\b[^.?!]{0,25}(\+?\d[\d\s().-]{6,})/]);
    var riskyAction = !!(askPay || askUpdate || askReplyCode || (links.length && unknownLink));

    if (worst) {
      var lv = worst.result.verdict.level;
      if (lv === 'high') add(findings, 40, 'Link looks like phishing', worst.link + ': ' + worst.result.findings.map(function (f) { return f.title; }).join('; ') + '.');
      else if (lv === 'medium') add(findings, 20, 'Link has warning signs', worst.link + ': ' + worst.result.findings.map(function (f) { return f.title; }).join('; ') + '.');
      else if (unknownLink) add(findings, 5, 'Contains a link', 'Texts with links are how most smishing works. Go to the company\'s app or website yourself instead of tapping.');
      else notes.push('The link goes to ' + worst.result.domain + ', which belongs to ' + worst.result.owner + '.');
    }

    // --- Message names a brand, but the link goes somewhere else.
    var brands = findBrandWords(text).filter(function (b) { return b.kind === 'exact'; });
    if (brands.length && linkResults.length) {
      var b = brands[0].brand;
      var mismatch = linkResults.filter(function (x) {
        return !b.domains.some(function (d) { return endsWithDomain(x.result.host, d); });
      })[0];
      if (mismatch && mismatch.result.owner !== b.name) {
        add(findings, 20, 'Claims to be ' + b.name + ', but the link goes to ' + (mismatch.result.domain || mismatch.link),
          'A real ' + b.name + ' message would link to ' + b.domains[0] + '.');
      }
    }

    // --- "New number" family scam.
    var newNumber = has(lower, [/\b(my|this is my|i have a|i got a)\s+new\s+(number|phone|cell|mobile)\b/, /\bnew number\b/,
      /\b(lost|broke|broken|dropped|damaged)\s+(my\s+)?(phone|cell|mobile)\b/, /\bphone (is|got) (broken|lost|stolen)\b/]);
    var family = has(lower, [/\b(mom|mum|mummy|mommy|dad|daddy|mother|father|grandma|grandpa|granny|nana|auntie|aunt|uncle|son|daughter)\b/]);
    var moneyAsk = has(lower, [/\b(send|transfer|wire|lend|borrow|need)\b[^.?!]{0,30}(money|cash|\$|£|€|\d{2,})/, /\b(pay|cover)\b[^.?!]{0,20}\b(bill|rent|invoice)\b/,
      /\bpay (you|u) back\b/, /\bgift ?cards?\b/]);
    if (newNumber) {
      if (family) {
        add(findings, 30, '"New number" family scam pattern', 'Scammers pose as a child or relative who "lost their phone" and then ask for money. Call the old number or ask a question only they would know.');
        if (moneyAsk) add(findings, 20, 'Asks a "relative" for money', 'A money request right after "this is my new number" is the core of this scam.');
      } else {
        add(findings, 15, 'Says this is a new number', 'Check who it is through a number you already have before replying or sending anything.');
        if (moneyAsk) add(findings, 15, 'Asks for money from a new number', 'Do not send money to someone you have not confirmed.');
      }
    }

    // --- One-time codes: normal on their own, dangerous if you are asked to send them.
    var mentionsCode = /\b(code|passcode|otp|pin)\b/.test(lower);
    if (askReplyCode) {
      add(findings, 35, 'Asks you to send or share a code', 'Real companies never ask you to send a one-time code back. Whoever gets it can log in as you.');
    } else if (mentionsCode) {
      notes.push('Mentions a code but does not ask you to share it. Normal login-code texts look like this. Never read a code to anyone who calls or texts you.');
    }

    // --- Deliveries: normal on their own, flagged when they ask for a fee, details, or use an unknown link.
    var delivery = has(lower, [/\b(package|parcel|shipment|delivery|courier|tracking)\b/]);
    if (delivery) {
      if (askPay || askUpdate || (links.length && unknownLink)) {
        add(findings, 15, 'Delivery problem that asks you to act', 'Fake delivery texts ask you to pay a small fee or "update your address" through a link. Track packages in the carrier\'s app or site instead.');
      } else {
        notes.push('Delivery updates are normal on their own. This one does not ask for money or details.');
      }
    }

    // --- Unpaid tolls / fines.
    if (has(lower, [/\b(unpaid|outstanding|overdue)\s+(toll|tolls|balance|fine|invoice|fee)\b/, /\btoll (balance|charges?|violation)\b/, /\b(customs|redelivery|re-delivery)\s+fee\b/])) {
      add(findings, riskyAction ? 20 : 5, 'Unpaid toll, fine or fee', 'Toll and fee texts with a payment link are one of the most common text scams. Check your account on the official site.');
    }

    // --- Urgency and threats.
    var urgency = has(lower, [/\bwithin\s+\d+\s*(hours?|hrs?|minutes?|mins?|days?)\b/, /\b(immediately|urgent|urgently|asap|right away|act now|final (notice|warning)|last chance)\b/,
      /\b(suspended|locked|deactivated|disabled|frozen|terminated|will be (closed|cancelled|canceled|suspended))\b/,
      /\b(legal action|arrest|warrant|lawsuit|penalt(y|ies)|late fee)\b/, /\b(expires?|expiring) (today|soon|tonight)\b/]);
    if (urgency) add(findings, 15, 'Creates urgency or threatens you', '"' + urgency + '" pushes you to act before you think. Real companies give you time.');

    // --- Gift cards, crypto, wire transfers.
    var payMethod = has(lower, [/\bgift ?cards?\b/, /\b(bitcoin|btc|crypto|usdt|ethereum)\b/, /\bwire transfer\b/, /\bwestern union\b/, /\bmoneygram\b/]);
    if (payMethod) add(findings, 25, 'Asks for gift cards, crypto or a wire transfer', '"' + payMethod + '" payments are hard to trace or reverse, so scammers prefer them.');

    // --- Prizes.
    var prize = has(lower, [/\b(you('ve| have)? won|winner|congratulations|claim your (prize|reward|gift)|free (gift|iphone|reward)|you (have been|were|are) selected)\b/]);
    if (prize) add(findings, 20, 'Promises a prize or reward', 'Unexpected prizes are bait to get you to click or pay a "fee".');

    // --- Account problems.
    var acct = has(lower, [/\b(unusual|suspicious|unauthori[sz]ed) (activity|login|sign-?in|charge|transaction)\b/, /\bverify your (account|identity)\b/,
      /\bconfirm your (account|identity|details)\b/, /\bupdate your (payment|billing|card)\b/]);
    if (acct && (links.length || askCall || askReplyCode)) {
      add(findings, 15, 'Account alert that sends you somewhere', 'Instead of using the link or number in the text, open the app or call the number on the back of your card.');
    } else if (acct) {
      notes.push('Mentions account activity without a link. Still check in the official app rather than replying.');
    }

    // --- Callback number with urgency (common in fake fraud alerts).
    if (askCall && urgency) add(findings, 10, 'Pushes you to call a number', 'Call the number on the company\'s website or your card, not one from the message.');

    if (!findings.length && !notes.length) notes.push('Nothing in this message matched a known scam pattern. If it was unexpected, you can still check with the sender another way.');

    return result(findings, notes, { links: linkResults.map(function (x) { return { link: x.link, verdict: x.result.verdict, score: x.result.score }; }) });
  }

  // ---------------------------------------------------------------------------
  // Email header checker
  // ---------------------------------------------------------------------------
  function parseHeaders(raw) {
    var lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
    var headers = [];
    lines.forEach(function (line) {
      if (/^[ \t]/.test(line) && headers.length) {
        headers[headers.length - 1].value += ' ' + line.trim();
      } else {
        var m = line.match(/^([A-Za-z0-9-]+):\s*(.*)$/);
        if (m) headers.push({ name: m[1].toLowerCase(), value: m[2] });
      }
    });
    return headers;
  }

  function getAll(headers, name) {
    return headers.filter(function (h) { return h.name === name; }).map(function (h) { return h.value; });
  }

  function addressOf(value) {
    if (!value) return null;
    var m = value.match(/<([^>]+)>/) || value.match(/([^\s"<>]+@[^\s"<>]+)/);
    if (!m) return null;
    var addr = m[1].trim().toLowerCase();
    var at = addr.lastIndexOf('@');
    return { address: addr, domain: at > -1 ? addr.slice(at + 1).replace(/[>;,\s]+$/, '') : '' };
  }

  function displayNameOf(value) {
    if (!value) return '';
    var m = value.match(/^\s*"?([^"<]*)"?\s*</);
    return m ? m[1].trim() : '';
  }

  function sameOrg(d1, d2) {
    if (!d1 || !d2) return false;
    if (registrableDomain(d1) === registrableDomain(d2)) return true;
    var b1 = brandOwning(d1), b2 = brandOwning(d2);
    return !!(b1 && b1 === b2);
  }

  function authResult(text, mech) {
    var m = text.match(new RegExp('\\b' + mech + '\\s*=\\s*([a-z]+)', 'i'));
    return m ? m[1].toLowerCase() : null;
  }

  var FREE_MAIL = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'aol.com', 'icloud.com', 'proton.me', 'protonmail.com', 'gmx.com', 'mail.com', 'yandex.com'];

  function checkHeaders(input) {
    var headers = parseHeaders(input);
    if (!headers.length) return { error: 'Paste the full email headers (in Gmail: ⋮ > Show original; in Outlook: View > View message source).' };
    var findings = [];
    var notes = [];

    var fromRaw = getAll(headers, 'from')[0];
    var from = addressOf(fromRaw);
    var display = displayNameOf(fromRaw);
    var replyTo = addressOf(getAll(headers, 'reply-to')[0]);
    var returnPath = addressOf(getAll(headers, 'return-path')[0]);
    var auth = getAll(headers, 'authentication-results').join(' ; ');
    if (!auth) auth = getAll(headers, 'arc-authentication-results').join(' ; ');
    var receivedSpf = getAll(headers, 'received-spf')[0] || '';

    if (!from) {
      return { error: 'Could not find a From: line. Make sure you pasted the headers, not just the message text.' };
    }

    var spf = authResult(auth, 'spf') || (receivedSpf.match(/^\s*([a-z]+)/i) || [])[1];
    spf = spf ? spf.toLowerCase() : null;
    var dkim = authResult(auth, 'dkim');
    var dmarc = authResult(auth, 'dmarc');
    var hasDkimSig = getAll(headers, 'dkim-signature').length > 0;

    // --- SPF
    if (spf === 'fail') add(findings, 25, 'SPF failed', 'The server that sent this is not on the sending domain\'s list of allowed senders.');
    else if (spf === 'softfail') add(findings, 15, 'SPF soft-failed', 'The sending server is probably not allowed to send for that domain.');
    else if (spf === 'none' || spf === 'neutral') add(findings, 5, 'No usable SPF result (' + spf + ')', 'The sender\'s domain does not say which servers may send its mail.');
    else if (spf === 'permerror' || spf === 'temperror') add(findings, 5, 'SPF check had an error (' + spf + ')', 'The check could not be completed.');

    // --- DKIM
    if (dkim === 'fail') add(findings, 25, 'DKIM signature failed', 'The message\'s digital signature does not match. It may have been changed or forged.');
    else if (dkim === 'none' || (!dkim && !hasDkimSig)) add(findings, 10, 'No DKIM signature', 'Almost all real company email is signed. This one is not.');

    // --- DMARC
    if (dmarc === 'fail') add(findings, 35, 'DMARC failed', 'The visible From address (' + from.domain + ') is not backed up by SPF or DKIM. This is the strongest sign of a forged sender.');
    else if (dmarc === 'none') add(findings, 5, 'No DMARC result', from.domain + ' does not publish a DMARC policy, so forging it is easier.');

    if (!auth && !receivedSpf) {
      notes.push('No Authentication-Results line was found, so SPF, DKIM and DMARC could not be read. Paste the full original headers to get these results.');
    }
    if (spf === 'pass' && dkim === 'pass' && dmarc === 'pass') {
      notes.push('SPF, DKIM and DMARC all passed. That shows the mail really came from ' + from.domain + ', but a scammer can pass all three for a domain they own, so still check the domain itself.');
    }

    // --- Display name claims a brand the address does not belong to.
    var fromOwner = brandOwning(from.domain);
    var nameBrands = findBrandWords(display).filter(function (b) { return b.kind === 'exact'; });
    if (nameBrands.length) {
      var nb = nameBrands[0].brand;
      if (!nb.domains.some(function (d) { return endsWithDomain(from.domain, d); })) {
        var free = FREE_MAIL.indexOf(from.domain) !== -1;
        add(findings, 30, 'Name says "' + display + '" but the address is ' + from.address,
          (free ? 'Companies do not send official mail from free email accounts. ' : '') + 'Real ' + nb.name + ' email comes from ' + nb.domains[0] + '.');
      }
    }

    // --- The sending domain itself (lookalikes, brand misuse, risky endings).
    if (!fromOwner && FREE_MAIL.indexOf(from.domain) === -1) {
      var dom = checkLink('https://' + from.domain);
      if (!dom.error) {
        var domPts = 0;
        dom.findings.forEach(function (f) { domPts += f.points; });
        if (domPts > 0) {
          add(findings, Math.min(domPts, 40), 'Sender domain ' + from.domain + ' has warning signs',
            dom.findings.map(function (f) { return f.title; }).join('; ') + '.');
        }
      }
    }

    // --- Reply-To going somewhere else.
    if (replyTo && !sameOrg(replyTo.domain, from.domain)) {
      add(findings, 20, 'Replies go to a different address', 'Sent from ' + from.address + ' but replies go to ' + replyTo.address + '. Scammers do this so your answer reaches them.');
    }

    // --- Bounce (Return-Path) address differs. Common for mailing services, so low weight.
    if (returnPath && returnPath.domain && !sameOrg(returnPath.domain, from.domain)) {
      var weak = dmarc !== 'pass';
      add(findings, weak ? 15 : 5, 'Bounce address is a different domain (' + returnPath.domain + ')',
        weak ? 'Together with the missing DMARC pass, this suggests the From address was borrowed.' : 'This is common when a company uses a mailing service, and DMARC passed, so it counts for little.');
    }

    var subject = getAll(headers, 'subject')[0] || '';
    if (subject) {
      var urg = has(subject.toLowerCase(), [/\b(urgent|immediately|action required|suspended|locked|final notice|verify|unusual|expire)/]);
      if (urg) add(findings, 5, 'Urgent subject line', '"' + subject + '"');
    }

    return result(findings, notes, {
      summary: { from: from.address, displayName: display, replyTo: replyTo && replyTo.address, returnPath: returnPath && returnPath.address, spf: spf, dkim: dkim, dmarc: dmarc }
    });
  }

  return {
    THRESHOLDS: THRESHOLDS,
    BRANDS: BRANDS,
    verdictFor: verdictFor,
    checkLink: checkLink,
    checkText: checkText,
    checkHeaders: checkHeaders,
    // exposed for tests
    _registrableDomain: registrableDomain,
    _findBrandWords: findBrandWords,
    _findLookalike: findLookalike,
    _editDistance: editDistance
  };
});

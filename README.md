# Phish Net

A web-based platform for phishing awareness and cybersecurity education, built for CSIT 460 Computer Security.

Phish Net combines short lessons, a quiz, a phishing simulator and three checking tools (links, text messages and email headers). It is plain HTML, CSS and JavaScript: there is no backend, no build step and nothing to install.

## Run it

**Easiest:** unzip the folder and double-click `index.html`. It opens in your browser and everything works.

**With a local web server** (closer to a real deployment):

```bash
cd phish-net
python3 -m http.server 8000
# then open http://localhost:8000
```

**Publish it online for free:** upload the folder to GitHub Pages, Netlify or Vercel. No configuration is needed because the site is all static files.

## Test the checkers

You need [Node.js](https://nodejs.org) (any recent version).

```bash
node tests/checkers.test.js
```

This runs 53 test cases, including every problem listed in the progress report (groups.google.com, startups.com, firstbank.com, login.microsoftonline.com, http://www.wikipedia.org, goggle.com, docusign-mail.review with and without https, the "new number" scam, one-time-code and UPS texts).

To measure the checkers on your saved sample sets (Section III-C of the report):

```bash
node tests/run-samples.js links   samples/links.tsv          # "phish<TAB>url" or "legit<TAB>url" per line
node tests/run-samples.js texts   samples/SMSSpamCollection   # the UCI SMS Spam Collection file works as is
node tests/run-samples.js headers samples/headers/            # phish-*.txt and legit-*.txt files
```

It prints how many phishing samples were caught, how many real samples were wrongly flagged and the overall percentage correct, and writes every answer (with the rules that fired) to a `.results.csv` file next to the input. Run it before and after changing a rule to get your before/after numbers.

## Files

| Path | What it is |
|---|---|
| `index.html` | Home: "spot the five red flags" email, progress and badges |
| `learn.html` | The 8 lessons and the FBI complaints chart |
| `quiz.html` | 10-question quiz with instant feedback and leaderboard |
| `lab.html` | Testing lab: link, text message and email header checkers |
| `simulator.html` | Inbox with 6 practice emails and a fake login page that saves nothing |
| `community.html` | Phishing reports, Q&A, scam alerts, ratings and support contact |
| `js/checkers.js` | **All checker rules.** Shared by the site and the tests |
| `js/common.js` | Header, footer, saved progress, badges, HTML escaping |
| `js/home.js`, `learn.js`, `quiz.js`, `lab.js`, `simulator.js`, `community.js` | Code for each page |
| `data/lessons.js` | Lesson text, optional video links, chart data |
| `data/quiz.js` | Quiz questions |
| `data/simulator.js` | Simulator email sets and fake login pages |
| `css/style.css` | All styles (light and dark mode) |
| `tests/` | Checker tests and the sample-set runner |

## How the checkers work

Each warning sign adds points. **40 or more = Likely phishing, 15–39 = Be careful, under 15 = No obvious warning signs.** The thresholds are in `THRESHOLDS` at the top of `js/checkers.js`. No checker ever opens or visits the link being checked.

The fixes planned in the progress report are all built in:

1. **Whole-word brand matching.** "ups" does not match "groups", "irs" does not match "firstbank", "chase" does not match "purchase". Brand words of 6+ letters also match when glued to other words ("paypallogin").
2. **Each brand lists the domains it really owns** (`BRANDS` in `checkers.js`), so login.microsoftonline.com, amazon.co.uk, lnkd.in and similar are recognized as real.
3. **More brands:** 29 in total, including DocuSign, Dropbox and LinkedIn.
4. **One-letter misspellings and number swaps** (goggle.com, paypa1.com, linkedln.com, micros0ft) are caught.
5. **Text messages:** new "new number" family-scam rule; one-time codes and delivery notices are only flagged when the text also asks you to send the code, pay a fee, update details or use an unknown link.
6. **http/https:** http adds only 5 points and cannot cause a warning by itself. https adds nothing and is never shown as a sign of safety.

Other link signs: raw IP addresses, the @ trick, lookalike characters from other alphabets (punycode), risky endings (.top, .xyz, ...), link shorteners, free website hosts, login-style words in the name, many subdomains or hyphens, unusual ports.

Header checker: SPF, DKIM and DMARC results; display name claiming a brand the address does not belong to; lookalike sender domains; Reply-To going to a different domain; bounce address on a different domain (weighted low when DMARC passes, because mailing services do this legitimately).

## Customizing

- **Add a brand:** add an entry to `BRANDS` in `js/checkers.js` with its words and real domains, then add a test case.
- **Add simulator email sets** (the two sets of six published examples in the report): follow the instructions at the top of `data/simulator.js`. Each set appears in the "Email set" menu on the simulator page.
- **Add lesson videos:** put a YouTube embed link in a lesson's `video` field in `data/lessons.js`.
- **Support contact:** replace `support@phishnet.example` in `community.html`.

## Safety and ethics

- Every sender, company and link in the simulator and the red-flag email is fictional. Simulated links are not real links; they only show an address on hover.
- The fake login form has no form action and no field names, and its code never reads what you type. It clears the fields and shows the lesson. Nothing is saved, logged or sent.
- Community posts are escaped before display, so they cannot inject scripts.

## Limits of this version

- **No real accounts or server.** Progress, badges, the leaderboard and community posts are saved in the browser's `localStorage`, so each browser has its own data. A shared leaderboard, admin dashboard or real community would need a backend (for example Firebase or a small Node/Express API with a database).
- The checkers use rules only. They do not query blocklists like PhishTank or Google Safe Browsing, so a brand-new phishing site on an ordinary-looking domain can still show "No obvious warning signs".
- The FBI complaint numbers in `data/lessons.js` and the NIST Phish Scale ratings in `data/simulator.js` should be checked against the original sources before you quote them in the paper.

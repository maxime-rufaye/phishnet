/*
 * Phish Net — the eight lessons.
 *
 * To add a video to a lesson, paste a YouTube "embed" link into `video`,
 * for example "https://www.youtube-nocookie.com/embed/VIDEO_ID".
 * Leave it empty to hide the video box.
 */
window.PHISHNET_LESSONS = [
  {
    id: 'what-is-phishing',
    icon: '🎣',
    title: 'What is phishing?',
    minutes: 4,
    video: '',
    body:
      '<p><strong>Phishing</strong> is when an attacker pretends to be a trusted company or person to trick you into giving away a password, money or personal information, or into opening something harmful.</p>' +
      '<p>It targets people, not computers. A firewall or antivirus cannot stop you from typing your password into a convincing fake page, which is why recognizing phishing is a skill worth practicing.</p>' +
      '<p>Phishing now arrives through email, text messages (<em>smishing</em>), phone calls (<em>vishing</em>), social media messages and QR codes. The message changes; the playbook does not:</p>' +
      '<ul><li><strong>Pretend to be someone you trust</strong> (your bank, a delivery company, your boss, a family member).</li>' +
      '<li><strong>Create pressure</strong>: a deadline, a threat, a prize or a problem that needs fixing now.</li>' +
      '<li><strong>Ask you to act</strong>: click, log in, pay, reply with a code, or open a file.</li></ul>' +
      '<div data-chart="ic3"></div>',
    tips: ['Slow down. Pressure is the attacker\'s main tool.', 'Check who is really asking, using contact details you already have.', 'When in doubt, go to the company\'s app or website yourself instead of using the link.'],
    sources: [
      { label: 'FBI IC3 Annual Reports', url: 'https://www.ic3.gov/AnnualReport/Reports' },
      { label: 'FTC: How to recognize and avoid phishing scams', url: 'https://consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams' }
    ]
  },
  {
    id: 'email-phishing',
    icon: '📧',
    title: 'Email phishing and fake senders',
    minutes: 5,
    video: '',
    body:
      '<p>Most phishing still starts with an email. The sender\'s <em>display name</em> can be anything, so "PayPal Support" means nothing on its own. What matters is the address after it, and especially the part after the @.</p>' +
      '<div class="example"><strong>Example:</strong> <code>PayPal &lt;service@paypa1-resolution.com&gt;</code><br>The name says PayPal, but the domain uses a number 1 instead of an l and is not paypal.com.</div>' +
      '<h3>Warning signs in an email</h3>' +
      '<ul><li>The sender\'s domain is misspelled, has extra words, or is a free account (gmail.com) for a "company".</li>' +
      '<li>A generic greeting like "Dear Customer".</li><li>Urgency or threats: "account suspended", "within 24 hours".</li>' +
      '<li>Links whose real destination (shown when you hover) does not match the company.</li>' +
      '<li>Unexpected attachments, especially .zip, .html, .iso or Office files asking you to "enable content".</li></ul>' +
      '<h3>Behind the scenes: SPF, DKIM and DMARC</h3>' +
      '<p>Email providers check three things you can see in the full headers. <strong>SPF</strong> checks that the sending server is allowed to send for that domain. <strong>DKIM</strong> checks a digital signature on the message. <strong>DMARC</strong> ties both to the From address you see. A DMARC "fail" is a strong sign the sender was forged. Try it in the <a href="lab.html#headers">header checker</a>.</p>',
    tips: ['Read the address, not the name.', 'Hover (or long-press on mobile) to see where a link really goes.', 'A pass on SPF/DKIM/DMARC only proves the email came from that domain, not that the domain is honest.'],
    sources: [{ label: 'CISA: Recognize and report phishing', url: 'https://www.cisa.gov/secure-our-world/recognize-and-report-phishing' }]
  },
  {
    id: 'spear-phishing',
    icon: '🎯',
    title: 'Spear phishing and business email compromise',
    minutes: 5,
    video: '',
    body:
      '<p><strong>Spear phishing</strong> is phishing aimed at one person or a small group. The attacker researches you first (LinkedIn, the school directory, social media) so the message mentions your real manager, class or project.</p>' +
      '<p><strong>Business email compromise (BEC)</strong> is the expensive version: an attacker poses as an executive, vendor or coworker and asks for a wire transfer, a change to payroll direct deposit, or gift cards. There is often no link or attachment at all, so filters miss it.</p>' +
      '<div class="example"><strong>Example:</strong> "Hi, are you at your desk? I need a quick favor, I\'m in a meeting and can\'t talk. Please buy four $200 gift cards for a client and send me the codes." The name is your manager\'s; the address is a personal Gmail.</div>' +
      '<ul><li>Any change to payment details should be confirmed by phone using a number you already have.</li>' +
      '<li>Requests to keep it secret or skip normal steps are red flags.</li><li>Gift cards are never a normal business payment.</li></ul>',
    tips: ['Verify money requests through a second channel.', 'Be careful what you share publicly; it fuels targeted attacks.', 'Never buy gift cards because an email or text asked you to.'],
    sources: [{ label: 'FBI: Business Email Compromise', url: 'https://www.fbi.gov/how-we-can-help-you/scams-and-safety/common-frauds-and-scams/business-email-compromise' }]
  },
  {
    id: 'smishing',
    icon: '📱',
    title: 'Text message scams (smishing)',
    minutes: 5,
    video: '',
    body:
      '<p>Scam texts are short, arrive on the device you always have with you, and hide link destinations well. Common ones:</p>' +
      '<ul><li><strong>Unpaid toll or parking fine</strong> with a payment link.</li><li><strong>Package problems</strong>: "we could not deliver, update your address / pay a redelivery fee".</li>' +
      '<li><strong>Bank fraud alerts</strong> that ask you to reply, call a number or log in through a link.</li>' +
      '<li><strong>"New number" family scams</strong>: "Hi Mom, I broke my phone, this is my new number". Money requests follow.</li>' +
      '<li><strong>Code theft</strong>: "We sent you a code, please read it back to confirm." The code lets them into your account.</li>' +
      '<li><strong>Wrong-number chats</strong> that turn into friendship, then an investment or crypto pitch.</li></ul>' +
      '<p>Not every delivery or code text is a scam. A one-time code you asked for, or a tracking update that links to the carrier\'s real site, is normal. The danger is when the text <em>asks you to do something</em>: pay, update details, or send the code to someone.</p>',
    tips: ['Never send a one-time code to anyone who contacts you.', 'Check tolls, deliveries and bank alerts in the official app.', 'Call the old number of a "family member" who has a new one.', 'Forward scam texts to 7726 (SPAM) in the US.'],
    sources: [{ label: 'FTC: How to recognize and report spam text messages', url: 'https://consumer.ftc.gov/articles/how-recognize-and-report-spam-text-messages' }]
  },
  {
    id: 'vishing',
    icon: '☎️',
    title: 'Phone scams and AI voice clones (vishing)',
    minutes: 4,
    video: '',
    body:
      '<p>Vishing is phishing by voice. Caller ID can be faked, so a call can look like it comes from your bank or a government office.</p>' +
      '<ul><li>"Fraud department" calls that ask you to confirm your card number, PIN or a code that was just texted to you.</li>' +
      '<li>"Tech support" calls (or pop-ups with a phone number) that ask you to install remote-access software.</li>' +
      '<li>Government impostors (IRS, Social Security, police) threatening arrest unless you pay now.</li>' +
      '<li><strong>Voice clones:</strong> AI can copy a voice from a few seconds of video. A panicked call from a "relative" asking for bail or emergency money may not be them.</li></ul>' +
      '<p>Banks and agencies do not ask for your PIN, full password or one-time codes on a call they started, and the IRS does not demand payment by gift card or crypto.</p>',
    tips: ['Hang up and call back using the number on your card or the official website.', 'Agree on a family code word for emergencies.', 'Never let a caller remotely control your computer.'],
    sources: [{ label: 'FTC: Scammers use AI to enhance family emergency schemes', url: 'https://consumer.ftc.gov/consumer-alerts/2023/03/scammers-use-ai-enhance-their-family-emergency-schemes' }]
  },
  {
    id: 'fake-logins',
    icon: '🔐',
    title: 'Fake login pages and reading links',
    minutes: 6,
    video: '',
    body:
      '<p>A phishing link usually leads to a copy of a real login page. The page can look perfect, so the address bar is your best clue.</p>' +
      '<h3>How to read a link</h3>' +
      '<p>Find the part right before the first single <code>/</code>. The last two pieces before that (like <code>paypal.com</code>) are the website you are really on. Everything to the left of it can be made up.</p>' +
      '<div class="example"><code>https://paypal.com.secure-login.info/webscr</code><br>The real site is <strong>secure-login.info</strong>. "paypal.com" is just a made-up first part.</div>' +
      '<ul><li><strong>Lookalikes</strong>: goggle.com, paypa1.com, rnicrosoft.com (r+n looks like m), or letters from other alphabets.</li>' +
      '<li><strong>Brand plus extra words</strong>: netflix-billing-update.com is not Netflix.</li><li><strong>Raw IP addresses</strong> like http://192.0.2.10/login.</li>' +
      '<li><strong>The @ trick</strong>: in https://www.bank.com@203.0.113.7/ the browser goes to 203.0.113.7.</li>' +
      '<li><strong>Shortened links</strong> (bit.ly and others) hide the destination.</li></ul>' +
      '<p><strong>About the padlock:</strong> https means the connection is encrypted. It does not mean the site is honest. Most phishing sites use https, because certificates are free.</p>',
    tips: ['Type the address yourself or use a bookmark for important accounts.', 'A password manager will not auto-fill on a fake domain, which is a useful warning.', 'Turn on multi-factor authentication, preferably an app or passkey rather than SMS.'],
    sources: [{ label: 'CISA: Use strong passwords and MFA', url: 'https://www.cisa.gov/secure-our-world' }]
  },
  {
    id: 'qr-codes',
    icon: '🔳',
    title: 'QR code phishing (quishing)',
    minutes: 3,
    video: '',
    body:
      '<p>A QR code is just a link you cannot read. Attackers put them in emails (to slip past link scanners), on stickers over real parking-meter codes, and on fake flyers and "missed delivery" notes.</p>' +
      '<ul><li>Check the link preview your camera shows before opening it.</li><li>Be careful with QR codes on parking meters, EV chargers and posters; look for a sticker placed over the original.</li>' +
      '<li>An email asking you to scan a QR code to "re-authenticate MFA" or "view a document" is a common attack on work accounts.</li></ul>',
    tips: ['Treat a QR code like any other link: check where it goes.', 'Pay for parking through the official app or website when possible.'],
    sources: [{ label: 'FTC: Scammers hide harmful links in QR codes', url: 'https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information' }]
  },
  {
    id: 'what-to-do',
    icon: '🚑',
    title: 'Clicked? What to do and how to report',
    minutes: 4,
    video: '',
    body:
      '<p>Everyone can be fooled. What matters is acting fast.</p>' +
      '<h3>If you entered a password</h3><ol><li>Change that password now from the real site, and anywhere you reused it.</li><li>Turn on multi-factor authentication.</li><li>Check account settings for forwarding rules, recovery emails or devices you do not recognize.</li></ol>' +
      '<h3>If you gave card or bank details, or sent money</h3><ol><li>Call your bank using the number on your card and ask to block or reverse the payment.</li><li>Gift card? Contact the card company right away; sometimes funds can be frozen.</li></ol>' +
      '<h3>If you opened an attachment</h3><ol><li>Disconnect from the network and tell your IT department.</li><li>Run a full security scan.</li></ol>' +
      '<h3>Report it</h3><ul><li>Use your email\'s "Report phishing" button, or forward work emails to your IT team.</li><li>Forward scam texts to <strong>7726</strong>.</li>' +
      '<li>Report to the FTC at <a href="https://reportfraud.ftc.gov" target="_blank" rel="noopener">reportfraud.ftc.gov</a> and to the FBI at <a href="https://www.ic3.gov" target="_blank" rel="noopener">ic3.gov</a>.</li>' +
      '<li>Share it on the <a href="community.html">Phish Net community page</a> to warn others.</li></ul>',
    tips: ['Speed matters more than embarrassment: report right away.', 'Use a different, unique password for every account (a password manager helps).'],
    sources: [{ label: 'FTC ReportFraud', url: 'https://reportfraud.ftc.gov' }, { label: 'FBI IC3', url: 'https://www.ic3.gov' }]
  }
];

/*
 * Phishing complaints reported to the FBI's Internet Crime Complaint Center.
 * The category name varies by year ("Phishing/Spoofing", "Phishing/Vishing/Smishing/Pharming").
 * 2025 figure is from the 2025 IC3 report cited in the progress report.
 * Check these against the IC3 annual reports before quoting them in the paper.
 */
window.PHISHNET_IC3 = [
  { year: 2020, complaints: 241342 },
  { year: 2021, complaints: 323972 },
  { year: 2022, complaints: 300497 },
  { year: 2023, complaints: 298878 },
  { year: 2024, complaints: 193407 },
  { year: 2025, complaints: 191561 }
];

/**
 * Generates NET360's public, crawlable content pages (static HTML in public/):
 *   /learn (guide index), /learn/<slug> (articles), /about, /contact
 * Run: node scripts/build-learn-pages.mjs   (output is committed; Vercel serves it as static files)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const SITE = 'https://net360preparation.com';
const ADSENSE = 'ca-pub-3753880887983252';
const UPDATED = '2026-12-05';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const ARTICLES = [
  {
    slug: 'understanding-the-nust-net',
    title: 'Understanding the NUST NET: test types, subjects and merit',
    description: 'A plain-language overview of the NUST Entry Test: which NET you sit, how subjects are weighted and how your aggregate is calculated, with a worked example.',
    minutes: 7,
    intro: 'The NUST Entry Test (NET) is the main admission test for undergraduate programmes at the National University of Sciences and Technology. Before you plan your preparation, it helps to understand exactly which test you will sit, what it covers and how much it counts. This guide explains the essentials in plain language.',
    sections: [
      { h: 'One university, several NETs', p: [
        'NUST does not use a single test for every programme. There are separate NET types for engineering and computing, for business and social sciences, for applied and natural sciences, and for architecture and design. The type you sit depends on the programmes you are applying for and the subjects you studied in HSSC (FSc, ICS, A-Levels or equivalent).',
        'For example, students with Mathematics and Physics who want engineering or computing programmes sit NET-Engineering, while students applying for business programmes sit NET-Business. Our NET types page lists which programmes fall under each test.',
      ] },
      { h: 'How subjects are weighted', p: [
        'Each NET type weights its subjects differently. According to the current pattern shown on our NET types page, NET-Engineering is weighted roughly 50% Mathematics, 30% Physics and 20% English, while NET-Business is weighted 50% Quantitative Mathematics and 50% English.',
        'The practical lesson is simple: the heavily weighted subject decides most of your score. An engineering candidate who is strong in Physics but weak in Mathematics will struggle, because Mathematics carries the largest share of the marks. Patterns can change between admission cycles, so always confirm the latest details on the official NUST admissions website before you finalise your plan.',
      ] },
      { h: 'How your aggregate is calculated', p: [
        'Admission is decided on an aggregate that combines three results: your NET score counts for 75%, your HSSC (or equivalent) result for 15%, and your SSC (Matric or equivalent) result for 10%. If your final HSSC result is not yet available, NUST uses your Part-I marks at the time of merit.',
        'Because the NET carries three quarters of the weight, it is the part of the aggregate you can still change the most. A few extra correct answers in the NET usually move your aggregate more than a few extra percent in your board exams.',
      ] },
      { h: 'A worked example', list: [
        'SSC: 1,000 out of 1,100 = 90.91%. Weighted at 10%: 9.09.',
        'HSSC Part-I: 480 out of 550 = 87.27%. Weighted at 15%: 13.09.',
        'NET: 150 out of 200 = 75%. Weighted at 75%: 56.25.',
        'Aggregate: 9.09 + 13.09 + 56.25 = 78.43%.',
      ], after: [
        'Now imagine the same student scores 160 instead of 150 in the NET. Their NET contribution rises to 60.00 and the aggregate becomes 82.18%, almost four points higher, from ten more marks. You can try your own numbers in the merit calculator on NET360.',
      ] },
      { h: 'Several series, more than one attempt', p: [
        'NUST holds the NET in several series during each admission cycle, and you can register for more than one. This gives you a chance to improve, but each attempt costs a registration fee and preparation time. Check the official rules for the current cycle on how multiple attempts are treated and plan your first attempt as if it were your only one.',
      ] },
      { h: 'What to do next', list: [
        'Confirm which NET type matches your chosen programmes.',
        'Note the subject weighting and put most of your time into the heaviest subject.',
        'Estimate your aggregate with realistic NET scores to see what you need to aim for.',
        'Build a study plan that ends with several full-length mock tests under exam conditions.',
      ] },
    ],
  },
  {
    slug: '12-week-net-study-plan',
    title: 'A 12-week NET study plan that you can actually follow',
    description: 'A realistic three-phase plan for NUST NET preparation: building concepts, practising by topic, then full mock tests, with a weekly routine and checkpoints.',
    minutes: 8,
    intro: 'Most NET study plans fail for the same reason: they are too ambitious in week one and abandoned by week four. The plan below is built around three phases and a weekly routine that leaves room for school, rest and the occasional bad day. Adjust the length of each phase to the time you have, but keep the order.',
    sections: [
      { h: 'Phase 1, weeks 1 to 5: concepts first', p: [
        'The NET draws on the SSC and HSSC syllabus, so the first job is to make sure your fundamentals are solid. Go chapter by chapter through Mathematics and Physics (or your subjects for your NET type), using your textbook and short video lectures for the topics you find hardest.',
        'After each chapter, solve 20 to 30 multiple-choice questions on that chapter alone. Do not time yourself yet. The goal is to understand why each answer is right, and to find the ideas you only half understood.',
      ] },
      { h: 'Phase 2, weeks 6 to 9: practice by topic', p: [
        'Now shift from learning to practising. Work through topic-wise MCQs in larger sets, start timing yourself loosely, and keep a mistakes notebook: for every wrong answer, write down the question type, the correct method and the reason you got it wrong (concept, calculation, misreading or time).',
        'Review the notebook every Sunday. Most students find that the same five or six mistakes cause most of their lost marks. Fixing those is the fastest way to raise your score.',
      ] },
      { h: 'Phase 3, weeks 10 to 12: full mock tests', p: [
        'In the final phase, take a full-length mock test twice a week, in one sitting, at the same time of day as your real test. Spend the following day reviewing every question you got wrong or guessed. In between, return to topic practice for your weakest areas.',
        'Stop learning new material in the last few days. Use them for light revision, your mistakes notebook and plenty of sleep.',
      ] },
      { h: 'A weekly routine', list: [
        'Five study days of about three focused hours, split into blocks of 50 minutes with short breaks.',
        'Mathematics (or your heaviest subject) on every study day; other subjects on alternate days.',
        'One day for review: your mistakes notebook, formulas and any chapter you rated as weak.',
        'One day off. Rest is part of the plan, not a break from it.',
      ] },
      { h: 'Checkpoints', p: [
        'At the end of weeks 4, 8 and 11, take a timed test and compare your score with your target. If you are below target at week 8, cut back on new chapters and spend more time on the topics that carry the most marks. If you are above target, keep going: the real test always feels harder than practice.',
        'NET360 includes chapter-wise MCQs, full-length mock tests and a performance view that shows your weakest topics, which makes these checkpoints quick to run.',
      ] },
    ],
  },
  {
    slug: 'net-mathematics-preparation',
    title: 'NET Mathematics: high-yield topics and how to practise them',
    description: 'Which HSSC Mathematics topics deserve the most time for NET-Engineering, and practice techniques for solving MCQs faster and more accurately.',
    minutes: 7,
    intro: 'For NET-Engineering candidates, Mathematics carries the largest share of the test. It is also the subject where a good method saves the most time. This guide covers where to focus and how to practise, so that your preparation time turns into marks.',
    sections: [
      { h: 'Where to focus', p: [
        'NET Mathematics is drawn from the HSSC syllabus. Some areas appear far more often, and they also underpin other topics, so they deserve the largest share of your time:',
      ], list: [
        'Functions and graphs, including domain, range, inverse and composite functions.',
        'Differentiation and integration: standard results, rules, and simple applications such as rates of change and area.',
        'Trigonometry: identities, equations and the graphs of trigonometric functions.',
        'Analytic geometry: straight lines, circles and conic sections.',
        'Sequences and series, permutations and combinations, and the binomial theorem.',
        'Vectors, matrices and determinants, and quadratic equations.',
      ], after: [
        'Use the topic list in your textbook as a checklist and mark each topic as strong, okay or weak after your first round of practice.',
      ] },
      { h: 'Learn the method, then the shortcut', p: [
        'Shortcuts and tricks are useful only after you can solve a question the standard way. If you rely on a trick you do not understand, a small change in the question will defeat it. Solve each new question type the full way first; once you can do it reliably, look for the faster route, such as substituting the options, checking extreme values or using symmetry.',
      ] },
      { h: 'Use the options', list: [
        'Substitute simple values (0, 1, a right angle) into the options to eliminate wrong answers quickly.',
        'Check units and signs: an answer that must be positive cannot be negative.',
        'Estimate before calculating, so you can spot an answer that is clearly too large or too small.',
        'If two options differ only by a factor, the question is usually testing one specific step. Find that step.',
      ] },
      { h: 'Accuracy under time pressure', p: [
        'Calculation slips cost more marks in Mathematics than gaps in knowledge. Write intermediate steps neatly, even on rough paper, and keep your working for each question in its own box so you can check it quickly.',
        'In practice tests, track how many questions you got wrong because of slips rather than not knowing the method. If that number is high, slow down slightly: a correct answer in 90 seconds is worth more than a wrong one in 60.',
      ] },
      { h: 'A simple weekly drill', p: [
        'Each week, pick your two weakest topics and solve 40 MCQs from each, timed. Review every wrong answer the same day and add the pattern to your mistakes notebook. Over twelve weeks this covers every major topic more than once, with extra repetitions where you need them most.',
      ] },
    ],
  },
  {
    slug: 'net-physics-numericals',
    title: 'NET Physics: building speed with numericals and concepts',
    description: 'How to prepare Physics for NET-Engineering: the chapters that matter most, a step-by-step method for numericals, and the conceptual traps examiners like.',
    minutes: 6,
    intro: 'Physics questions in the NET are a mix of quick conceptual questions and short numericals. Both reward the same thing: knowing exactly which principle a question is testing. This guide shows how to build that skill.',
    sections: [
      { h: 'Chapters to prioritise', list: [
        'Motion and force: kinematics, Newton’s laws, momentum, work, energy and power.',
        'Circular motion, gravitation and oscillations (simple harmonic motion).',
        'Waves and sound, and the basics of light and optics.',
        'Electrostatics, current electricity and circuits.',
        'Magnetism and electromagnetic induction.',
        'Modern physics: photons, atomic structure and nuclear physics.',
      ] },
      { h: 'A four-step method for numericals', list: [
        'Identify the principle: which law or equation does this situation call for?',
        'List the givens and the unknown, with units, and convert to SI units first.',
        'Write the equation, rearrange it symbolically, and only then substitute numbers.',
        'Check the answer: units, sign and whether the size makes physical sense.',
      ], after: [
        'Rearranging before substituting feels slower at first, but it prevents most arithmetic mistakes and makes your working easy to check.',
      ] },
      { h: 'Conceptual traps', p: [
        'Many Physics MCQs test whether you understand what a quantity depends on, not whether you can calculate it. Typical examples are what happens to a pendulum’s period when the mass is doubled (nothing), or how the force between two charges changes when the distance is halved (it becomes four times larger).',
        'When you meet a question like this, write the relevant equation and ask which variables actually change. This turns a confusing question into a simple ratio.',
      ] },
      { h: 'Practising for speed', p: [
        'Keep a one-page formula sheet for each chapter and read it before each practice session. Then solve sets of 20 to 30 questions on one chapter at a time, timed. Over the weeks, move to mixed sets so that you practise recognising the principle without the chapter title to help you.',
        'The full-length mock tests and chapter-wise MCQs on NET360 come with explanations, which are useful for checking the principle behind each answer.',
      ] },
    ],
  },
  {
    slug: 'how-to-use-mock-tests',
    title: 'How to use mock tests to raise your NET score',
    description: 'Why the review after a mock test matters more than the score, and a step-by-step routine for taking and reviewing full-length NET practice tests.',
    minutes: 6,
    intro: 'Mock tests are the closest you can get to the real NET before test day. But simply taking many of them does not guarantee a better score. The improvement comes from what you do after each test. Here is a routine that makes every mock count.',
    sections: [
      { h: 'Take it like the real thing', list: [
        'Sit the whole test in one go, at the same time of day as your actual NET.',
        'Use only what you will have on the day: no notes, no phone, no pausing the timer.',
        'Answer every question you can and note which ones you guessed, even if you got them right.',
      ] },
      { h: 'Review: where the marks come from', p: [
        'Set aside about as much time to review as you spent on the test. Go through every question you got wrong and every question you guessed, and sort each one into one of four groups:',
      ], list: [
        'Did not know the concept: go back to the chapter.',
        'Knew the concept but made a calculation slip: practise accuracy and neat working.',
        'Misread the question: slow down on the first read and underline what is asked.',
        'Ran out of time: work on pacing and on leaving hard questions for later.',
      ], after: [
        'After a few tests a pattern appears. Most students lose the majority of their marks to one or two of these groups, and that tells you exactly what to practise next.',
      ] },
      { h: 'Pacing', p: [
        'In a long multiple-choice test, getting stuck on a few hard questions can cost you several easy ones at the end. Go through the paper answering everything you are confident about, mark anything that takes too long, and return to the marked questions with the time that remains.',
      ] },
      { h: 'How many mock tests?', p: [
        'Quality beats quantity. Two full mock tests a week in the final month, each followed by a proper review, is more valuable than a test every day with no time to learn from it. Track your scores over time; steady improvement across several tests is a better sign than one unusually high result.',
        'NET360’s full-length mock tests mirror the NET pattern and show your results by subject and topic, which makes the review step quicker.',
      ] },
    ],
  },
];

const css = `
:root{--ink:#1e1b4b;--muted:#475569;--line:#e2e8f0;--brand:#4f46e5;--soft:#eef1ff;--bg:#f4f6fb}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
a{color:var(--brand)}
.top{background:#fff;border-bottom:1px solid var(--line)}
.wrap{max-width:780px;margin:0 auto;padding:0 18px}
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:62px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px;color:var(--ink);text-decoration:none}
.brand img{width:34px;height:34px;border-radius:9px}
.nav{display:flex;gap:16px;flex-wrap:wrap;font-size:14px;font-weight:600}
.nav a{color:var(--muted);text-decoration:none}.nav a:hover{color:var(--brand)}
main{padding:34px 0 56px}
.kicker{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--brand);margin:0}
h1{font-size:clamp(28px,5vw,38px);line-height:1.2;margin:8px 0 12px;letter-spacing:-.02em}
.meta{font-size:13px;color:#64748b;margin:0 0 22px}
.lead{font-size:18px;color:var(--muted);margin:0 0 26px}
article{background:#fff;border:1px solid var(--line);border-radius:18px;padding:26px 24px}
article h2{font-size:21px;line-height:1.3;margin:30px 0 8px}article h2:first-child{margin-top:0}
article p,article li{color:#334155}article ul{padding-left:22px}article li{margin:6px 0}
.cards{display:grid;gap:14px}
.card{display:block;background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px;text-decoration:none;color:inherit}
.card:hover{border-color:#a5b4fc}.card h2{font-size:19px;margin:0 0 6px;color:var(--ink)}.card p{margin:0;color:var(--muted);font-size:15px}
.card span{display:block;margin-top:8px;font-size:13px;color:#64748b}
.cta{margin-top:26px;background:var(--soft);border:1px solid #c7d2fe;border-radius:16px;padding:20px}
.cta p{margin:0 0 12px}.btn{display:inline-block;background:var(--brand);color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:10px 18px}
footer{border-top:1px solid var(--line);background:#fff;font-size:14px;color:#64748b}
footer .wrap{padding:22px 18px;display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:space-between}
footer nav{display:flex;flex-wrap:wrap;gap:8px 16px}footer a{color:var(--muted);text-decoration:none}
dl{margin:0}dt{font-weight:700;margin-top:14px}dd{margin:2px 0 0;color:#334155}
`;

function page({ pathName, title, description, body }) {
  const url = `${SITE}${pathName}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | NET360 Preparation</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="NET360 Preparation">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/net360-logo.png">
<meta name="theme-color" content="#5f4ee6">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>
<style>${css}</style>
</head>
<body>
<header class="top"><div class="wrap bar">
<a class="brand" href="/"><img src="/net360-logo.png" alt="">NET360 Preparation</a>
<nav class="nav" aria-label="Main"><a href="/">Home</a><a href="/learn">NET guides</a><a href="/tests">Mock tests</a><a href="/about">About</a><a href="/contact">Contact</a></nav>
</div></header>
<main><div class="wrap">
${body}
</div></main>
<footer><div class="wrap">
<span>© 2026 NET360 Preparation · Developed by Resilience Technologies Labs (SMC-Private) Limited</span>
<nav aria-label="Site"><a href="/learn">NET guides</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy-policy">Privacy Policy</a><a href="/terms">Terms</a></nav>
</div></footer>
</body>
</html>
`;
}

const prettyDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const write = (rel, html) => {
  const f = path.join(pub, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
};

for (const a of ARTICLES) {
  const sections = a.sections
    .map((s) => `<h2>${esc(s.h)}</h2>` + (s.p || []).map((x) => `<p>${esc(x)}</p>`).join('') + (s.list ? `<ul>${s.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '') + (s.after || []).map((x) => `<p>${esc(x)}</p>`).join(''))
    .join('\n');
  const others = ARTICLES.filter((o) => o.slug !== a.slug).slice(0, 3).map((o) => `<li><a href="/learn/${o.slug}">${esc(o.title)}</a></li>`).join('');
  write(`learn/${a.slug}.html`, page({
    pathName: `/learn/${a.slug}`, title: a.title, description: a.description,
    body: `<p class="kicker">NET guide</p><h1>${esc(a.title)}</h1><p class="meta">Updated ${prettyDate(UPDATED)} · ${a.minutes} min read · By the NET360 team</p><p class="lead">${esc(a.intro)}</p>
<article>${sections}
<h2>More NET guides</h2><ul>${others}</ul></article>
<div class="cta"><p><strong>Practise with NET360.</strong> Chapter-wise MCQs with explanations, full-length mock tests and a merit calculator, on the web and on Android.</p><a class="btn" href="/tests">Try a mock test</a></div>`,
  }));
}

write('learn/index.html', page({
  pathName: '/learn', title: 'NET preparation guides', description: 'Free guides to the NUST Entry Test from the NET360 team: test types and merit, a 12-week study plan, Mathematics and Physics preparation, and using mock tests well.',
  body: `<p class="kicker">Free guides</p><h1>NET preparation guides</h1><p class="lead">Practical, free guides to the NUST Entry Test, written by the NET360 team. Start with the overview, then pick the subject you want to improve.</p>
<div class="cards">${ARTICLES.map((a) => `<a class="card" href="/learn/${a.slug}"><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><span>${a.minutes} min read</span></a>`).join('')}</div>`,
}));

write('about.html', page({
  pathName: '/about', title: 'About NET360', description: 'NET360 Preparation is an online platform for the NUST Entry Test, developed in Islamabad by Resilience Technologies Labs.',
  body: `<p class="kicker">About</p><h1>About NET360 Preparation</h1><p class="lead">NET360 helps students prepare for the NUST Entry Test (NET) with practice questions, full-length mock tests, video lectures and live classes, on the web and on Android.</p>
<article>
<h2>Why we built NET360</h2><p>Preparing for the NET often means juggling books, PDFs, group chats and expensive academies. NET360 brings the essentials into one place, so students anywhere in Pakistan can prepare with the same quality of material, at their own pace and at an affordable price.</p>
<h2>What you can do on NET360</h2><ul><li>Practise chapter-wise MCQs in Mathematics, Physics, Chemistry, English and more, with explanations.</li><li>Take full-length mock tests that follow the NET pattern and see your results by subject and topic.</li><li>Watch chapter-wise video lectures and use the practice board and merit calculator.</li><li>Join live online classes and a student community.</li><li>Read our free <a href="/learn">NET preparation guides</a>.</li></ul>
<h2>Who is behind NET360</h2><p>NET360 is developed and operated by Resilience Technologies Labs (SMC-Private) Limited, a software company incorporated in Islamabad under the Companies Act, 2017 (SECP Corporate ID 0343147) and registered with the Pakistan Software Export Board. The company was founded by Shahnawaz, a NUST civil engineering graduate, and NET360’s live classes are run with NUST alumni.</p>
<h2>Independence</h2><p>NET360 is an independent preparation platform. It is not affiliated with, endorsed by or operated by the National University of Sciences and Technology (NUST). For official dates, rules and results, always refer to the NUST admissions website.</p>
<h2>How NET360 is funded</h2><p>NET360 offers free content and optional paid subscriptions for full access. The website may also show advertising from Google AdSense; how advertising data is handled is explained in our <a href="/privacy-policy">Privacy Policy</a>.</p>
</article>`,
}));

write('contact.html', page({
  pathName: '/contact', title: 'Contact NET360', description: 'How to contact NET360 Preparation about your account, subscriptions, content or partnerships.',
  body: `<p class="kicker">Contact</p><h1>Contact us</h1><p class="lead">Questions about your account, a subscription, a question you think is wrong, or a partnership? We are happy to help.</p>
<article>
<dl>
<dt>Email</dt><dd><a href="mailto:shanu1998end@gmail.com">shanu1998end@gmail.com</a><br><a href="mailto:shahnawaz@sustainablesolution360.com">shahnawaz@sustainablesolution360.com</a></dd>
<dt>WhatsApp</dt><dd>+92 340 3318127</dd>
<dt>In the app</dt><dd>Signed-in students can use the chat button at the top of any page to reach our support team.</dd>
<dt>Company</dt><dd>Resilience Technologies Labs (SMC-Private) Limited, Islamabad, Pakistan</dd>
</dl>
<h2>Before you write</h2><ul><li>For a problem with a question, include the subject, the chapter and a screenshot if possible.</li><li>For payment or subscription questions, use the email address registered on your NET360 account.</li><li>To delete your account and data, see <a href="/delete-account">account deletion</a>.</li></ul>
<p>We usually reply within one to two working days.</p>
</article>`,
}));

console.log(`Wrote ${ARTICLES.length} articles, /learn, /about and /contact to public/`);

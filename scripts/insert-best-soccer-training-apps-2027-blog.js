// Publishes "The Best Soccer Training App for Kids (2027)" to blog_posts.
// Needs DATABASE_URL. Run from the repo root:
//   npx vercel env pull .env.prod.local --environment=production --yes
//   node scripts/insert-best-soccer-training-apps-2027-blog.js
const { neon } = require('@neondatabase/serverless');
require('dotenv').config({ path: '.env.prod.local' });
require('dotenv').config({ path: '.env.local' });
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL not found. Run: npx vercel env pull .env.prod.local --environment=production --yes');
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);

const SLUG = 'best-soccer-training-apps-for-kids-2027';
const SITE = 'https://www.soccer-near-me.com';
const IMG = `${SITE}/blog/best-soccer-training-apps-2027`;
const AST = 'https://www.anytime-soccer.com';
const TITLE = 'The Best Soccer Training App for Kids (2027)';
const EXCERPT =
  'How to pick a soccer training app your child will actually use at home, plus 7 top apps for ages 6 to 17 compared: Anytime Soccer Training, Performix, box-to-box, Techne Futbol, MOJO, Coerver, Beast Mode Soccer Plus and Train Effective.';
const COVER = `${IMG}/kids-soccer-training-app-2027.jpg`;

const faqs = [
  ['What is the best soccer training app for kids?',
    'For kids roughly 6 to 17 training at home, look for short follow-along video sessions they can do alone with one ball. Anytime Soccer Training is built for exactly that, with 5,000+ follow-along videos and a free plan. Older, more advanced players may also like Techne Futbol, Beast Mode Soccer Plus or Train Effective.'],
  ['What is the best free soccer training app?',
    'Anytime Soccer Training has a Free Forever plan with dozens of free videos and a free 7-day training plan. MOJO also offers free drills and practice plans, and the Coerver Coaching app is free to download with a 7-day free trial of its subscription content.'],
  ['Can kids train soccer by themselves?',
    'Yes. With a ball and a small space, kids can build ball mastery, dribbling and first touch on their own. Follow-along videos help because they show exactly what to do and for how long.'],
  ['How many minutes a day should my child train?',
    'Our free plan is built around about 10 minutes a day. Short, consistent sessions beat occasional long ones.'],
  ['Can coaches assign training to their team?',
    'Yes. With Anytime Soccer Training, coaches assign homework and track who completed it. Team pricing is $10 per player per year.'],
  ['What are good alternatives to DribbleUp?',
    'If you want training without buying a special ball, follow-along apps like Anytime Soccer Training or Techne Futbol work with any regular soccer ball.'],
];

const apps = [
  { n: 2, id: 'performix', name: 'Performix', tag: 'Personalized daily sessions (ages 8 to 18)',
    body: "Performix builds a 15-to-30-minute daily session around each player's age, so younger and older kids get different workloads." },
  { n: 3, id: 'box-to-box', name: 'box-to-box', tag: 'AI coach with rep tracking',
    body: 'This app offers drills players can run at home without a coach. Its AI coach counts reps in real time.' },
  { n: 4, id: 'techne-futbol', name: 'Techne Futbol', tag: 'Guided sessions designed by pros', img: 'techne-futbol-app.jpg',
    body: 'Players work through guided sessions on their own with just a ball. Techne says 1,500+ clubs and programs have used it since 2017.' },
  { n: 5, id: 'mojo-and-coerver', name: 'MOJO and Coerver Coaching', tag: 'Free and free-trial options',
    body: 'MOJO offers free drills and practice plans, aimed mainly at coaches. The Coerver Coaching app is free to download, and its player and coaching subscription content comes with a 7-day free trial.' },
  { n: 6, id: 'beast-mode-soccer-plus', name: 'Beast Mode Soccer Plus', tag: 'Individual sessions for older players', img: 'beast-mode-soccer-plus-app.jpg',
    body: 'It has 100+ sessions covering footwork, passing, finishing, first touch and dribbling, plus 10 full programs. Its website lists it at $19.99/month.' },
  { n: 7, id: 'train-effective', name: 'Train Effective', tag: 'Pro-led academy for older players', img: 'train-effective-app.jpg',
    body: 'Train Effective calls itself a digital soccer academy. It offers step-by-step drills by position, fitness and recovery content, and an AI coach.' },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: TITLE,
    description: EXCERPT,
    image: COVER,
    datePublished: '2026-12-08',
    dateModified: '2026-12-08',
    mainEntityOfPage: `${SITE}/blog/${SLUG}`,
    author: { '@type': 'Person', name: 'Sam Maxwell', jobTitle: 'Editor-in-Chief, Soccer Tech Magazine' },
    publisher: { '@type': 'Organization', name: 'Soccer Near Me', url: SITE },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  },
];

const appCard = (a) => `
  <section class="snm-app" id="${a.id}">
    <h3><span class="snm-num">${a.n}.</span> ${esc(a.name)}</h3>
    <span class="snm-pill">${esc(a.tag)}</span>
    ${a.img ? `<figure class="snm-fig"><img src="${IMG}/${a.img}" alt="${esc(a.name)} app screens" width="1200" height="675" loading="lazy"><figcaption>Image: ${esc(a.name)}</figcaption></figure>` : ''}
    <p>${esc(a.body)}</p>
  </section>`;

const content = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
.snm-bsta { font-family: inherit; color: #0F3154; line-height: 1.75; font-size: 1.05rem; }
.snm-bsta * { box-sizing: border-box; }
.snm-bsta p { margin: 0 0 16px; }
.snm-bsta a { color: #DC373E; font-weight: 700; }
.snm-bsta h2 { font-size: 1.6rem; font-weight: 800; margin: 44px 0 16px; line-height: 1.25; color: #0F3154; }
.snm-bsta h2::after { content: ''; display: block; width: 56px; height: 4px; background: #DC373E; border-radius: 2px; margin-top: 10px; }
.snm-bsta h3 { font-size: 1.25rem; font-weight: 800; margin: 0 0 8px; color: #0F3154; }
.snm-hero { width: 100%; height: auto; border-radius: 14px; display: block; margin: 0 0 18px; }
.snm-byline { color: #526275; font-size: .95rem; margin-bottom: 22px; }
.snm-answer { background: #fff; border-top: 6px solid #DC373E; border-radius: 14px; box-shadow: 0 10px 34px rgba(15,49,84,.12); padding: 24px 26px; margin: 0 0 22px; }
.snm-answer-label { color: #DC373E; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; font-size: .85rem; margin-bottom: 6px; }
.snm-answer p { margin: 0; font-size: 1.1rem; }
.snm-toc { background: #F6F8FB; border: 1px solid #DCE3EA; border-radius: 14px; padding: 20px 24px; margin: 0 0 10px; }
.snm-toc-title { font-weight: 800; text-transform: uppercase; letter-spacing: .06em; font-size: .85rem; color: #DC373E; margin-bottom: 8px; }
.snm-toc ol { margin: 0; padding-left: 22px; }
.snm-toc li { margin: 5px 0; font-weight: 700; }
.snm-toc ul { list-style: none; padding-left: 4px; margin: 6px 0; }
.snm-toc ul li { font-weight: 500; font-size: .97rem; margin: 3px 0; }
.snm-toc a { color: #0F3154; text-decoration: none; }
.snm-toc a:hover { color: #DC373E; text-decoration: underline; }
.snm-quote { background: #fff; border-left: 6px solid #DC373E; border-radius: 12px; padding: 22px 24px; box-shadow: 0 4px 18px rgba(15,49,84,.07); }
.snm-quote p:last-child { margin-bottom: 0; }
.snm-highlight { background: #0F3154; color: #fff; border-radius: 12px; padding: 16px 20px; margin-top: 16px; font-weight: 700; font-size: 1.1rem; }
.snm-checks { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.snm-checks li { background: #F6F8FB; border-radius: 12px; padding: 14px 18px 14px 50px; position: relative; }
.snm-checks li::before { content: '\\2713'; position: absolute; left: 16px; top: 14px; width: 24px; height: 24px; border-radius: 50%; background: #DC373E; color: #fff; font-weight: 800; font-size: .85rem; display: flex; align-items: center; justify-content: center; }
.snm-pick { border: 3px solid #0F3154; border-radius: 16px; padding: 26px 26px 22px; position: relative; margin: 26px 0; box-shadow: 0 10px 34px rgba(15,49,84,.1); }
.snm-badge { position: absolute; top: -15px; left: 24px; background: #DC373E; color: #fff; font-weight: 800; font-size: .8rem; letter-spacing: .06em; text-transform: uppercase; padding: 6px 14px; border-radius: 999px; }
.snm-pick ul { list-style: none; padding: 0; margin: 0 0 6px; }
.snm-pick li { padding-left: 28px; position: relative; margin: 8px 0; }
.snm-pick li::before { content: '\\2713'; position: absolute; left: 0; color: #DC373E; font-weight: 800; }
.snm-btn { display: inline-block; background: #DC373E; color: #fff !important; font-weight: 800; padding: 13px 26px; border-radius: 999px; text-decoration: none; margin-top: 10px; }
.snm-btn:hover { background: #b82d33; }
.snm-pill { display: inline-block; background: #ECF1F7; color: #0F3154; font-weight: 700; font-size: .88rem; padding: 4px 12px; border-radius: 999px; margin-bottom: 12px; }
.snm-pick .snm-pill { background: #FDECEC; color: #DC373E; }
.snm-app { background: #fff; border: 1px solid #E3E9F1; border-top: 4px solid #0F3154; border-radius: 14px; padding: 24px 26px; margin: 0 0 20px; }
.snm-app p { margin: 0; color: #3c5068; }
.snm-num { color: #DC373E; }
.snm-fig { margin: 4px 0 14px; border: 1px solid #E3E9F1; border-radius: 12px; overflow: hidden; }
.snm-fig img { width: 100%; height: auto; display: block; margin: 0; border-radius: 0; }
.snm-fig figcaption { font-size: .8rem; color: #6b7a8c; padding: 6px 12px; border-top: 1px solid #eef2f6; }
.snm-note { background: #ECF1F7; border-left: 6px solid #0F3154; border-radius: 12px; padding: 16px 20px; }
.snm-faq { background: #fff; border: 1px solid #E3E9F1; border-radius: 12px; padding: 18px 22px; margin: 0 0 12px; }
.snm-faq h3 { font-size: 1.08rem; margin-bottom: 6px; }
.snm-faq p { margin: 0; color: #3c5068; }
.snm-final { background: #0F3154; color: #fff; border-radius: 16px; padding: 32px 26px; text-align: center; margin-top: 36px; }
.snm-final h2 { color: #fff; margin-top: 0; }
.snm-final h2::after { margin: 10px auto 0; }
.snm-final p { color: rgba(255,255,255,.85); }
.snm-bsta [id] { scroll-margin-top: 90px; }
@media (max-width: 640px) { .snm-bsta h2 { font-size: 1.35rem; } .snm-pick, .snm-app { padding: 20px 18px; } }
</style>

<div class="snm-bsta">
  <img class="snm-hero" src="${COVER}" alt="The Best Soccer Training App for Kids (2027): follow-along videos, structured training plans, track progress, for ages 6 to 17" width="1672" height="941">
  <p class="snm-byline">By <strong>Sam Maxwell</strong>, Editor-in-Chief, Soccer Tech Magazine. Updated December 2026.</p>

  <div class="snm-answer">
    <div class="snm-answer-label">The short answer</div>
    <p>The best soccer training app for kids is one your child can use alone, at home, with only a ball, and will want to open again tomorrow. For most kids ages 6 to 17, that means <strong>short follow-along video sessions</strong> rather than drill libraries they have to sort out for themselves.</p>
  </div>

  <nav class="snm-toc" aria-label="Table of contents">
    <div class="snm-toc-title">In this guide</div>
    <ol>
      <li><a href="#why-follow-along">Why follow-along videos work</a></li>
      <li><a href="#what-to-look-for">What to look for in a soccer training app</a></li>
      <li><a href="#top-apps">The top soccer training apps for kids</a>
        <ul>
          <li><a href="#anytime-soccer-training">1. Anytime Soccer Training</a></li>
          ${apps.map((a) => `<li><a href="#${a.id}">${a.n}. ${esc(a.name)}</a></li>`).join('\n          ')}
        </ul>
      </li>
      <li><a href="#faq">Frequently asked questions</a></li>
      <li><a href="#free-7-day-plan">Try it free for 7 days</a></li>
    </ol>
  </nav>

  <h2 id="why-follow-along">Why Anytime Soccer Training is built around follow-along videos</h2>
  <div class="snm-quote">
    <p>Founder Neil Crawford had no soccer background when his two sons started in rec soccer. He trained them at home, and they went on to play at elite academies.</p>
    <p>His biggest lesson was that kids don't need more drill ideas. They need someone to follow, step by step, for 10 minutes a day. That is what every Anytime Soccer Training video does.</p>
  </div>
  <div class="snm-highlight">Kids don't need more drill ideas. They need someone to follow.</div>

  <h2 id="what-to-look-for">What to look for in a soccer training app for kids</h2>
  <ul class="snm-checks">
    <li><strong>Can they do it alone?</strong> Follow-along videos with timers work better than drill libraries for younger kids.</li>
    <li><strong>Does it fit a small space?</strong> Look for sessions that work in a driveway, backyard or living room with one ball.</li>
    <li><strong>Is there a plan?</strong> A structured program beats a pile of random videos.</li>
    <li><strong>Will the coach see it?</strong> Apps that let a coach assign homework and track it keep kids consistent.</li>
    <li><strong>What does it cost?</strong> Choose an app with a free way to try it first.</li>
  </ul>

  <h2 id="top-apps">The top soccer training apps for kids</h2>

  <section class="snm-pick" id="anytime-soccer-training">
    <span class="snm-badge">Our pick</span>
    <h3><span class="snm-num">1.</span> Anytime Soccer Training</h3>
    <span class="snm-pill">Best for follow-along training at home (ages 6 to 17)</span>
    <figure class="snm-fig"><img src="${IMG}/anytime-soccer-training-app.jpg" alt="Anytime Soccer Training app: follow-along training at home, 5,000+ training videos, coach homework tracking, free plan, best for ages 6 to 17" width="1672" height="941" loading="lazy"><figcaption>Image: Anytime Soccer Training</figcaption></figure>
    <ul>
      <li>5,000+ follow-along training videos with step-by-step demos and timers</li>
      <li>Structured programs, so kids always know what to do next</li>
      <li>Coaches can assign homework and track it for the whole team</li>
      <li>Free Forever plan ($0, dozens of free videos). All Access is $9.89/month or $59.98/year. Teams are $10/player/year. See <a href="${AST}/pricing">pricing</a>.</li>
    </ul>
    <a class="snm-btn" href="${AST}/free-soccer-drills-for-kids">Try the free 7-day plan &rarr;</a>
  </section>
${apps.map(appCard).join('\n')}

  <p class="snm-note"><strong>Looking for a coaching app instead?</strong> Apps for tryouts, scheduling and game stats are a different category. See our <a href="${AST}/blog/best-soccer-coaching-apps-2025">best soccer coaching apps</a> guide.</p>

  <h2 id="faq">Frequently asked questions</h2>
  ${faqs.map(([q, a]) => `<div class="snm-faq"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('\n  ')}

  <div class="snm-final" id="free-7-day-plan">
    <h2>Try it free for 7 days</h2>
    <p>Get a free 7-day training plan with follow-along videos.</p>
    <a class="snm-btn" href="${AST}/free-soccer-drills-for-kids">Start the Free 7-Day Training Plan &rarr;</a>
  </div>
</div>`;

(async () => {
  const existing = await sql`SELECT id FROM blog_posts WHERE slug = ${SLUG}`;
  if (existing.length > 0) {
    await sql`UPDATE blog_posts SET title = ${TITLE}, excerpt = ${EXCERPT}, content = ${content}, cover_image = ${COVER} WHERE slug = ${SLUG}`;
    console.log('Updated existing post:', SLUG);
    return;
  }
  const ids = await sql`SELECT id FROM blog_posts`;
  let n = 1;
  const taken = new Set(ids.map((r) => r.id));
  while (taken.has(`b${n}`)) n++;
  const result = await sql`INSERT INTO blog_posts (id, slug, title, excerpt, content, category, date, read_time, featured, cover_image)
    VALUES (${`b${n}`}, ${SLUG}, ${TITLE}, ${EXCERPT}, ${content}, 'Training', 'Dec 8, 2026', '7 min', false, ${COVER})
    RETURNING id, slug, title`;
  console.log('Created:', JSON.stringify(result[0]));
})();

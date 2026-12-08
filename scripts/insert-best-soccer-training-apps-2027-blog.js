// Publishes "Soccer Training Apps for Kids: Quick Picks for Parents (2027)" to blog_posts.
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
const TITLE = 'Soccer Training Apps for Kids: Quick Picks for Parents (2027)';
const EXCERPT =
  'A quick parent guide to 7 soccer training apps for kids: the age each one suits, what it costs and what equipment your child needs, so you can pick one in a few minutes.';
const FULL_GUIDE = `${AST}/best-soccer-training-app-for-kids`;
const COVER = `${IMG}/kids-soccer-training-app-2027.jpg`;

const faqs = [
  ['Which soccer training app is best for a younger child?',
    'For younger kids, pick an app with short follow-along videos they can copy on their own with one ball. Anytime Soccer Training is made for ages 6 to 17. Some apps, like Performix (ages 8 to 18), start older, and others, like Train Effective, have longer sessions that suit teens.'],
  ['How much do soccer training apps for kids cost?',
    'It varies. Anytime Soccer Training has a free plan, and All Access is $9.89/month or $59.98/year. Beast Mode Soccer Plus lists $19.99/month on its website. MOJO offers free drills, and the Coerver Coaching app is free to download with a 7-day free trial. For other apps, check the App Store or Google Play for current prices.'],
  ['What equipment does my child need?',
    'For most apps, a ball, a phone or tablet and a small space are enough. Some apps ask for more: some Beast Mode Soccer Plus sessions call for cones, several balls or a goal.'],
  ['Can I try an app before paying?',
    'Yes, several have a free way in. Anytime Soccer Training has a free plan and a free 7-day training plan, MOJO has free drills, and Coerver Coaching has a 7-day free trial.'],
  ['Where can I read a more detailed comparison?',
    'Our full guide, The Best Soccer Training App for Kids (2027) on anytime-soccer.com, covers each app in more depth, including what to look for and which features matter most.'],
];

const apps = [
  { n: 2, id: 'performix', age: '8 to 18', cost: 'Check the App Store or Google Play', need: 'A ball and a phone or tablet', name: 'Performix', tag: 'Personalized daily sessions (ages 8 to 18)',
    points: ['Built for young players ages 8 to 18', "Builds a fresh, personalized daily session around each player's age", 'Sessions run 15 to 30 minutes, so younger and older kids get different workloads'],
    bestFor: 'Families who want a new daily session picked for their child automatically.',
    keepInMind: 'It starts at age 8, so it is not aimed at the youngest players.',
    links: [['Visit Performix', 'https://performixsoccer.com']] },
  { n: 3, id: 'box-to-box', age: 'Not listed by the app', cost: 'Check Google Play', need: 'A ball and a phone', name: 'box-to-box', tag: 'AI coach with rep tracking',
    points: ['Drills players can run at home without a coach', 'AI coach gives coaching instructions during the session', 'Counts reps in real time, so players do not have to count'],
    bestFor: 'Players who train alone and want instant feedback on their reps.',
    keepInMind: 'Check what setup the AI rep tracking needs before the first session.',
    links: [['See box-to-box on Google Play', 'https://play.google.com/store/apps/details?id=de.streetkickers']] },
  { n: 4, id: 'techne-futbol', age: 'Not listed by the app', cost: 'Check the App Store or Google Play', need: 'Just a ball', name: 'Techne Futbol', tag: 'Guided sessions designed by pros', img: 'techne-futbol-app.jpg',
    points: ['Soccer training app designed by pro players and coaches', 'Classes, guided sessions and training programs players do on their own with just a ball', 'Focus on touch, control, passing and shooting', 'Players can measure their progress in the app', 'Techne says 1,500+ clubs and programs have used it since 2017'],
    bestFor: 'Players who want guided solo sessions and a clear program to follow.',
    keepInMind: 'Check the current price in the App Store or Google Play before you subscribe.',
    links: [['Visit Techne Futbol', 'https://www.technefutbol.com']] },
  { n: 5, id: 'mojo-and-coerver', age: 'Coerver: 5 to 18. MOJO: made for youth coaches', cost: 'MOJO: free drills. Coerver: free download, 7-day free trial', need: 'A ball (MOJO plans are for team practices)', name: 'MOJO and Coerver Coaching', tag: 'Free and free-trial options',
    points: ['MOJO: hundreds of free youth soccer drills and practice plans, aimed mainly at coaches', 'MOJO: build age-appropriate practices at the tap of a button', 'Coerver Coaching: app aimed at players ages 5 to 18', 'Coerver Coaching: free to download, with a 7-day free trial of its player and coaching subscription content'],
    bestFor: 'Parent coaches and volunteers who want free drills and practice ideas.',
    keepInMind: 'MOJO is built mainly for coaches running team practices, not for kids training alone.',
    links: [['Visit MOJO', 'https://mojo.sport'], ['Visit Coerver Coaching', 'https://www.coerver.com']] },
  { n: 6, id: 'beast-mode-soccer-plus', age: 'Older players', cost: '$19.99/month (listed on its website)', need: 'Some sessions need cones, several balls or a goal', name: 'Beast Mode Soccer Plus', tag: 'Individual sessions for older players', img: 'beast-mode-soccer-plus-app.jpg',
    points: ['100+ sessions covering footwork, passing, finishing, first touch and dribbling', '10 full training programs', 'Each session lists the equipment needed up front', 'Its website lists it at $19.99/month'],
    bestFor: 'Older, motivated players who have space and some equipment to train with.',
    keepInMind: 'Some sessions call for extras like cones, several balls or a goal, so check the equipment list first.',
    links: [['Visit Beast Mode Soccer', 'https://beastmodesoccer.com']] },
  { n: 7, id: 'train-effective', age: 'Teens and advanced players', cost: 'Free download, full access on Pro plans', need: 'Time for 20-to-60-minute sessions', name: 'Train Effective', tag: 'Pro-led academy for older players', img: 'train-effective-app.jpg',
    points: ['Calls itself a digital soccer academy', 'Step-by-step drills by position, plus fitness and recovery content', 'Training plans from 1 to 12 weeks and sessions of 20 to 60 minutes', 'Technical drills and an AI coach', 'Free to download, with full access on its Pro plans'],
    bestFor: 'Teens and advanced players who want longer sessions and position-specific work.',
    keepInMind: 'Sessions run 20 to 60 minutes, which can be a lot for younger kids.',
    links: [['See Train Effective on Google Play', 'https://play.google.com/store/apps/details?id=com.traineffective']] },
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
    author: { '@type': 'Person', name: 'Sam Maxwell', jobTitle: 'Editor-in-Chief, Soccer Tech Magazine', image: `${IMG}/sam-maxwell.jpg` },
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
    <div class="snm-quick"><div><span>Age</span>${esc(a.age)}</div><div><span>Cost</span>${esc(a.cost)}</div><div><span>What you need</span>${esc(a.need)}</div></div>
    <div class="snm-facts"><p><strong>Good for:</strong> ${esc(a.bestFor)}</p><p><strong>Heads up:</strong> ${esc(a.keepInMind)}</p></div>
    <p class="snm-links">${a.links.map(([label, href]) => `<a class="snm-visit" href="${href}" target="_blank" rel="nofollow noopener noreferrer">${esc(label)} &rarr;</a>`).join(' ')}</p>
    ${a.img ? `<figure class="snm-fig"><img src="${IMG}/${a.img}" alt="${esc(a.name)} app screens" width="1200" height="675" loading="lazy"><figcaption>Image: ${esc(a.name)}</figcaption></figure>` : ''}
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
.snm-toc { background: #0F3154; color: #fff; border-radius: 16px; padding: 24px 26px; margin: 0 0 10px; }
.snm-toc-title { font-weight: 800; text-transform: uppercase; letter-spacing: .08em; font-size: .85rem; color: #FFC845; margin-bottom: 12px; }
.snm-toc ol { list-style: none; margin: 0; padding: 0; counter-reset: toc; }
.snm-toc ol > li { counter-increment: toc; position: relative; padding-left: 42px; margin: 12px 0; font-weight: 700; }
.snm-toc ol > li::before { content: counter(toc); position: absolute; left: 0; top: 0; width: 28px; height: 28px; border-radius: 50%; background: #DC373E; color: #fff; font-size: .85rem; font-weight: 800; display: flex; align-items: center; justify-content: center; }
.snm-toc ul { list-style: none; margin: 10px 0 4px; padding: 12px 16px; background: rgba(255,255,255,.08); border-left: 4px solid #DC373E; border-radius: 10px; }
.snm-toc ul li { font-weight: 500; font-size: .97rem; margin: 4px 0; padding-left: 16px; position: relative; }
.snm-toc ul li::before { content: '\\203A'; position: absolute; left: 0; color: #FFC845; font-weight: 800; }
.snm-toc a { color: #fff !important; text-decoration: none; }
.snm-toc ul a { color: rgba(255,255,255,.88) !important; font-weight: 500; }
.snm-toc a:hover { color: #FFC845 !important; text-decoration: underline; }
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
.snm-app p { margin: 0 0 12px; color: #3c5068; }
.snm-points { list-style: none; padding: 0; margin: 0 0 14px; }
.snm-points li { padding-left: 28px; position: relative; margin: 8px 0; color: #3c5068; }
.snm-points li::before { content: '\\2713'; position: absolute; left: 0; color: #DC373E; font-weight: 800; }
.snm-quick { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0 0 14px; }
.snm-quick div { background: #ECF1F7; border-radius: 10px; padding: 10px 12px; font-size: .93rem; color: #0F3154; font-weight: 600; line-height: 1.45; }
.snm-quick span { display: block; color: #DC373E; font-size: .72rem; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; margin-bottom: 2px; }
.snm-table { width: 100%; border-collapse: collapse; font-size: .95rem; margin: 0 0 10px; }
.snm-table th { background: #0F3154; color: #fff; text-align: left; padding: 10px 12px; }
.snm-table td { padding: 10px 12px; border-bottom: 1px solid #E3E9F1; vertical-align: top; }
.snm-table tr:nth-child(even) td { background: #F6F8FB; }
.snm-table a { color: #0F3154; }
.snm-tablewrap { overflow-x: auto; border-radius: 12px; border: 1px solid #E3E9F1; margin-bottom: 18px; }
.snm-guide { background: #FDECEC; border-left: 6px solid #DC373E; border-radius: 12px; padding: 16px 20px; margin: 0 0 18px; }
@media (max-width: 640px) { .snm-quick { grid-template-columns: 1fr; } }
.snm-facts { background: #F6F8FB; border-radius: 10px; padding: 12px 16px; margin: 0 0 14px; }
.snm-facts p { margin: 4px 0; }
.snm-links { display: flex; flex-wrap: wrap; gap: 10px; }
.snm-visit { display: inline-block; border: 2px solid #0F3154; color: #0F3154 !important; font-weight: 700; font-size: .92rem; padding: 8px 16px; border-radius: 999px; text-decoration: none; }
.snm-visit:hover { background: #0F3154; color: #fff !important; }
.snm-about { display: flex; gap: 22px; align-items: center; border: 1px solid #DCE3EA; border-radius: 16px; padding: 24px 26px; margin-top: 30px; }
.snm-about img { width: 110px; height: 110px; border-radius: 50%; object-fit: cover; flex-shrink: 0; margin: 0; }
.snm-about-label { color: #DC373E; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; font-size: .8rem; }
.snm-about h2 { margin: 2px 0 0; font-size: 1.35rem; }
.snm-about h2::after { display: none; }
.snm-about-title { color: #526275; font-weight: 600; margin: 0 0 8px !important; }
@media (max-width: 640px) { .snm-about { flex-direction: column; text-align: center; } }
.snm-num { color: #DC373E; }
.snm-fig { margin: 4px 0 0; border: 1px solid #E3E9F1; border-radius: 12px; overflow: hidden; }
.snm-fig img { width: 100%; height: auto; display: block; margin: 0; border-radius: 0; }
.snm-fig figcaption { font-size: .8rem; color: #6b7a8c; padding: 6px 12px; border-top: 1px solid #eef2f6; }
.snm-note { background: #ECF1F7; border-left: 6px solid #0F3154; border-radius: 12px; padding: 16px 20px; margin-bottom: 0; }
.snm-note + h2 { margin-top: 28px; }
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
    <div class="snm-answer-label">Quick pick</div>
    <p>Short on time? For kids ages 6 to 17 training at home with one ball, start with <strong>Anytime Soccer Training's free plan</strong>. Older, more advanced players who want longer sessions can also look at Train Effective or Beast Mode Soccer Plus.</p>
  </div>

  <p class="snm-guide">This is the short version for busy parents. For the full comparison, read <a href="${FULL_GUIDE}">The Best Soccer Training App for Kids (2027)</a> on anytime-soccer.com.</p>

  <nav class="snm-toc" aria-label="Table of contents">
    <div class="snm-toc-title">In this guide</div>
    <ol>
      <li><a href="#at-a-glance">The apps at a glance</a></li>
      <li><a href="#quick-picks">Quick picks for parents</a>
        <ul>
          <li><a href="#anytime-soccer-training">1. Anytime Soccer Training</a></li>
          ${apps.map((a) => `<li><a href="#${a.id}">${a.n}. ${esc(a.name)}</a></li>`).join('\n          ')}
        </ul>
      </li>
      <li><a href="#faq">Parent questions</a></li>
      <li><a href="#free-7-day-plan">Try it free for 7 days</a></li>
    </ol>
  </nav>

  <h2 id="at-a-glance">The apps at a glance</h2>
  <div class="snm-tablewrap"><table class="snm-table">
    <thead><tr><th>App</th><th>Age</th><th>Cost</th><th>What you need</th></tr></thead>
    <tbody>
      <tr><td><a href="#anytime-soccer-training">Anytime Soccer Training</a></td><td>6 to 17</td><td>Free plan; All Access $9.89/month or $59.98/year</td><td>One ball and a small space</td></tr>
      ${apps.map((a) => `<tr><td><a href="#${a.id}">${esc(a.name)}</a></td><td>${esc(a.age)}</td><td>${esc(a.cost)}</td><td>${esc(a.need)}</td></tr>`).join('\n      ')}
    </tbody>
  </table></div>

  <h2 id="quick-picks">Quick picks for parents</h2>

  <section class="snm-pick" id="anytime-soccer-training">
    <span class="snm-badge">Our pick</span>
    <h3><span class="snm-num">1.</span> Anytime Soccer Training</h3>
    <span class="snm-pill">Best for follow-along training at home (ages 6 to 17)</span>
    <div class="snm-quick"><div><span>Age</span>6 to 17</div><div><span>Cost</span>Free plan; All Access $9.89/month or $59.98/year</div><div><span>What you need</span>One ball and a small space</div></div>
    <div class="snm-facts"><p><strong>Good for:</strong> Kids who need someone to follow. Every session is a follow-along video with step-by-step demos and timers, from a library of 5,000+ videos.</p><p><strong>Coaches:</strong> Assign homework and see who completed it. Teams are $10/player/year. See <a href="${AST}/pricing">pricing</a>.</p></div>
    <a class="snm-btn" href="${AST}/free-soccer-drills-for-kids">Try the free 7-day plan &rarr;</a>
    <figure class="snm-fig" style="margin-top:16px"><img src="${IMG}/anytime-soccer-training-app.jpg" alt="Anytime Soccer Training app: follow-along training at home, 5,000+ training videos, coach homework tracking, free plan, best for ages 6 to 17" width="1672" height="941" loading="lazy"><figcaption>Image: Anytime Soccer Training</figcaption></figure>
  </section>
${apps.map(appCard).join('\n')}

  <p class="snm-note"><strong>Looking for a coaching app instead?</strong> Apps for tryouts, scheduling and game stats are a different category. See our <a href="${AST}/blog/best-soccer-coaching-apps-2025">best soccer coaching apps</a> guide.</p>

  <p class="snm-guide">Want more detail on each app? Read the full guide: <a href="${FULL_GUIDE}">The Best Soccer Training App for Kids (2027)</a>.</p>

  <h2 id="faq">Parent questions</h2>
  ${faqs.map(([q, a]) => `<div class="snm-faq"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('\n  ')}

  <div class="snm-final" id="free-7-day-plan">
    <h2>Try it free for 7 days</h2>
    <p>Get a free 7-day training plan with follow-along videos.</p>
    <a class="snm-btn" href="${AST}/free-soccer-drills-for-kids">Start the Free 7-Day Training Plan &rarr;</a>
  </div>

  <div class="snm-about" id="about-the-author">
    <img src="${IMG}/sam-maxwell.jpg" alt="Sam Maxwell, Editor-in-Chief, Soccer Tech Magazine" width="320" height="320" loading="lazy">
    <div>
      <div class="snm-about-label">About the author</div>
      <h2>Sam Maxwell</h2>
      <p class="snm-about-title">Editor-in-Chief, Soccer Tech Magazine</p>
      <p style="margin:0">Sam Maxwell is the Editor-in-Chief of Soccer Tech Magazine and wrote this quick guide to soccer training apps for kids.</p>
    </div>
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

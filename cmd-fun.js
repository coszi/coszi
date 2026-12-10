const { getJson, pick, rand } = require('./util');

const HUGOT = [
  'Sana all may kasama sa dilim… ako, may kasama rin — mga lamok.',
  'Hindi ako marupok, madali lang talaga akong kausapin nang maayos.',
  'Mahirap mag-move on kapag ang dami mong memories sa gallery pero walang laman ang chat.',
  'Parang WiFi ka — kahit malayo, hinahanap-hanap kita.',
  'Ang pag-ibig parang load: pag naubos, magpa-register ka ulit.',
  'Seen zone ka na naman, pero ako pa rin ang nagti-typing.',
  'Di ako Google pero kaya kitang hanapin kahit saan.',
  'Kung ang puso ko ay app, ikaw ang notification na lagi kong hinihintay.',
];
const BANAT = [
  'Pwede ba kitang tawagan? Kasi nawala ang number ng puso ko — ikaw lang may hawak.',
  'Are you a charger? Kasi nawawalan ako ng buhay kapag wala ka.',
  'Pagod ka na ba? Kasi buong araw kang tumatakbo sa isip ko.',
  'Bawal ba mag-selfie dito? Kasi gusto kong i-capture ka.',
  'Cellphone ka ba? Kasi kahit saan ako magpunta, dala kita.',
  'May lahi ka bang magnet? Kasi hatak na hatak ako sa iyo.',
];
const TRUTH = ['Ano ang pinakahuling kasinungalingan mo?', 'Sino ang crush mo ngayon?', 'Ano ang pinaka-nakakahiyang nangyari sa iyo?', 'Anong lihim mo ang walang nakakaalam?', 'Ano ang pinakamalaking pangarap mo?', 'Sino ang huling taong in-stalk mo online?'];
const DARE = ['Mag-send ng voice message na kumakanta.', 'Palitan ang profile picture mo ng meme ng 1 oras.', 'Mag-post ng nakakatawang selfie sa story.', 'I-text ang crush mo ng "hi" (o ang nanay mo).', 'Gumawa ng 10 push-ups ngayon na.', 'Sabihin ang alphabet nang pabaliktad.'];
const WYR = ['Would you rather mawalan ng internet o mawalan ng pagkain ng isang linggo?', 'Would you rather laging maaga o laging late?', 'Would you rather marunong sa lahat ng instrument o lahat ng sport?', 'Would you rather makabasa ng isip o makalipad?', 'Would you rather mayaman pero mag-isa o simple pero masaya kasama ang lahat?'];
const COMPLIMENTS = ['You light up every chat! ✨', 'Your energy is contagious.', 'You make hard things look easy.', 'Ang bait mo, promise.', 'You have a great sense of humor.', 'The world is better with you in it.'];
const FORTUNES = ['A pleasant surprise is waiting for you.', 'Good things come to those who keep trying.', 'Your hard work will pay off soon.', 'An old friend will reach out.', 'Take the leap — the net will appear.', 'Today is a good day to start.'];
const BALL = ['Yes!', 'No.', 'Maybe…', 'Definitely!', 'Ask again later.', 'Very doubtful.', 'Without a doubt.', 'Outlook not so good.', 'Absolutely not.', 'Signs point to yes.'];

const list = (name, arr, emoji, description, aliases = []) => ({
  name, aliases, category: 'fun', cooldown: 2, description,
  async run(ctx) { return ctx.reply(`${emoji} ${pick(arr)}`); },
});
const api = (name, description, fetcher, aliases = []) => ({
  name, aliases, category: 'fun', cooldown: 4, description,
  async run(ctx) {
    try { return ctx.reply(await fetcher(ctx)); } catch (e) { return ctx.reply('⚠️ The service is busy right now. Try again in a bit.'); }
  },
});
const hash = (s) => [...s.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

module.exports = [
  list('hugot', HUGOT, '💔', 'Random hugot line'),
  list('banat', BANAT, '😏', 'Random pick-up line', ['pickup']),
  list('truth', TRUTH, '🤔', 'Truth question'),
  list('dare', DARE, '😈', 'Dare challenge'),
  list('wyr', WYR, '🤷', 'Would you rather', ['wouldyourather']),
  list('compliment', COMPLIMENTS, '💐', 'Get a compliment'),
  list('fortune', FORTUNES, '🔮', 'Your fortune'),
  api('joke', 'Random joke', async () => { const j = await getJson('https://official-joke-api.appspot.com/random_joke'); return `😂 ${j.setup}\n\n${j.punchline}`; }),
  api('dadjoke', 'Random dad joke', async () => { const j = await getJson('https://icanhazdadjoke.com/', { headers: { Accept: 'application/json' } }); return `👨 ${j.joke}`; }),
  api('fact', 'Random fun fact', async () => { const j = await getJson('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en'); return `🧠 ${j.text}`; }),
  api('quote', 'Inspirational quote', async () => { const j = await getJson('https://zenquotes.io/api/random'); return `💬 "${j[0].q}"\n— ${j[0].a}`; }),
  api('advice', 'Random advice', async () => { const j = await getJson('https://api.adviceslip.com/advice'); return `💡 ${j.slip.advice}`; }),
  api('roast', 'Light-hearted roast', async () => { const j = await getJson('https://evilinsult.com/generate_insult.php?lang=en&type=json'); return `🔥 ${j.insult}`; }),
  {
    name: '8ball', aliases: ['eightball'], category: 'fun', cooldown: 2, usage: '8ball <question>', description: 'Ask the magic 8-ball',
    async run(ctx) {
      if (!ctx.args.length) return ctx.reply(`Usage: ${ctx.prefix}8ball Will I pass?`);
      return ctx.reply(`🎱 ${pick(BALL)}`);
    },
  },
  {
    name: 'choose', aliases: ['pick'], category: 'fun', cooldown: 2, usage: 'choose a | b | c', description: 'Pick one option (separate with |)',
    async run(ctx) {
      const o = ctx.args.join(' ').split('|').map((s) => s.trim()).filter(Boolean);
      if (o.length < 2) return ctx.reply(`Usage: ${ctx.prefix}choose pizza | burger | adobo`);
      return ctx.reply(`🤔 I choose: ${pick(o)}`);
    },
  },
  {
    name: 'ship', aliases: ['love'], category: 'fun', cooldown: 3, usage: 'ship <name1> | <name2>', description: 'Love compatibility',
    async run(ctx) {
      const [a, b] = ctx.args.join(' ').split('|').map((s) => s.trim());
      if (!a || !b) return ctx.reply(`Usage: ${ctx.prefix}ship Juan | Maria`);
      const pct = hash([a, b].map((x) => x.toLowerCase()).sort().join('+')) % 101;
      const bar = '❤️'.repeat(Math.round(pct / 10)) + '🖤'.repeat(10 - Math.round(pct / 10));
      return ctx.reply(`💘 ${a} + ${b}\n${bar}\n${pct}% compatible`);
    },
  },
  {
    name: 'rate', category: 'fun', cooldown: 3, usage: 'rate <anything>', description: 'Rate anything out of 10',
    async run(ctx) {
      const t = ctx.args.join(' ');
      if (!t) return ctx.reply(`Usage: ${ctx.prefix}rate my cooking`);
      return ctx.reply(`⭐ I rate "${t}" a ${hash(t) % 11}/10`);
    },
  },
  {
    name: 'iq', category: 'fun', cooldown: 3, description: 'Fake (but fun) IQ test',
    async run(ctx) { return ctx.reply(`🧠 Your IQ today: ${rand(60, 160)}`); },
  },
];

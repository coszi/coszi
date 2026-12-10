// Games that span several messages. They use ctx.setSession(...) and an onSession handler.
const { parseBet, fmt, addWin, addLoss } = require('./eco');
const { getJson, rand, pick, shuffle } = require('./util');

const WORDS = ['adobo', 'sinigang', 'mabuhay', 'tagalog', 'manila', 'pandesal', 'jeepney', 'barangay', 'bayanihan', 'computer', 'keyboard', 'internet', 'messenger', 'python', 'javascript', 'elephant', 'mountain', 'rainbow', 'umbrella', 'guitar', 'chocolate', 'butterfly', 'telescope', 'volcano', 'friendship', 'adventure'];
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

// ---------- guess ----------
const guess = {
  name: 'guess', aliases: ['guessnumber'], category: 'games', cooldown: 5, usage: 'guess [max]',
  description: 'Guess the secret number in 7 tries',
  async run(ctx) {
    const max = Math.min(1000, Math.max(10, parseInt(ctx.args[0], 10) || 100));
    ctx.setSession({ secret: rand(1, max), max, tries: 0 });
    return ctx.reply(`🔢 I'm thinking of a number from 1 to ${max}. You have 7 tries!\n(Type "cancel" to quit.)`);
  },
  async onSession(ctx, d) {
    const n = parseInt(ctx.text, 10);
    if (Number.isNaN(n)) return ctx.reply('Send a number, or "cancel" to quit.');
    d.tries++;
    if (n === d.secret) {
      const r = 100 + (8 - d.tries) * 50;
      ctx.clearSession();
      ctx.user.money += r;
      addWin(ctx.user);
      return ctx.reply(`🎉 Correct! It was ${d.secret}. +${fmt(r)}`);
    }
    if (d.tries >= 7) {
      ctx.clearSession();
      addLoss(ctx.user);
      return ctx.reply(`😢 Out of tries! The number was ${d.secret}.`);
    }
    ctx.save();
    return ctx.reply(`${n < d.secret ? '⬆️ Higher' : '⬇️ Lower'} (${7 - d.tries} tries left)`);
  },
};

// ---------- hangman ----------
const show = (d) => d.word.split('').map((c) => (d.guessed.includes(c) ? c : '_')).join(' ');
const hangman = {
  name: 'hangman', aliases: ['hm'], category: 'games', cooldown: 5, description: 'Guess the word letter by letter',
  async run(ctx) {
    const d = { word: pick(WORDS), guessed: [], lives: 6 };
    ctx.setSession(d);
    return ctx.reply(`🔤 Hangman!\n\n${show(d)}\n\n❤️ Lives: ${d.lives}\nSend a letter (or the whole word). "cancel" to quit.`);
  },
  async onSession(ctx, d) {
    const t = ctx.text.toLowerCase().trim();
    if (!/^[a-z]+$/.test(t)) return ctx.reply('Send a single letter or a word (a-z only).');
    if (t.length > 1) {
      if (t === d.word) { d.guessed = [...new Set(d.word)]; } else d.lives--;
    } else if (d.guessed.includes(t)) {
      return ctx.reply(`You already tried "${t}".`);
    } else {
      d.guessed.push(t);
      if (!d.word.includes(t)) d.lives--;
    }
    const won = d.word.split('').every((c) => d.guessed.includes(c));
    if (won) {
      const r = 150 + d.lives * 30;
      ctx.clearSession();
      ctx.user.money += r;
      addWin(ctx.user);
      return ctx.reply(`🎉 You got it: ${d.word}! +${fmt(r)}`);
    }
    if (d.lives <= 0) {
      ctx.clearSession();
      addLoss(ctx.user);
      return ctx.reply(`💀 Game over! The word was "${d.word}".`);
    }
    ctx.save();
    return ctx.reply(`${show(d)}\n\n❤️ Lives: ${d.lives}\nTried: ${d.guessed.join(', ') || '-'}`);
  },
};

// ---------- trivia ----------
const FALLBACK = [
  { q: 'What is the capital of the Philippines?', c: 'Manila', w: ['Cebu', 'Davao', 'Baguio'] },
  { q: 'Who is the national hero of the Philippines?', c: 'Jose Rizal', w: ['Andres Bonifacio', 'Emilio Aguinaldo', 'Apolinario Mabini'] },
  { q: 'How many islands are in the Philippines (approx.)?', c: '7,641', w: ['1,000', '3,500', '12,000'] },
  { q: 'What is the largest planet in our solar system?', c: 'Jupiter', w: ['Saturn', 'Neptune', 'Earth'] },
  { q: 'How many continents are there?', c: '7', w: ['5', '6', '8'] },
];
async function fetchQuestion() {
  try {
    const j = await getJson('https://opentdb.com/api.php?amount=1&type=multiple&encode=base64');
    const r = j.results[0];
    const d = (s) => Buffer.from(s, 'base64').toString('utf8');
    return { q: d(r.question), c: d(r.correct_answer), w: r.incorrect_answers.map(d) };
  } catch (e) {
    return pick(FALLBACK);
  }
}
const trivia = {
  name: 'trivia', aliases: ['quiz'], category: 'games', cooldown: 6, description: 'Answer a trivia question (+200 coins)',
  async run(ctx) {
    const q = await fetchQuestion();
    const opts = shuffle([q.c, ...q.w]);
    ctx.setSession({ answer: opts.indexOf(q.c), opts });
    return ctx.reply(`❓ ${q.q}\n\n` + opts.map((o, i) => `${'ABCD'[i]}. ${o}`).join('\n'), ['A', 'B', 'C', 'D']);
  },
  async onSession(ctx, d) {
    const t = ctx.text.trim().toLowerCase();
    let idx = 'abcd'.indexOf(t.length === 1 ? t : '#');
    if (idx < 0) idx = d.opts.findIndex((o) => o.toLowerCase() === t);
    if (idx < 0) return ctx.reply('Answer with A, B, C or D.', ['A', 'B', 'C', 'D']);
    ctx.clearSession();
    if (idx === d.answer) {
      ctx.user.money += 200;
      addWin(ctx.user);
      return ctx.reply(`✅ Correct! +${fmt(200)}`, [{ title: '🔁 Again', cmd: 'trivia' }]);
    }
    addLoss(ctx.user);
    return ctx.reply(`❌ Wrong! The answer was ${'ABCD'[d.answer]}. ${d.opts[d.answer]}`, [{ title: '🔁 Again', cmd: 'trivia' }]);
  },
};

// ---------- blackjack ----------
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const newDeck = () => shuffle(RANKS.flatMap((r) => [r, r, r, r]));
const total = (h) => {
  let t = 0, aces = 0;
  for (const c of h) {
    if (c === 'A') { aces++; t += 11; } else if (['J', 'Q', 'K'].includes(c)) t += 10; else t += +c;
  }
  while (t > 21 && aces) { t -= 10; aces--; }
  return t;
};
const hand = (h) => `${h.join(' ')} (${total(h)})`;
const bjQuick = (can2x) => [{ title: 'Hit', text: 'hit' }, { title: 'Stand', text: 'stand' }, ...(can2x ? [{ title: 'Double', text: 'double' }] : [])];

function bjFinish(ctx, d, result, note) {
  ctx.clearSession();
  if (result === 'win') { ctx.user.money += d.bet * 2; addWin(ctx.user); }
  else if (result === 'bj') { ctx.user.money += Math.floor(d.bet * 2.5); addWin(ctx.user); }
  else if (result === 'push') ctx.user.money += d.bet;
  else addLoss(ctx.user);
  const delta = { win: `+${fmt(d.bet)}`, bj: `+${fmt(Math.floor(d.bet * 1.5))}`, push: 'bet returned', lose: `-${fmt(d.bet)}` }[result];
  return ctx.reply(`🃏 ${note}\n\nYou: ${hand(d.p)}\nDealer: ${hand(d.d)}\n\n${delta} • Wallet: ${fmt(ctx.user.money)}`, [{ title: '🔁 Again', text: `${ctx.prefix}blackjack ${d.bet}` }]);
}

const blackjack = {
  name: 'blackjack', aliases: ['bj'], category: 'games', cooldown: 4, usage: 'blackjack <bet>', description: 'Beat the dealer to 21 (blackjack pays 3:2)',
  async run(ctx) {
    const bet = parseBet(ctx.user, ctx.args[0]);
    if (bet.err) { ctx.resetCooldown(); return ctx.reply('❌ ' + bet.err); }
    ctx.user.money -= bet.amount;
    const deck = newDeck();
    const d = { deck, p: [deck.pop(), deck.pop()], d: [deck.pop(), deck.pop()], bet: bet.amount };
    ctx.setSession(d);
    if (total(d.p) === 21) return bjFinish(ctx, d, total(d.d) === 21 ? 'push' : 'bj', 'Blackjack! 🎉');
    return ctx.reply(`🃏 Blackjack — bet ${fmt(d.bet)}\n\nYou: ${hand(d.p)}\nDealer: ${d.d[0]} ?`, bjQuick(ctx.user.money >= d.bet));
  },
  async onSession(ctx, d) {
    const t = ctx.text.trim().toLowerCase();
    const stand = () => {
      while (total(d.d) < 17) d.d.push(d.deck.pop());
      const p = total(d.p), dl = total(d.d);
      if (dl > 21) return bjFinish(ctx, d, 'win', 'Dealer busts!');
      if (p > dl) return bjFinish(ctx, d, 'win', 'You win!');
      if (p === dl) return bjFinish(ctx, d, 'push', 'Push.');
      return bjFinish(ctx, d, 'lose', 'Dealer wins.');
    };
    if (['hit', 'h'].includes(t)) {
      d.p.push(d.deck.pop());
      if (total(d.p) > 21) return bjFinish(ctx, d, 'lose', 'Bust!');
      if (total(d.p) === 21) return stand();
      ctx.save();
      return ctx.reply(`You: ${hand(d.p)}\nDealer: ${d.d[0]} ?`, bjQuick(false));
    }
    if (['stand', 's'].includes(t)) return stand();
    if (['double', 'd'].includes(t)) {
      if (d.p.length !== 2 || ctx.user.money < d.bet) return ctx.reply('You can only double on your first move with enough coins.', bjQuick(false));
      ctx.user.money -= d.bet;
      d.bet *= 2;
      d.p.push(d.deck.pop());
      if (total(d.p) > 21) return bjFinish(ctx, d, 'lose', 'Bust!');
      return stand();
    }
    return ctx.reply('Choose: hit, stand or double.', bjQuick(d.p.length === 2 && ctx.user.money >= d.bet));
  },
};

// ---------- tic tac toe ----------
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = (b) => { for (const [a, c, e] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[e]) return b[a]; return b.every(Boolean) ? 'draw' : null; };
const draw = (b) => [0, 1, 2].map((r) => [0, 1, 2].map((c) => ({ X: '❌', O: '⭕' }[b[r * 3 + c]] || NUM[r * 3 + c])).join('')).join('\n');
function minimax(b, turn) {
  const w = winner(b);
  if (w === 'O') return 1;
  if (w === 'X') return -1;
  if (w === 'draw') return 0;
  const scores = [];
  b.forEach((v, i) => { if (!v) { b[i] = turn; scores.push(minimax(b, turn === 'O' ? 'X' : 'O')); b[i] = ''; } });
  return turn === 'O' ? Math.max(...scores) : Math.min(...scores);
}
function botMove(b) {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (Math.random() < 0.3) return pick(free);
  let best = -2, mv = free[0];
  for (const i of free) { b[i] = 'O'; const s = minimax(b, 'X'); b[i] = ''; if (s > best) { best = s; mv = i; } }
  return mv;
}
const tictactoe = {
  name: 'tictactoe', aliases: ['ttt'], category: 'games', cooldown: 5, description: 'Play tic-tac-toe vs the bot (you are ❌)',
  async run(ctx) {
    ctx.setSession({ b: Array(9).fill('') });
    return ctx.reply(`❌⭕ Tic-Tac-Toe — you are ❌\n\n${draw(Array(9).fill(''))}\n\nSend a number 1-9.`);
  },
  async onSession(ctx, d) {
    const n = parseInt(ctx.text, 10) - 1;
    if (!(n >= 0 && n <= 8) || d.b[n]) return ctx.reply('Pick a free square from 1 to 9.');
    d.b[n] = 'X';
    let w = winner(d.b);
    if (!w) { d.b[botMove(d.b)] = 'O'; w = winner(d.b); }
    if (!w) { ctx.save(); return ctx.reply(draw(d.b)); }
    ctx.clearSession();
    if (w === 'X') { ctx.user.money += 200; addWin(ctx.user); return ctx.reply(`${draw(d.b)}\n\n🎉 You win! +${fmt(200)}`); }
    if (w === 'draw') { ctx.user.money += 50; return ctx.reply(`${draw(d.b)}\n\n🤝 Draw! +${fmt(50)}`); }
    addLoss(ctx.user);
    return ctx.reply(`${draw(d.b)}\n\n😢 The bot wins this time.`);
  },
};

// ---------- mathquiz ----------
const mathquiz = {
  name: 'mathquiz', aliases: ['math2', 'mq'], category: 'games', cooldown: 5, usage: 'mathquiz [easy|medium|hard]', description: 'Solve a math problem in 20 seconds',
  async run(ctx) {
    const lvl = ['easy', 'medium', 'hard'].includes((ctx.args[0] || '').toLowerCase()) ? ctx.args[0].toLowerCase() : 'easy';
    const max = { easy: 20, medium: 100, hard: 500 }[lvl];
    const a = rand(2, max), b = rand(2, max), op = pick(['+', '-', '*']);
    const [x, y] = op === '*' ? [rand(2, Math.ceil(max / 5)), rand(2, 12)] : [a, b];
    const answer = op === '+' ? x + y : op === '-' ? x - y : x * y;
    ctx.setSession({ answer, until: Date.now() + 20000, reward: { easy: 80, medium: 150, hard: 300 }[lvl] });
    return ctx.reply(`🧮 (${lvl}) What is ${x} ${op === '*' ? '×' : op} ${y}? You have 20 seconds!`);
  },
  async onSession(ctx, d) {
    ctx.clearSession();
    if (Date.now() > d.until) return ctx.reply(`⏰ Too slow! The answer was ${d.answer}.`);
    if (parseInt(ctx.text, 10) === d.answer) { ctx.user.money += d.reward; addWin(ctx.user); return ctx.reply(`✅ Correct! +${fmt(d.reward)}`); }
    addLoss(ctx.user);
    return ctx.reply(`❌ Nope, it was ${d.answer}.`);
  },
};

// ---------- scramble ----------
const scramble = {
  name: 'scramble', aliases: ['unscramble'], category: 'games', cooldown: 5, description: 'Unscramble the word (3 tries)',
  async run(ctx) {
    const w = pick(WORDS);
    let s = w;
    while (s === w) s = shuffle(w.split('')).join('');
    ctx.setSession({ w, tries: 3 });
    return ctx.reply(`🔀 Unscramble: ${s.toUpperCase()}\nYou have 3 tries.`);
  },
  async onSession(ctx, d) {
    if (ctx.text.trim().toLowerCase() === d.w) { ctx.clearSession(); ctx.user.money += 120; addWin(ctx.user); return ctx.reply(`✅ Correct! +${fmt(120)}`); }
    d.tries--;
    if (d.tries <= 0) { ctx.clearSession(); addLoss(ctx.user); return ctx.reply(`😢 Out of tries. It was "${d.w}".`); }
    ctx.save();
    return ctx.reply(`❌ Not quite. ${d.tries} ${d.tries === 1 ? 'try' : 'tries'} left.`);
  },
};

// ---------- highlow ----------
const highlow = {
  name: 'highlow', aliases: ['hl'], category: 'games', cooldown: 4, usage: 'highlow <bet>', description: 'Is the next number (1-100) higher or lower?',
  async run(ctx) {
    const bet = parseBet(ctx.user, ctx.args[0]);
    if (bet.err) { ctx.resetCooldown(); return ctx.reply('❌ ' + bet.err); }
    const n = rand(2, 99);
    ctx.setSession({ n, bet: bet.amount });
    return ctx.reply(`📈 The number is ${n}. Will the next one be higher or lower?`, [{ title: '⬆️ Higher', text: 'higher' }, { title: '⬇️ Lower', text: 'lower' }]);
  },
  async onSession(ctx, d) {
    const t = ctx.text.trim().toLowerCase();
    const high = ['h', 'high', 'higher'].includes(t);
    const low = ['l', 'low', 'lower'].includes(t);
    if (!high && !low) return ctx.reply('Say "higher" or "lower".');
    ctx.clearSession();
    if (ctx.user.money < d.bet) return ctx.reply('You no longer have enough coins for that bet.');
    const m = rand(1, 100);
    if (m === d.n) return ctx.reply(`🤝 It was ${m} — same number! Bet returned.`);
    if ((high && m > d.n) || (low && m < d.n)) {
      const w = Math.floor(d.bet * 0.9);
      ctx.user.money += w;
      addWin(ctx.user);
      return ctx.reply(`🎉 It was ${m}! You won ${fmt(w)}\nWallet: ${fmt(ctx.user.money)}`);
    }
    ctx.user.money -= d.bet;
    addLoss(ctx.user);
    return ctx.reply(`😢 It was ${m}. You lost ${fmt(d.bet)}\nWallet: ${fmt(ctx.user.money)}`);
  },
};

module.exports = [guess, hangman, trivia, blackjack, tictactoe, mathquiz, scramble, highlow];

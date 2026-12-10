const { parseBet, fmt, addWin, addLoss } = require('./eco');
const { rand, pick } = require('./util');

const bad = async (ctx, bet) => { ctx.resetCooldown(); await ctx.reply('❌ ' + bet.err); };
const SYMBOLS = [['🍒', 3], ['🍋', 4], ['🍊', 5], ['🍇', 6], ['🔔', 10], ['💎', 20], ['7️⃣', 50]];
const WEIGHTED = [...SYMBOLS.flatMap(([s], i) => Array(SYMBOLS.length - i + 2).fill(s))];
const MULT = Object.fromEntries(SYMBOLS);

module.exports = [
  {
    name: 'coinflip', aliases: ['cf', 'flip2'], category: 'games', cooldown: 3, usage: 'coinflip <heads|tails> [bet]', description: 'Flip a coin, optionally with a bet',
    async run(ctx) {
      const side = (ctx.args[0] || '').toLowerCase().replace(/^h.*/, 'heads').replace(/^t.*/, 'tails');
      if (!['heads', 'tails'].includes(side)) { ctx.resetCooldown(); return ctx.reply(`Usage: ${ctx.prefix}coinflip heads 100`, [{ title: 'Heads', text: `${ctx.prefix}coinflip heads` }, { title: 'Tails', text: `${ctx.prefix}coinflip tails` }]); }
      const r = pick(['heads', 'tails']);
      const won = r === side;
      if (!ctx.args[1]) return ctx.reply(`🪙 It's ${r.toUpperCase()}! You ${won ? 'win 🎉' : 'lose 😢'}`);
      const bet = parseBet(ctx.user, ctx.args[1]);
      if (bet.err) return bad(ctx, bet);
      ctx.user.money += won ? bet.amount : -bet.amount;
      won ? addWin(ctx.user) : addLoss(ctx.user);
      return ctx.reply(`🪙 ${r.toUpperCase()}! You ${won ? `won ${fmt(bet.amount)} 🎉` : `lost ${fmt(bet.amount)} 😢`}\nWallet: ${fmt(ctx.user.money)}`);
    },
  },
  {
    name: 'dice', aliases: ['roll'], category: 'games', cooldown: 2, usage: 'dice [sides]', description: 'Roll a die',
    async run(ctx) {
      const s = Math.min(1000, Math.max(2, parseInt(ctx.args[0], 10) || 6));
      return ctx.reply(`🎲 d${s}: ${rand(1, s)}`);
    },
  },
  {
    name: 'rps', category: 'games', cooldown: 3, usage: 'rps <rock|paper|scissors> [bet]', description: 'Rock paper scissors',
    async run(ctx) {
      const map = { r: 'rock', p: 'paper', s: 'scissors' };
      const me = map[(ctx.args[0] || '')[0] && ctx.args[0][0].toLowerCase()];
      if (!me) { ctx.resetCooldown(); return ctx.reply('Pick your move:', ['rock', 'paper', 'scissors'].map((m) => ({ title: m, text: `${ctx.prefix}rps ${m}` }))); }
      const bot = pick(['rock', 'paper', 'scissors']);
      const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      const em = { rock: '🪨', paper: '📄', scissors: '✂️' };
      const result = me === bot ? 'draw' : beats[me] === bot ? 'win' : 'lose';
      let extra = '';
      if (ctx.args[1]) {
        const bet = parseBet(ctx.user, ctx.args[1]);
        if (bet.err) return bad(ctx, bet);
        if (result === 'win') { ctx.user.money += bet.amount; addWin(ctx.user); extra = `\n+${fmt(bet.amount)}`; }
        if (result === 'lose') { ctx.user.money -= bet.amount; addLoss(ctx.user); extra = `\n-${fmt(bet.amount)}`; }
      }
      return ctx.reply(`${em[me]} vs ${em[bot]}\n${result === 'win' ? '🎉 You win!' : result === 'lose' ? '😢 You lose!' : '🤝 Draw!'}${extra}`);
    },
  },
  {
    name: 'slots', aliases: ['slot'], category: 'games', cooldown: 4, usage: 'slots <bet>', description: 'Slot machine — 3 of a kind pays big, 2 returns your bet',
    async run(ctx) {
      const bet = parseBet(ctx.user, ctx.args[0]);
      if (bet.err) return bad(ctx, bet);
      const r = [pick(WEIGHTED), pick(WEIGHTED), pick(WEIGHTED)];
      let msg;
      if (r[0] === r[1] && r[1] === r[2]) {
        const win = bet.amount * MULT[r[0]];
        ctx.user.money += win - bet.amount;
        addWin(ctx.user);
        msg = `🎉 JACKPOT x${MULT[r[0]]}! You won ${fmt(win)}`;
      } else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) {
        msg = '🤝 Two of a kind — your bet is returned.';
      } else {
        ctx.user.money -= bet.amount;
        addLoss(ctx.user);
        msg = `😢 No match. You lost ${fmt(bet.amount)}`;
      }
      return ctx.reply(`🎰 | ${r.join(' | ')} |\n${msg}\nWallet: ${fmt(ctx.user.money)}`);
    },
  },
  {
    name: 'roulette', aliases: ['rr'], category: 'games', cooldown: 4, usage: 'roulette <bet>', description: 'Russian roulette — 1 in 6 chance to lose, otherwise win 18% of your bet',
    async run(ctx) {
      const bet = parseBet(ctx.user, ctx.args[0]);
      if (bet.err) return bad(ctx, bet);
      if (rand(1, 6) === 1) {
        ctx.user.money -= bet.amount;
        addLoss(ctx.user);
        return ctx.reply(`💥 BANG! You lost ${fmt(bet.amount)}\nWallet: ${fmt(ctx.user.money)}`);
      }
      const w = Math.max(1, Math.floor(bet.amount * 0.18));
      ctx.user.money += w;
      addWin(ctx.user);
      return ctx.reply(`😮‍💨 Click… you survived! +${fmt(w)}\nWallet: ${fmt(ctx.user.money)}`);
    },
  },
];

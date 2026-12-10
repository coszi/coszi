const { fmt, parseAmount } = require('./eco');
const { dur, rand } = require('./util');
const target = require('./target');
const fb = require('./messenger');

const E = 'economy';
const DAY = 24 * 3600 * 1000;

module.exports = [
  {
    name: 'balance', aliases: ['bal', 'money', 'wallet'], category: E, cooldown: 2, usage: 'balance [user]', description: 'Check your wallet and bank',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0], { self: true });
      if (!u) return;
      return ctx.reply(`💳 ${u.name}\n💰 Wallet: ${fmt(u.money)}\n🏦 Bank: ${fmt(u.bank)}\n📊 Net worth: ${fmt(u.money + u.bank)}`);
    },
  },
  {
    name: 'daily', category: E, cooldown: 3, description: 'Claim your daily reward (streaks give more)',
    async run(ctx) {
      const u = ctx.user;
      const since = Date.now() - u.lastDaily;
      if (since < DAY) return ctx.reply(`⏳ Already claimed. Come back in ${dur(DAY - since)}.`);
      u.streak = since < 2 * DAY ? u.streak + 1 : 1;
      const r = 500 + Math.min(u.streak, 30) * 50;
      u.money += r;
      u.lastDaily = Date.now();
      return ctx.reply(`🎁 Daily reward: ${fmt(r)}\n🔥 Streak: ${u.streak} day${u.streak > 1 ? 's' : ''}\n💰 Wallet: ${fmt(u.money)}`);
    },
  },
  {
    name: 'weekly', category: E, cooldown: 3, description: 'Claim your weekly reward',
    async run(ctx) {
      const u = ctx.user;
      const since = Date.now() - u.lastWeekly;
      if (since < 7 * DAY) return ctx.reply(`⏳ Already claimed. Come back in ${dur(7 * DAY - since)}.`);
      u.money += 5000;
      u.lastWeekly = Date.now();
      return ctx.reply(`🎉 Weekly reward: ${fmt(5000)}\n💰 Wallet: ${fmt(u.money)}`);
    },
  },
  {
    name: 'deposit', aliases: ['dep'], category: E, cooldown: 2, usage: 'deposit <amount|all|half>', description: 'Move coins to your safe bank (can\'t be robbed)',
    async run(ctx) {
      const n = parseAmount(ctx.args[0], ctx.user.money);
      if (!Number.isFinite(n) || n <= 0) return ctx.reply(`Usage: ${ctx.prefix}deposit 500 (or all / half / 1k)`);
      if (n > ctx.user.money) return ctx.reply(`❌ You only have ${fmt(ctx.user.money)} in your wallet.`);
      ctx.user.money -= n;
      ctx.user.bank += n;
      return ctx.reply(`🏦 Deposited ${fmt(n)}\nWallet: ${fmt(ctx.user.money)} • Bank: ${fmt(ctx.user.bank)}`);
    },
  },
  {
    name: 'withdraw', aliases: ['wd'], category: E, cooldown: 2, usage: 'withdraw <amount|all|half>', description: 'Take coins out of your bank',
    async run(ctx) {
      const n = parseAmount(ctx.args[0], ctx.user.bank);
      if (!Number.isFinite(n) || n <= 0) return ctx.reply(`Usage: ${ctx.prefix}withdraw 500 (or all / half / 1k)`);
      if (n > ctx.user.bank) return ctx.reply(`❌ You only have ${fmt(ctx.user.bank)} in the bank.`);
      ctx.user.bank -= n;
      ctx.user.money += n;
      return ctx.reply(`💵 Withdrew ${fmt(n)}\nWallet: ${fmt(ctx.user.money)} • Bank: ${fmt(ctx.user.bank)}`);
    },
  },
  {
    name: 'pay', aliases: ['give', 'transfer'], category: E, cooldown: 5, usage: 'pay <user id or name> <amount>', description: 'Send coins to another user (5% fee)',
    async run(ctx) {
      const t = await target.resolve(ctx, ctx.args[0]);
      if (!t) { ctx.resetCooldown(); return; }
      if (t.id === ctx.senderId) { ctx.resetCooldown(); return ctx.reply('😅 You can\'t pay yourself.'); }
      const n = parseAmount(ctx.args[1], ctx.user.money);
      if (!Number.isFinite(n) || n < 20) { ctx.resetCooldown(); return ctx.reply(`Usage: ${ctx.prefix}pay <user> <amount> (minimum 20)`); }
      if (n > ctx.user.money) { ctx.resetCooldown(); return ctx.reply(`❌ You only have ${fmt(ctx.user.money)}.`); }
      const fee = Math.floor(n * 0.05);
      ctx.user.money -= n;
      t.money += n - fee;
      fb.notify(t.id, `💸 ${ctx.user.name} sent you ${fmt(n - fee)}!`);
      return ctx.reply(`✅ Sent ${fmt(n - fee)} to ${t.name} (fee ${fmt(fee)}).\nWallet: ${fmt(ctx.user.money)}`);
    },
  },
  {
    name: 'leaderboard', aliases: ['lb', 'richest', 'baltop'], category: E, cooldown: 4, description: 'Top 10 richest users',
    async run(ctx) {
      const t = Object.values(ctx.db.users).sort((a, b) => b.money + b.bank - (a.money + a.bank)).slice(0, 10);
      return ctx.reply('🏆 Richest users\n\n' + t.map((u, i) => `${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${u.name || 'User'} — ${fmt(u.money + u.bank)}`).join('\n'));
    },
  },
  {
    name: 'rob', category: E, cooldown: 600, usage: 'rob <user id or name>', description: 'Try to steal coins from someone\'s wallet (risky!)',
    async run(ctx) {
      const t = await target.resolve(ctx, ctx.args[0]);
      if (!t) { ctx.resetCooldown(); return; }
      if (t.id === ctx.senderId) { ctx.resetCooldown(); return ctx.reply('😅 You can\'t rob yourself.'); }
      if (ctx.user.money < 300) { ctx.resetCooldown(); return ctx.reply('You need at least 💰300 in your wallet to attempt a robbery.'); }
      if (t.money < 200) { ctx.resetCooldown(); return ctx.reply(`${t.name} has almost nothing in their wallet — not worth it.`); }
      if (t.inv.shield > 0) {
        t.inv.shield--;
        if (!t.inv.shield) delete t.inv.shield;
        const fine = 300;
        ctx.user.money -= fine;
        fb.notify(t.id, `🛡️ ${ctx.user.name} tried to rob you but your Shield protected you!`);
        return ctx.reply(`🛡️ ${t.name} had a Shield! You were caught and fined ${fmt(fine)}.`);
      }
      if (Math.random() < 0.4) {
        const loot = Math.max(50, Math.floor(t.money * (rand(10, 30) / 100)));
        t.money -= loot;
        ctx.user.money += loot;
        fb.notify(t.id, `🦹 ${ctx.user.name} robbed you of ${fmt(loot)}! Keep coins safe in the bank or buy a Shield.`);
        return ctx.reply(`🦹 Success! You stole ${fmt(loot)} from ${t.name}.`);
      }
      const fine = Math.min(ctx.user.money, Math.max(100, Math.floor(ctx.user.money * 0.1)));
      ctx.user.money -= fine;
      return ctx.reply(`🚔 You got caught and paid a fine of ${fmt(fine)}.`);
    },
  },
];

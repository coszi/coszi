// Admin-only commands (role: 1). Admins are the PSIDs listed in ADMIN_IDS.
// Note: the Messenger Platform has no group-chat moderation. "Moderation" here means managing who can use the bot.
const fs = require('fs');
const path = require('path');
const { fmt, parseAmount } = require('./eco');
const { dur, sleep } = require('./util');
const target = require('./target');
const fb = require('./messenger');

const M = 'moderation';
const A = (o) => ({ category: M, role: 1, cooldown: 0, ...o });

module.exports = [
  A({
    name: 'ban', usage: 'ban <user> [reason]', description: 'Ban a user from using the bot',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      if (ctx.config.admins.includes(u.id)) return ctx.reply('❌ You can\'t ban an admin.');
      u.banned = true;
      u.session = null;
      ctx.save();
      return ctx.reply(`🔨 Banned ${u.name} (${u.id}).`);
    },
  }),
  A({
    name: 'unban', usage: 'unban <user>', description: 'Unban a user',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      u.banned = false;
      ctx.save();
      return ctx.reply(`✅ Unbanned ${u.name}.`);
    },
  }),
  A({
    name: 'banlist', description: 'List banned users',
    async run(ctx) {
      const b = Object.values(ctx.db.users).filter((u) => u.banned);
      return ctx.reply(b.length ? '🔨 Banned users\n\n' + b.map((u) => `${u.name} — ${u.id}`).join('\n') : 'No banned users.');
    },
  }),
  A({
    name: 'mute', usage: 'mute <user> [minutes]', description: 'Temporarily mute a user (default 30 min)',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      const m = Math.min(10080, Math.max(1, parseInt(ctx.args[1], 10) || 30));
      u.mutedUntil = Date.now() + m * 60000;
      ctx.save();
      return ctx.reply(`🔇 Muted ${u.name} for ${dur(m * 60000)}.`);
    },
  }),
  A({
    name: 'unmute', usage: 'unmute <user>', description: 'Unmute a user',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      u.mutedUntil = 0;
      ctx.save();
      return ctx.reply(`🔊 Unmuted ${u.name}.`);
    },
  }),
  A({
    name: 'warn', usage: 'warn <user>', description: 'Add a warning (3 warnings = 1h mute)',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      u.warns++;
      let extra = '';
      if (u.warns >= 3) { u.warns = 0; u.mutedUntil = Date.now() + 3600000; extra = ' — reached 3, muted for 1 hour.'; }
      ctx.save();
      fb.notify(u.id, '⚠️ You received a warning from the admins.');
      return ctx.reply(`⚠️ Warned ${u.name}${extra}`);
    },
  }),
  A({
    name: 'unwarn', usage: 'unwarn <user>', description: 'Clear a user\'s warnings',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      u.warns = 0;
      ctx.save();
      return ctx.reply(`✅ Cleared warnings for ${u.name}.`);
    },
  }),
  A({
    name: 'userinfo', aliases: ['whois'], usage: 'userinfo <user>', description: 'Full details of a user',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      return ctx.reply(`👤 ${u.name} (${u.id})\nLevel ${u.level} • ${u.xp} XP\nWallet ${fmt(u.money)} • Bank ${fmt(u.bank)}\nMessages: ${u.msgs}\nWarns: ${u.warns} • Banned: ${u.banned} • Muted: ${u.mutedUntil > Date.now()}\nFirst seen: ${new Date(u.first).toLocaleString()}\nLast seen: ${new Date(u.seen).toLocaleString()}`);
    },
  }),
  A({
    name: 'users', description: 'User counts',
    async run(ctx) {
      const all = Object.values(ctx.db.users);
      const day = all.filter((u) => Date.now() - u.seen < 86400000).length;
      return ctx.reply(`👥 Total users: ${all.length}\n🟢 Active in last 24h: ${day}\n🔨 Banned: ${all.filter((u) => u.banned).length}`);
    },
  }),
  A({
    name: 'givemoney', aliases: ['addmoney'], usage: 'givemoney <user> <amount>', description: 'Give coins (admin)',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      const n = parseAmount(ctx.args[1], 0);
      if (!Number.isFinite(n) || n <= 0) return ctx.reply('Enter a positive amount.');
      u.money += n;
      ctx.save();
      return ctx.reply(`✅ Gave ${fmt(n)} to ${u.name}. New wallet: ${fmt(u.money)}`);
    },
  }),
  A({
    name: 'takemoney', aliases: ['removemoney'], usage: 'takemoney <user> <amount>', description: 'Take coins (admin)',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      const n = parseAmount(ctx.args[1], u.money);
      if (!Number.isFinite(n) || n <= 0) return ctx.reply('Enter a positive amount.');
      u.money = Math.max(0, u.money - n);
      ctx.save();
      return ctx.reply(`✅ Took ${fmt(n)} from ${u.name}. New wallet: ${fmt(u.money)}`);
    },
  }),
  A({
    name: 'resetuser', usage: 'resetuser <user>', description: 'Reset a user\'s economy and level',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      Object.assign(u, { money: 500, bank: 0, xp: 0, level: 1, inv: {}, streak: 0, lastDaily: 0, lastWeekly: 0, stats: { wins: 0, losses: 0 }, cd: {}, session: null });
      ctx.save();
      return ctx.reply(`♻️ Reset ${u.name}.`);
    },
  }),
  A({
    name: 'say', usage: 'say <user> <message>', description: 'Send a message to a user (only works within 24h of their last message)',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0]);
      if (!u) return;
      const m = ctx.args.slice(1).join(' ');
      if (!m) return ctx.reply('Add a message.');
      const ok = await fb.notify(u.id, m);
      return ctx.reply(ok ? '✅ Sent.' : '❌ Could not send (they may be outside the 24-hour messaging window).');
    },
  }),
  A({
    name: 'broadcast', aliases: ['bc'], usage: 'broadcast <message>', description: 'Message everyone who talked to the bot in the last 24 hours',
    async run(ctx) {
      const m = ctx.args.join(' ');
      if (!m) return ctx.reply('Add a message to broadcast.');
      const targets = Object.values(ctx.db.users).filter((u) => !u.banned && Date.now() - u.seen < 86400000 - 60000);
      await ctx.reply(`📣 Sending to ${targets.length} user(s) active in the last 24h…`);
      let ok = 0;
      for (const u of targets) {
        if (await fb.notify(u.id, `📣 ${ctx.config.botName} announcement\n\n${m}`)) ok++;
        await sleep(150);
      }
      return ctx.reply(`✅ Delivered to ${ok}/${targets.length}.\n(Messenger only allows replies within 24h of a user's last message, so others were skipped.)`);
    },
  }),
  A({
    name: 'addbadword', usage: 'addbadword <word>', description: 'Add a word to the filter',
    async run(ctx) {
      const w = (ctx.args[0] || '').toLowerCase();
      if (!w) return ctx.reply('Specify a word.');
      if (!ctx.db.settings.badwords.includes(w)) ctx.db.settings.badwords.push(w);
      ctx.save();
      return ctx.reply(`✅ Added. Filter now has ${ctx.db.settings.badwords.length} word(s).`);
    },
  }),
  A({
    name: 'rmbadword', usage: 'rmbadword <word>', description: 'Remove a word from the filter',
    async run(ctx) {
      const w = (ctx.args[0] || '').toLowerCase();
      ctx.db.settings.badwords = ctx.db.settings.badwords.filter((x) => x !== w);
      ctx.save();
      return ctx.reply('✅ Removed.');
    },
  }),
  A({
    name: 'badwords', description: 'Show the filter list',
    async run(ctx) { return ctx.reply(ctx.db.settings.badwords.length ? '🚫 ' + ctx.db.settings.badwords.join(', ') : 'The filter list is empty.'); },
  }),
  A({
    name: 'setwelcome', usage: 'setwelcome <text>  (use {name} {bot} {p})', description: 'Set the welcome message',
    async run(ctx) {
      const t = ctx.args.join(' ');
      if (!t) return ctx.reply('Add the welcome text. Placeholders: {name} {bot} {p}');
      ctx.db.settings.welcome = t;
      ctx.save();
      return ctx.reply('✅ Welcome message updated. Test it with ' + ctx.prefix + 'welcome');
    },
  }),
  A({
    name: 'resetwelcome', description: 'Restore the default welcome message',
    async run(ctx) { ctx.db.settings.welcome = ''; ctx.save(); return ctx.reply('✅ Restored the default welcome message.'); },
  }),
  A({
    name: 'setrules', usage: 'setrules <text>', description: 'Set the rules text',
    async run(ctx) { ctx.db.settings.rules = ctx.args.join(' '); ctx.save(); return ctx.reply('✅ Rules updated.'); },
  }),
  A({
    name: 'setprefix', usage: 'setprefix <symbol>', description: 'Change the command prefix',
    async run(ctx) {
      const p = ctx.args[0];
      if (!p || p.length > 3) return ctx.reply('Give a prefix of 1-3 characters, e.g. ! or .');
      ctx.db.settings.prefix = p;
      ctx.save();
      return ctx.reply(`✅ Prefix is now "${p}"`);
    },
  }),
  A({
    name: 'maintenance', usage: 'maintenance <on|off>', description: 'Toggle maintenance mode (only admins can use the bot)',
    async run(ctx) {
      const on = (ctx.args[0] || '').toLowerCase() === 'on';
      ctx.db.settings.maintenance = on;
      ctx.save();
      return ctx.reply(`🛠 Maintenance mode ${on ? 'ON' : 'OFF'}.`);
    },
  }),
  A({
    name: 'antispam', usage: 'antispam <on|off>', description: 'Toggle the anti-spam auto-mute',
    async run(ctx) {
      const on = (ctx.args[0] || '').toLowerCase() === 'on';
      ctx.db.settings.antispam = on;
      ctx.save();
      return ctx.reply(`🛡 Anti-spam ${on ? 'ON' : 'OFF'}.`);
    },
  }),
  A({
    name: 'clearsessions', description: 'End all running games',
    async run(ctx) {
      let n = 0;
      for (const u of Object.values(ctx.db.users)) if (u.session) { u.session = null; n++; }
      ctx.save();
      return ctx.reply(`🧹 Cleared ${n} session(s).`);
    },
  }),
  A({
    name: 'backup', description: 'Save a timestamped copy of the database on the server',
    async run(ctx) {
      ctx.db.flush();
      const dir = path.dirname(ctx.config.dataFile);
      const f = path.join(dir, `backup-${Date.now()}.json`);
      fs.copyFileSync(ctx.config.dataFile, f);
      return ctx.reply(`💾 Backup saved on the server: ${path.basename(f)}`);
    },
  }),
  A({
    name: 'botstats', description: 'Server stats',
    async run(ctx) {
      const m = process.memoryUsage();
      return ctx.reply(`📊 Memory: ${(m.rss / 1048576).toFixed(0)} MB\nUptime: ${dur(Date.now() - ctx.startedAt)}\nUsers: ${Object.keys(ctx.db.users).length}\nCommands: ${ctx.commands.list.length}\nNode: ${process.version}`);
    },
  }),
];

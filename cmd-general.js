const { getJson, postJson, dur } = require('./util');
const { fmt } = require('./eco');
const handler = require('./handler');
const target = require('./target');
const fb = require('./messenger');

const ICON = { general: '🧭', tools: '🛠', fun: '🎉', games: '🎮', economy: '💰', media: '🖼', welcome: '👋', moderation: '🛡' };
const G = 'general';

module.exports = [
  {
    name: 'help', aliases: ['menu', 'commands', 'h'], category: G, cooldown: 2,
    description: 'Show all commands, a category, or details for one command', usage: 'help [command|category]',
    async run(ctx) {
      const { list, map } = ctx.commands;
      const p = ctx.prefix;
      const q = (ctx.args[0] || '').toLowerCase();
      const cats = {};
      for (const c of list) {
        if (c.role >= 1 && !ctx.isAdmin) continue;
        (cats[c.category] = cats[c.category] || []).push(c);
      }
      const names = Object.keys(cats).sort();
      if (!q) {
        const total = names.reduce((n, k) => n + cats[k].length, 0);
        return ctx.reply(
          `📖 ${ctx.config.botName} — ${total} commands\n\n` + names.map((k) => `${ICON[k] || '📦'} ${k} (${cats[k].length})`).join('\n') +
            `\n\nUse ${p}help <category> or ${p}help <command>`,
          names.map((k) => ({ title: (ICON[k] || '📦') + ' ' + k, cmd: 'help ' + k }))
        );
      }
      if (cats[q]) {
        return ctx.reply(`${ICON[q] || '📦'} ${q} (${cats[q].length})\n\n` + cats[q].map((c) => p + c.name).join(', ') + `\n\nDetails: ${p}help <command>`);
      }
      const c = map.get(q);
      if (!c || (c.role >= 1 && !ctx.isAdmin)) return ctx.reply(`❓ No command or category named "${q}".`);
      return ctx.reply(
        `📌 ${p}${c.name}\n${c.description || 'No description.'}\n\nUsage: ${p}${c.usage || c.name}` +
          (c.aliases.length ? `\nAliases: ${c.aliases.map((a) => p + a).join(', ')}` : '') +
          `\nCategory: ${c.category}  •  Cooldown: ${c.cooldown}s` + (c.role ? '  •  Admin only' : '')
      );
    },
  },
  {
    name: 'ping', category: G, cooldown: 2, description: 'Check bot latency',
    async run(ctx) {
      const t = ctx.event.timestamp ? Date.now() - ctx.event.timestamp : 0;
      return ctx.reply(`🏓 Pong! ${t > 0 ? t + 'ms' : ''}`.trim());
    },
  },
  {
    name: 'uptime', category: G, description: 'How long the bot has been running',
    async run(ctx) { return ctx.reply(`⏱ Uptime: ${dur(Date.now() - ctx.startedAt)}`); },
  },
  {
    name: 'info', aliases: ['botinfo'], category: G, description: 'Bot information',
    async run(ctx) {
      const n = Object.keys(ctx.db.users).length;
      return ctx.reply(
        `🤖 ${ctx.config.botName}\nCommands: ${ctx.commands.list.length}\nUsers: ${n}\nPrefix: ${ctx.prefix}\nUptime: ${dur(Date.now() - ctx.startedAt)}\nRuntime: Node ${process.version}\nPlatform: Official Messenger Platform`
      );
    },
  },
  {
    name: 'id', aliases: ['myid', 'psid'], category: G, description: 'Show your user ID (needed for admin setup and sending coins)',
    async run(ctx) { return ctx.reply(`🆔 Your ID: ${ctx.senderId}`); },
  },
  {
    name: 'profile', aliases: ['me', 'rank', 'stats'], category: G, usage: 'profile [user]', description: 'View your (or another user\'s) profile',
    async run(ctx) {
      const u = await target.resolve(ctx, ctx.args[0], { self: true });
      if (!u) return;
      const need = handler.needed(u.level);
      const inv = Object.values(u.inv).reduce((a, b) => a + b, 0);
      return ctx.reply(
        `👤 ${u.name || 'User'}\n⭐ Level ${u.level} (${u.xp}/${need} XP)\n💰 Wallet: ${fmt(u.money)}\n🏦 Bank: ${fmt(u.bank)}\n🎒 Items: ${inv}\n🏆 W/L: ${u.stats.wins}/${u.stats.losses}\n💬 Messages: ${u.msgs}\n📅 Joined: ${new Date(u.first).toDateString()}`
      );
    },
  },
  {
    name: 'top', aliases: ['xpboard', 'levels'], category: G, description: 'Top 10 users by XP',
    async run(ctx) {
      const t = Object.values(ctx.db.users).sort((a, b) => b.xp - a.xp).slice(0, 10);
      return ctx.reply('🏆 Top XP\n\n' + t.map((u, i) => `${i + 1}. ${u.name || 'User'} — Lv ${u.level} (${u.xp} XP)`).join('\n'));
    },
  },
  {
    name: 'time', category: G, usage: 'time [timezone e.g. Asia/Manila]', description: 'Current time',
    async run(ctx) {
      const tz = ctx.args[0] || 'Asia/Manila';
      try {
        return ctx.reply(`🕒 ${tz}\n` + new Intl.DateTimeFormat('en-PH', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' }).format(new Date()));
      } catch (e) {
        return ctx.reply('❌ Invalid timezone. Example: Asia/Manila, America/New_York, UTC');
      }
    },
  },
  {
    name: 'calc', aliases: ['math'], category: G, usage: 'calc <expression>', description: 'Calculator (+ - * / % ^ and parentheses)',
    async run(ctx) {
      const e = ctx.args.join(' ').replace(/\^/g, '**').replace(/x/gi, '*');
      if (!e) return ctx.reply(`Usage: ${ctx.prefix}calc 2+2*5`);
      if (!/^[0-9+\-*/%().\s]+$/.test(e)) return ctx.reply('❌ Only numbers and + - * / % ^ ( ) are allowed.');
      try {
        const r = Function(`"use strict";return (${e})`)();
        if (typeof r !== 'number' || !Number.isFinite(r)) return ctx.reply('❌ Not a valid result.');
        return ctx.reply(`🧮 ${ctx.args.join(' ')} = ${+r.toPrecision(12)}`);
      } catch (err) {
        return ctx.reply('❌ Invalid expression.');
      }
    },
  },
  {
    name: 'ai', aliases: ['ask', 'gemini'], category: G, cooldown: 5, usage: 'ai <question>', description: 'Ask the AI (needs GEMINI_API_KEY)',
    async run(ctx) {
      if (!ctx.config.gemini) return ctx.reply('🤖 AI is not enabled. The admin must set GEMINI_API_KEY.');
      const q = ctx.args.join(' ');
      if (!q) return ctx.reply(`Usage: ${ctx.prefix}ai <question>`);
      const j = await postJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${ctx.config.geminiModel}:generateContent`,
        {
          systemInstruction: { parts: [{ text: `You are ${ctx.config.botName}, a friendly Messenger chatbot. Reply concisely in the user's language (Taglish is fine). Keep answers under 1500 characters.` }] },
          contents: [{ role: 'user', parts: [{ text: q }] }],
        },
        { 'x-goog-api-key': ctx.config.gemini }
      );
      const t = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts.map((p) => p.text).join('');
      return ctx.reply(t || '🤖 No answer came back. Try rephrasing.');
    },
  },
  {
    name: 'translate', aliases: ['tr'], category: G, cooldown: 4, usage: 'translate <lang code> <text>  e.g. translate tl Good morning', description: 'Translate text (auto-detects source)',
    async run(ctx) {
      const lang = (ctx.args[0] || '').toLowerCase();
      const t = ctx.args.slice(1).join(' ');
      if (!lang || !t) return ctx.reply(`Usage: ${ctx.prefix}translate tl Good morning\n(tl = Tagalog, en, es, ja, ko, zh, fr…)`);
      const j = await getJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=Autodetect|${encodeURIComponent(lang)}`);
      return ctx.reply(`🌐 ${j.responseData.translatedText}`);
    },
  },
  {
    name: 'weather', category: G, cooldown: 4, usage: 'weather <city>', description: 'Current weather',
    async run(ctx) {
      const city = ctx.args.join(' ') || 'Manila';
      const j = await getJson(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      const c = j.current_condition[0];
      return ctx.reply(`🌤 ${city}\n${c.weatherDesc[0].value}\n🌡 ${c.temp_C}°C (feels ${c.FeelsLikeC}°C)\n💧 Humidity ${c.humidity}%\n💨 Wind ${c.windspeedKmph} km/h`);
    },
  },
  {
    name: 'define', aliases: ['dict'], category: G, cooldown: 4, usage: 'define <word>', description: 'English dictionary',
    async run(ctx) {
      const w = ctx.args[0];
      if (!w) return ctx.reply(`Usage: ${ctx.prefix}define serendipity`);
      try {
        const j = await getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`);
        const m = j[0].meanings.slice(0, 2).map((x) => `(${x.partOfSpeech}) ${x.definitions[0].definition}`);
        return ctx.reply(`📚 ${j[0].word}\n` + m.join('\n'));
      } catch (e) {
        return ctx.reply(`❌ No definition found for "${w}".`);
      }
    },
  },
  {
    name: 'wiki', aliases: ['wikipedia'], category: G, cooldown: 4, usage: 'wiki <topic>', description: 'Wikipedia summary',
    async run(ctx) {
      const q = ctx.args.join(' ');
      if (!q) return ctx.reply(`Usage: ${ctx.prefix}wiki Jose Rizal`);
      try {
        const j = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q.replace(/ /g, '_'))}`);
        return ctx.reply(`📖 ${j.title}\n\n${j.extract}\n\n${(j.content_urls && j.content_urls.desktop.page) || ''}`);
      } catch (e) {
        return ctx.reply(`❌ No article found for "${q}".`);
      }
    },
  },
  {
    name: 'report', aliases: ['feedback', 'bug'], category: G, cooldown: 60, usage: 'report <message>', description: 'Send feedback or a bug report to the admins',
    async run(ctx) {
      const m = ctx.args.join(' ');
      if (!m) { ctx.resetCooldown(); return ctx.reply(`Usage: ${ctx.prefix}report <your message>`); }
      let delivered = 0;
      for (const a of ctx.config.admins) if (await fb.notify(a, `📨 Report from ${ctx.user.name} (${ctx.senderId}):\n${m}`)) delivered++;
      return ctx.reply(delivered ? '✅ Sent to the admins. Thank you!' : '✅ Noted. Thank you!');
    },
  },
];

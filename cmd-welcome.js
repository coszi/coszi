const welcome = require('./welcome');
const db = require('./db');
const fb = require('./messenger');

const W = 'welcome';

module.exports = [
  {
    name: 'welcome', aliases: ['start', 'hello', 'hi'], category: W, cooldown: 3, description: 'Show the welcome message and quick menu',
    async run(ctx) { return welcome.send(ctx); },
  },
  {
    name: 'rules', category: W, cooldown: 3, description: 'Bot rules',
    async run(ctx) {
      return ctx.reply(
        db.settings.rules ||
          '📜 Rules\n\n1. Be respectful.\n2. No spamming — it triggers an automatic mute.\n3. No cheating or exploiting the economy.\n4. Admins may ban or mute at their discretion.\n\nBreaking the rules can lead to warnings, a mute, or a ban.'
      );
    },
  },
  {
    name: 'privacy', category: W, cooldown: 3, description: 'What data the bot stores about you',
    async run(ctx) {
      return ctx.reply(
        `🔒 Privacy\n\nI store: your Messenger ID, first name, profile picture link, game progress (coins, level, items) and message count.\nI do NOT store your message contents.\n\nDelete everything anytime with ${ctx.prefix}deleteme`
      );
    },
  },
  {
    name: 'deleteme', aliases: ['deletedata'], category: W, cooldown: 10, description: 'Permanently delete all your data from the bot',
    async run(ctx) {
      ctx.setSession({});
      return ctx.reply('⚠️ This permanently deletes your coins, level and items. Type YES to confirm, or "cancel".', ['YES']);
    },
    async onSession(ctx) {
      if (ctx.text.trim().toUpperCase() !== 'YES') { ctx.clearSession(); return ctx.reply('Cancelled — nothing was deleted.'); }
      const id = ctx.senderId;
      await fb.text(id, '🗑 Your data has been deleted. You can start fresh any time by sending a message.');
      ctx.db.remove(id);
    },
  },
];

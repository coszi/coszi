# Messenger Bot Framework

A zero-dependency command framework for the **official Facebook Messenger Platform** (Page bots).
184 commands across games, economy/currency, moderation, media, tools, fun and welcome — plus a tiny
loader so adding more is just dropping a `cmd-*.js` file next to the others.

Needs **Node 18+**. No `npm install` required.

## Files (everything is in the repo root)

| File | Purpose |
|---|---|
| `index.js` | Webhook server (start here) |
| `handler.js` | Message routing, cooldowns, sessions, anti-spam, XP |
| `loader.js` | Loads every `cmd-*.js` file |
| `messenger.js` | Send API client (text, quick replies, media, buttons) |
| `config.js`, `db.js`, `util.js`, `eco.js`, `items.js`, `target.js`, `welcome.js` | Shared helpers |
| `cmd-*.js` | The commands, one file per group (general, games, economy, moderation, media, …) |
| `setup.js` | One-time Get Started / menu setup |
| `selftest.js` | Offline test (`npm test`) |

## Setup

1. Create a Meta app at developers.facebook.com → add the **Messenger** product → connect a Facebook **Page**.
2. Generate a **Page access token**; copy your **App secret** (App settings → Basic).
3. `cp .env.example .env` and fill in `PAGE_ACCESS_TOKEN`, `VERIFY_TOKEN` (any string), `APP_SECRET`.
4. Deploy (Render, Railway, Replit, VPS…) with start command `node index.js`. You need a public HTTPS URL.
5. In Messenger → Webhooks, set the callback URL to `https://YOUR-HOST/webhook`, enter your verify token,
   and subscribe the Page to **messages** and **messaging_postbacks**.
6. Run `npm run setup` once to configure the Get Started button, greeting and persistent menu.
7. Message your Page, send `!id`, put that number in `ADMIN_IDS`, and restart to unlock admin commands.

Run `npm test` any time for an offline simulation (no Facebook needed).

## Categories

| Category | What's in it |
|---|---|
| general | help, profile, top, time, calc, ai (Gemini), translate, weather, define, wiki, report |
| games | coinflip, dice, rps, slots, roulette, guess, hangman, trivia, blackjack, tictactoe, mathquiz, scramble, highlow |
| economy | balance, daily, weekly, deposit/withdraw, pay, rob, leaderboard, shop/buy/sell/inventory/use, work, fish, hunt, mine, farm, dig, search, crime, beg |
| moderation | ban, mute, warn, badword filter, broadcast, say, give/takemoney, setwelcome, setprefix, maintenance, antispam, backup… |
| media | cat, dog, fox, meme, memegen, qr, avatar, screenshot, anime GIFs (SFW), send image/video/audio/file from a URL |
| welcome | welcome message (first contact + Get Started), rules, privacy, deleteme |
| tools / fun | text tools, converters, live currency (`fx`), hugot, banat, jokes, 8ball, ship… |

Send `!help` to the bot for the live list.

## Adding a command

Create a file in the root whose name starts with `cmd-` (e.g. `cmd-mystuff.js`). Export one object or an array:

```js
module.exports = {
  name: 'hello',
  aliases: ['hey'],
  category: 'fun',
  description: 'Say hello',
  usage: 'hello [name]',
  cooldown: 3,          // seconds
  role: 0,              // 1 = bot admins only
  async run(ctx) {
    await ctx.reply(`Hello ${ctx.args[0] || ctx.user.name}!`, [{ title: 'Menu', cmd: 'help' }]);
  },
  // optional: multi-message flows (games, confirmations)
  // async run(ctx) { ctx.setSession({ step: 1 }); ... }
  // async onSession(ctx, data) { ...; ctx.clearSession(); }
};
```

`ctx` gives you `reply(text, quickReplies)`, `image(url)`, `media(type, url)`, `buttons(text, btns)`,
`args`, `user` (persisted: money, bank, xp, level, inv…), `isAdmin`, `db`, `setSession/clearSession`,
`resetCooldown()` and `save()`.

Only files named `cmd-*.js` are loaded as commands. Restart the bot after adding one.

## Messenger Platform limits (important)

- **No group chats.** Page bots only work in 1:1 chats, so there is no kick/add-member or group moderation.
  "Moderation" here means managing who can use the bot (ban, mute, warn, word filter, anti-spam).
- **24-hour window.** A bot can only message a user within 24 hours of their last message.
  `!broadcast`, `!say` and payment notifications silently skip users outside that window.
- **Development mode.** Until your app passes Meta's App Review for `pages_messaging`, only people with a role
  on the app (admins, developers, testers) can talk to the bot.
- Sending images/videos needs **public, direct HTTPS URLs**.

## Data

Stored in `data/db.json` (users, coins, settings). Use `!backup` for a copy. On hosts with an ephemeral disk
(Render free, Replit, Heroku) the file is wiped on redeploy — mount a persistent disk and point `DATA_FILE` at it.
Users can erase their own data with `!deleteme`.

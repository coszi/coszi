// Media commands send images/videos/audio by URL using the Messenger attachment API.
const { getJson, rand } = require('./util');
const fb = require('./messenger');

const enc = encodeURIComponent;

// Random-image APIs: fetch a URL, then send it as an image.
const pic = (name, description, fetcher, aliases = [], caption) => ({
  name, aliases, category: 'media', cooldown: 4, description,
  async run(ctx) {
    let url;
    try { url = await fetcher(); } catch (e) { return ctx.reply('⚠️ The image service is busy. Try again in a moment.'); }
    if (caption) await ctx.reply(caption);
    try { await ctx.image(url); } catch (e) { await ctx.reply('⚠️ Messenger could not load that image. Try again.'); }
  },
});

// waifu.pics SFW categories
const waifu = (cat, aliases = []) => pic(cat, `Random ${cat} image/GIF (SFW)`, async () => (await getJson(`https://api.waifu.pics/sfw/${cat}`)).url, aliases);

// Commands that just build a URL from the user's input
const built = (name, description, usage, build, aliases = []) => ({
  name, aliases, category: 'media', cooldown: 3, description, usage,
  async run(ctx) {
    const t = ctx.args.join(' ');
    if (!t) return ctx.reply(`Usage: ${ctx.prefix}${usage}`);
    const url = build(t, ctx);
    if (!url) return ctx.reply(`Usage: ${ctx.prefix}${usage}`);
    try { await ctx.image(url); } catch (e) { await ctx.reply('⚠️ Could not generate that image.'); }
  },
});

const memeEnc = (s) => s.replace(/_/g, '__').replace(/-/g, '--').replace(/ /g, '_').replace(/\?/g, '~q').replace(/%/g, '~p').replace(/#/g, '~h').replace(/\//g, '~s').replace(/"/g, "''");
const isUrl = (s) => /^https:\/\/\S+$/i.test(s);

// Send-by-URL commands (image / video / audio / file)
const send = (type, aliases = []) => ({
  name: type, aliases, category: 'media', cooldown: 5, usage: `${type} <https url>`, description: `Send a ${type} from a direct HTTPS link`,
  async run(ctx) {
    const u = ctx.args[0];
    if (!u || !isUrl(u)) return ctx.reply(`Usage: ${ctx.prefix}${type} https://example.com/file`);
    try { await ctx.media(type, u); } catch (e) { await ctx.reply(`⚠️ Messenger couldn't load that ${type}. It must be a direct, public HTTPS link (max 25 MB).`); }
  },
});

module.exports = [
  pic('cat', 'Random cat photo', async () => (await getJson('https://api.thecatapi.com/v1/images/search'))[0].url, ['kitty']),
  pic('dog', 'Random dog photo', async () => (await getJson('https://dog.ceo/api/breeds/image/random')).message, ['puppy']),
  pic('fox', 'Random fox photo', async () => (await getJson('https://randomfox.ca/floof/')).image),
  pic('duck', 'Random duck photo', async () => (await getJson('https://random-d.uk/api/v2/random')).url),
  pic('meme', 'Random meme', async () => (await getJson('https://meme-api.com/gimme')).url, ['memes']),
  pic('wallpaper', 'Random scenic photo', async () => `https://picsum.photos/seed/${rand(1, 1e6)}/1080/720`, ['picsum', 'randomphoto']),
  ...['waifu', 'neko', 'shinobu', 'megumin', 'cuddle', 'cry', 'hug', 'pat', 'smile', 'wave', 'dance', 'happy', 'bonk', 'wink', 'highfive'].map((c) => waifu(c)),
  built('qr', 'Make a QR code', 'qr <text or link>', (t) => `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=10&data=${enc(t)}`, ['qrcode']),
  built('color', 'Preview a color', 'color <hex like ff8800>', (t) => (/^#?[0-9a-f]{6}$/i.test(t.trim()) ? `https://placehold.co/500x500/${t.trim().replace('#', '')}/${t.trim().replace('#', '')}.png` : null), ['colour']),
  built('text2img', 'Turn text into an image', 'text2img <text>', (t) => `https://placehold.co/900x500/1e293b/ffffff/png?text=${enc(t)}&font=montserrat`, ['t2i']),
  built('robot', 'Generate a robot avatar from any text', 'robot <text>', (t) => `https://robohash.org/${enc(t)}.png?size=500x500`, ['robohash']),
  built('avatarify', 'Generate a cartoon avatar from any seed', 'avatarify <text>', (t) => `https://api.dicebear.com/9.x/avataaars/png?seed=${enc(t)}&size=500`, ['cartoon']),
  built('screenshot', 'Screenshot of a website', 'screenshot <https url>', (t) => (isUrl(t.split(' ')[0]) ? `https://image.thum.io/get/width/1000/${t.split(' ')[0]}` : null), ['ss']),
  {
    name: 'memegen', aliases: ['mm'], category: 'media', cooldown: 4, usage: 'memegen <template> | <top text> | <bottom text>',
    description: 'Make a meme (templates: drake, doge, fry, buzz, rollsafe, success, db, cmm, mw, ds)',
    async run(ctx) {
      const [tpl, top, bottom] = ctx.args.join(' ').split('|').map((s) => s.trim());
      if (!tpl) return ctx.reply(`Usage: ${ctx.prefix}memegen drake | no homework | yes homework`);
      const url = `https://api.memegen.link/images/${enc(tpl.toLowerCase())}/${memeEnc(top || '_')}/${memeEnc(bottom || '_')}.png`;
      try { await ctx.image(url); } catch (e) { await ctx.reply('⚠️ Could not make that meme. Check the template name.'); }
    },
  },
  {
    name: 'avatar', aliases: ['pfp'], category: 'media', cooldown: 5, description: 'Show your Messenger profile picture',
    async run(ctx) {
      let pic = ctx.user.pic;
      try { pic = (await fb.profile(ctx.senderId)).profile_pic || pic; } catch (e) { /* fall back to stored */ }
      if (!pic) return ctx.reply('❌ No profile picture available.');
      return ctx.image(pic);
    },
  },
  send('image', ['img', 'photo']),
  send('video', ['vid']),
  send('audio', ['mp3', 'sound']),
  send('file', ['doc']),
];

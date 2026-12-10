const crypto = require('crypto');
const { shuffle, rand } = require('./util');

const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const UNMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
const FLIP = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '?': '¿', '!': '¡', '.': '˙', ',': "'" };
const LEET = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' };

const T = (name, fn, description, aliases = []) => ({
  name, aliases, category: 'tools', description, usage: `${name} <text>`, cooldown: 2,
  async run(ctx) {
    const t = ctx.args.join(' ');
    if (!t) return ctx.reply(`Usage: ${ctx.prefix}${name} <text>`);
    return ctx.reply(String(fn(t)));
  },
});

const cmds = [
  T('reverse', (t) => [...t].reverse().join(''), 'Reverse text'),
  T('upper', (t) => t.toUpperCase(), 'UPPERCASE text', ['uppercase']),
  T('lower', (t) => t.toLowerCase(), 'lowercase text', ['lowercase']),
  T('title', (t) => t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), 'Title Case text'),
  T('mock', (t) => [...t].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join(''), 'mOcKiNg tExT'),
  T('clap', (t) => t.split(/\s+/).join(' 👏 '), 'Add 👏 between 👏 words'),
  T('binary', (t) => [...Buffer.from(t, 'utf8')].map((b) => b.toString(2).padStart(8, '0')).join(' '), 'Text to binary'),
  T('unbinary', (t) => Buffer.from(t.split(/\s+/).map((b) => parseInt(b, 2)).filter((n) => !Number.isNaN(n))).toString('utf8'), 'Binary to text'),
  T('hex', (t) => Buffer.from(t, 'utf8').toString('hex'), 'Text to hex'),
  T('unhex', (t) => Buffer.from(t.replace(/\s/g, ''), 'hex').toString('utf8'), 'Hex to text'),
  T('b64', (t) => Buffer.from(t, 'utf8').toString('base64'), 'Base64 encode', ['base64']),
  T('unb64', (t) => Buffer.from(t, 'base64').toString('utf8'), 'Base64 decode', ['unbase64']),
  T('morse', (t) => [...t.toLowerCase()].map((c) => (c === ' ' ? '/' : MORSE[c] || '')).filter(Boolean).join(' '), 'Text to Morse code'),
  T('unmorse', (t) => t.split(' ').map((c) => (c === '/' ? ' ' : UNMORSE[c] || '')).join(''), 'Morse code to text'),
  T('rot13', (t) => t.replace(/[a-z]/gi, (c) => String.fromCharCode(((c.charCodeAt(0) & 223) - 52) % 26 + (c.charCodeAt(0) & 32) + 65)), 'ROT13 cipher'),
  T('count', (t) => `📝 Characters: ${t.length}\nWords: ${t.trim().split(/\s+/).length}\nLetters: ${(t.match(/\p{L}/gu) || []).length}`, 'Count characters and words', ['wordcount']),
  T('vowels', (t) => `🔤 Vowels: ${(t.match(/[aeiou]/gi) || []).length}`, 'Count vowels'),
  T('slug', (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), 'Make a URL slug'),
  T('uwu', (t) => t.replace(/[rl]/g, 'w').replace(/[RL]/g, 'W').replace(/n([aeiou])/g, 'ny$1') + ' uwu', 'UwU-ify text'),
  T('flip', (t) => [...t.toLowerCase()].reverse().map((c) => FLIP[c] || c).join(''), 'Flip text upside down'),
  T('bigtext', (t) => [...t.toLowerCase()].map((c) => (/[a-z]/.test(c) ? String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 97) + '​' : c)).join(' '), 'BIG regional-indicator letters'),
  T('palindrome', (t) => { const s = t.toLowerCase().replace(/[^a-z0-9]/g, ''); return s && s === [...s].reverse().join('') ? '✅ Yes, it is a palindrome!' : '❌ Not a palindrome.'; }, 'Check if text is a palindrome'),
  T('shuffle', (t) => shuffle(t.split(/\s+/)).join(' '), 'Shuffle the words'),
  T('leet', (t) => [...t.toLowerCase()].map((c) => LEET[c] || c).join(''), '1337 speak'),
  T('urlencode', (t) => encodeURIComponent(t), 'URL-encode text'),
  T('urldecode', (t) => { try { return decodeURIComponent(t); } catch (e) { return '❌ Invalid encoding.'; } }, 'URL-decode text'),
  T('sha256', (t) => crypto.createHash('sha256').update(t).digest('hex'), 'SHA-256 hash'),
  T('md5', (t) => crypto.createHash('md5').update(t).digest('hex'), 'MD5 hash'),
  T('emojify', (t) => t.replace(/\b(love|happy|sad|cool|fire|money|food|cat|dog|sun|moon|star|heart)\b/gi, (m) => ({ love: '❤️', happy: '😄', sad: '😢', cool: '😎', fire: '🔥', money: '💰', food: '🍔', cat: '🐱', dog: '🐶', sun: '☀️', moon: '🌙', star: '⭐', heart: '💖' })[m.toLowerCase()]), 'Swap keywords for emojis'),
  {
    name: 'genpass', aliases: ['password'], category: 'tools', usage: 'genpass [length 8-64]', description: 'Generate a strong random password', cooldown: 3,
    async run(ctx) {
      const n = Math.min(64, Math.max(8, parseInt(ctx.args[0], 10) || 16));
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
      let s = '';
      for (let i = 0; i < n; i++) s += chars[crypto.randomInt(chars.length)];
      return ctx.reply(`🔐 ${s}\n\n(Generated just for you — don't reuse a password someone else has seen.)`);
    },
  },
  {
    name: 'uuid', category: 'tools', description: 'Generate a random UUID',
    async run(ctx) { return ctx.reply(crypto.randomUUID()); },
  },
  {
    name: 'random', aliases: ['rand'], category: 'tools', usage: 'random [min] [max]', description: 'Random number',
    async run(ctx) {
      let a = parseInt(ctx.args[0], 10), b = parseInt(ctx.args[1], 10);
      if (Number.isNaN(a)) { a = 1; b = 100; } else if (Number.isNaN(b)) { b = a; a = 1; }
      if (a > b) [a, b] = [b, a];
      return ctx.reply(`🎲 ${rand(a, b)}`);
    },
  },
];

module.exports = cmds;

const { getJson } = require('./util');

// [from, to, factor] — generated commands like !km2mi 10
const RATIOS = [
  ['km', 'mi', 0.621371], ['mi', 'km', 1.609344], ['kg', 'lb', 2.20462], ['lb', 'kg', 0.453592],
  ['m', 'ft', 3.28084], ['ft', 'm', 0.3048], ['cm', 'in', 0.393701], ['in', 'cm', 2.54],
  ['l', 'gal', 0.264172], ['gal', 'l', 3.78541], ['oz', 'g', 28.3495], ['g', 'oz', 0.035274],
  ['kmh', 'mph', 0.621371], ['mph', 'kmh', 1.609344], ['m', 'yd', 1.09361], ['yd', 'm', 0.9144],
];
const TEMPS = [
  ['c', 'f', (v) => v * 9 / 5 + 32], ['f', 'c', (v) => (v - 32) * 5 / 9],
  ['c', 'k', (v) => v + 273.15], ['k', 'c', (v) => v - 273.15],
];

const make = (from, to, fn) => ({
  name: `${from}2${to}`, category: 'tools', cooldown: 2, usage: `${from}2${to} <number>`,
  description: `Convert ${from} to ${to}`,
  async run(ctx) {
    const v = parseFloat(ctx.args[0]);
    if (Number.isNaN(v)) return ctx.reply(`Usage: ${ctx.prefix}${from}2${to} 10`);
    return ctx.reply(`📐 ${v} ${from} = ${+fn(v).toFixed(4)} ${to}`);
  },
});

module.exports = [
  ...RATIOS.map(([f, t, k]) => make(f, t, (v) => v * k)),
  ...TEMPS.map(([f, t, fn]) => make(f, t, fn)),
  {
    name: 'fx', aliases: ['currency', 'exchange'], category: 'tools', cooldown: 4,
    usage: 'fx <amount> <from> <to>  e.g. fx 100 usd php', description: 'Live currency conversion',
    async run(ctx) {
      const amt = parseFloat(ctx.args[0]);
      const from = (ctx.args[1] || '').toUpperCase();
      const to = (ctx.args[2] || '').toUpperCase();
      if (Number.isNaN(amt) || !from || !to) return ctx.reply(`Usage: ${ctx.prefix}fx 100 usd php`);
      const j = await getJson(`https://open.er-api.com/v6/latest/${from}`);
      if (j.result !== 'success' || !j.rates[to]) return ctx.reply('❌ Unknown currency code.');
      return ctx.reply(`💱 ${amt.toLocaleString()} ${from} = ${(amt * j.rates[to]).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${to}\n(rate ${j.rates[to]})`);
    },
  },
];

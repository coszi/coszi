const ITEMS = require('./items');
const { fmt, addItem } = require('./eco');
const { rand } = require('./util');

const E = 'economy';
const find = (q) => {
  q = (q || '').toLowerCase().replace(/\s+/g, '_');
  return ITEMS[q] ? q : Object.keys(ITEMS).find((k) => ITEMS[k].name.toLowerCase().replace(/\s+/g, '_') === q);
};

module.exports = [
  {
    name: 'shop', aliases: ['store'], category: E, cooldown: 2, description: 'See what you can buy',
    async run(ctx) {
      const rows = Object.entries(ITEMS).filter(([, i]) => i.price).map(([k, i]) => `${i.emoji} ${i.name} (${k}) — ${fmt(i.price)}\n   ${i.desc}`);
      return ctx.reply(`🛒 Shop\n\n${rows.join('\n\n')}\n\nBuy with ${ctx.prefix}buy <item> [qty]`);
    },
  },
  {
    name: 'buy', category: E, cooldown: 2, usage: 'buy <item> [qty]', description: 'Buy an item from the shop',
    async run(ctx) {
      const id = find(ctx.args[0]);
      if (!id || !ITEMS[id].price) return ctx.reply(`❌ That item isn't for sale. See ${ctx.prefix}shop`);
      const qty = Math.min(99, Math.max(1, parseInt(ctx.args[1], 10) || 1));
      const cost = ITEMS[id].price * qty;
      if (ctx.user.money < cost) return ctx.reply(`❌ You need ${fmt(cost)} but only have ${fmt(ctx.user.money)}.`);
      ctx.user.money -= cost;
      addItem(ctx.user, id, qty);
      return ctx.reply(`✅ Bought ${qty}× ${ITEMS[id].emoji} ${ITEMS[id].name} for ${fmt(cost)}.`);
    },
  },
  {
    name: 'sell', category: E, cooldown: 2, usage: 'sell <item|all> [qty]', description: 'Sell items from your inventory',
    async run(ctx) {
      const inv = ctx.user.inv;
      if ((ctx.args[0] || '').toLowerCase() === 'all') {
        let total = 0;
        for (const [k, q] of Object.entries(inv)) {
          if (ITEMS[k] && ITEMS[k].sell > 0 && ITEMS[k].price === null) { total += ITEMS[k].sell * q; delete inv[k]; }
        }
        if (!total) return ctx.reply('You have no loot to sell. (Tools and gifts are kept; sell them one by one.)');
        ctx.user.money += total;
        return ctx.reply(`💰 Sold all loot for ${fmt(total)}.`);
      }
      const id = find(ctx.args[0]);
      if (!id || !inv[id]) return ctx.reply(`❌ You don't have that. See ${ctx.prefix}inventory`);
      if (!ITEMS[id].sell) return ctx.reply('That item can\'t be sold.');
      const qty = Math.min(inv[id], Math.max(1, parseInt(ctx.args[1], 10) || 1));
      addItem(ctx.user, id, -qty);
      ctx.user.money += ITEMS[id].sell * qty;
      return ctx.reply(`💰 Sold ${qty}× ${ITEMS[id].emoji} ${ITEMS[id].name} for ${fmt(ITEMS[id].sell * qty)}.`);
    },
  },
  {
    name: 'inventory', aliases: ['inv', 'bag'], category: E, cooldown: 2, description: 'Your items',
    async run(ctx) {
      const rows = Object.entries(ctx.user.inv).map(([k, q]) => `${ITEMS[k].emoji} ${ITEMS[k].name} ×${q}`);
      return ctx.reply(rows.length ? '🎒 Inventory\n\n' + rows.join('\n') : `🎒 Your inventory is empty. Try ${ctx.prefix}shop or ${ctx.prefix}fish!`);
    },
  },
  {
    name: 'use', category: E, cooldown: 2, usage: 'use <item>', description: 'Use an item (e.g. open a gift box)',
    async run(ctx) {
      const id = find(ctx.args[0]);
      if (!id || !ctx.user.inv[id]) return ctx.reply(`❌ You don't have that item.`);
      if (id === 'gift_box') {
        addItem(ctx.user, id, -1);
        const w = rand(200, 2500);
        ctx.user.money += w;
        return ctx.reply(`🎁 You opened a Gift Box and found ${fmt(w)}!`);
      }
      return ctx.reply(`${ITEMS[id].emoji} ${ITEMS[id].name}: ${ITEMS[id].desc}. It's used automatically.`);
    },
  },
];

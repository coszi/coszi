// Generated earning commands. Add a new one by adding an entry to ACTIVITIES.
const ITEMS = require('./items');
const { fmt, addItem } = require('./eco');
const { rand, pick } = require('./util');

// cd = cooldown seconds, tool = item that gives +50%, fail = chance to fail (and lose a fine), drop = [item, chance]
const ACTIVITIES = {
  work: { cd: 1800, min: 150, max: 450, tool: 'laptop', ok: ['You worked overtime as a call center agent', 'You finished a freelance gig', 'You delivered packages around the city', 'You tutored a student'], desc: 'Work a shift for coins' },
  beg: { cd: 120, min: 5, max: 60, fail: 0.3, fine: 0, ok: ['A kind stranger gave you', 'You found loose change worth', 'A tita at the market handed you'], bad: ['Nobody gave you anything.', 'People walked right past you.'], desc: 'Beg for spare change' },
  fish: { cd: 300, min: 40, max: 200, tool: 'fishing_rod', drop: ['fish', 0.6], ok: ['You cast a line and sold your catch for', 'A good day at the pier! You earned'], desc: 'Go fishing (drops fish)' },
  hunt: { cd: 600, min: 80, max: 300, drop: ['pelt', 0.4], fail: 0.25, fine: 0, ok: ['You tracked game in the forest and earned', 'A successful hunt! You got'], bad: ['The animals got away. Nothing this time.'], desc: 'Go hunting (drops pelts)' },
  mine: { cd: 900, min: 100, max: 400, tool: 'pickaxe', drop: ['gold', 0.35], rare: ['diamond', 0.05], ok: ['You dug deep in the mine and earned', 'You struck a vein worth'], desc: 'Mine ore (drops gold, rarely diamonds)' },
  farm: { cd: 600, min: 60, max: 250, drop: ['crop', 0.5], ok: ['You harvested the rice paddy and made', 'Your vegetables sold for'], desc: 'Tend the farm (drops crops)' },
  dig: { cd: 450, min: 30, max: 220, tool: 'pickaxe', rare: ['treasure', 0.04], ok: ['You dug up some old coins worth', 'You found buried loot worth'], desc: 'Dig for buried treasure' },
  search: { cd: 240, min: 20, max: 150, fail: 0.2, fine: 0, ok: ['You searched the couch and found', 'You looked under the bed and found'], bad: ['You found nothing but dust.'], desc: 'Search around for coins' },
  crime: { cd: 1200, min: 300, max: 900, fail: 0.45, fine: 400, ok: ['You pulled off a heist and got away with', 'A shady deal netted you'], bad: ['You were caught by the barangay tanod!'], desc: 'High risk, high reward' },
};

module.exports = Object.entries(ACTIVITIES).map(([name, a]) => ({
  name, category: 'economy', cooldown: a.cd, description: a.desc,
  async run(ctx) {
    const u = ctx.user;
    if (a.fail && Math.random() < a.fail) {
      const fine = a.fine ? Math.min(u.money, a.fine) : 0;
      u.money -= fine;
      return ctx.reply(`😬 ${pick(a.bad || ['That did not go well.'])}${fine ? ` You paid ${fmt(fine)} in fines.` : ''}`);
    }
    let amt = rand(a.min, a.max);
    const boosted = a.tool && u.inv[a.tool] > 0;
    if (boosted) amt = Math.floor(amt * 1.5);
    u.money += amt;
    let extra = '';
    for (const [item, chance] of [a.drop, a.rare].filter(Boolean)) {
      if (Math.random() < chance) { addItem(u, item, 1); extra += `\n${ITEMS[item].emoji} You also got a ${ITEMS[item].name}!`; }
    }
    return ctx.reply(`${pick(a.ok)} ${fmt(amt)}${boosted ? ` (${ITEMS[a.tool].emoji} +50%)` : ''}.${extra}`);
  },
}));

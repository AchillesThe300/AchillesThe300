// The rules of the colony. No page, no graphics: a mission is a plain object,
// so it can be saved, loaded and tested.
import { SITES, MODULES, PARTNERS, EVENTS, POOL_SOLS, RECRUITS, CONCEPTS, MISSION_SOLS } from './data.js';

const byId = (list, id) => list.find((x) => x.id === id);
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const round1 = (v) => Math.round(v * 10) / 10;

export const moduleById = (id) => byId(MODULES, id);
export const siteOf = (m) => byId(SITES, m.site);
export const isSurface = (slot) => slot < 4;

function random(m) {
  // Small seeded generator, kept in the save so a reload cannot reroll the dice.
  m.rng = (m.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(m.rng ^ (m.rng >>> 15), 1 | m.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function person(p) {
  return { health: 96, food: 88, sleep: 88, morale: 88, job: 'auto', kid: false, ...p };
}

export function createMission(config, seed = Date.now() % 2147483647) {
  const site = byId(SITES, config.site);
  const partner = byId(PARTNERS, config.partner);
  const name = (config.name || '').trim() || 'David Juni';
  const surname = name.split(/\s+/).slice(1).pop() || name;
  const m = {
    version: 1, rng: seed | 0, sol: 1, clock: 0.12,
    site: site.id, career: config.career, trait: config.trait, partner: partner.id, name, surname,
    budget: 50 + site.grant + (config.career === 'planner' ? 25 : 0),
    massCap: 50 + (config.career === 'engineer' ? 8 : 0),
    grid: Array(12).fill(null),
    crew: [], dust: 0, flare: 0, backup: 0, bricks: 0,
    bond: config.family === 'couple' ? 45 : 35, temp: 21,
    concepts: ['mission_design'], used: [], pending: null, log: [], lastDinner: -9,
    arrivals: 0, ended: null, endless: false,
  };
  m.grid[0] = { id: 'solar', ready: 1 };
  m.grid[4] = { id: 'eclss', ready: 1 };
  m.grid[5] = { id: 'quarters', ready: 1 };
  m.crew.push(person({ name, role: roleName(config.career), skin: config.skin, stripe: config.stripe, hair: config.hair || 'short', hairColor: '#1c1410' }));
  m.crew.push(person({ name: partner.name, role: `${partner.role}, partner`, skin: partner.skin, stripe: partner.stripe, hair: partner.hair, hairColor: partner.hairColor, morale: 90 }));
  if (config.family === 'family') {
    m.crew.push(person({ name: `Leo ${surname}`, role: 'Junior cadet, family', kid: true, skin: config.skin, stripe: 'blue', hair: 'short', hairColor: '#2a1a10', health: 98, morale: 92 }));
    m.crew.push(person({ name: 'Dr. Elena Rostova', role: 'Habitat architect', skin: 0, stripe: 'blue', hair: 'long', hairColor: '#8a4b22', health: 94, morale: 85 }));
  }
  // Twelve sols of supplies per person came down with the lander.
  const n = m.crew.length;
  m.air = 12 * n; m.water = 12 * n; m.food = 12 * n;
  // Shuffle the pool of surprises once.
  const pool = EVENTS.filter((e) => !e.sol).map((e) => e.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random(m) * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  m.pool = pool;
  note(m, `Touchdown at ${site.name}. ${name} and ${partner.name} pressurized the first habitat.`, 'good');
  return m;
}

const roleName = (id) => ({ engineer: 'Systems engineer', botanist: 'Astro-botanist', medic: 'Flight surgeon', planner: 'Mission planner' }[id]);

export function note(m, text, tone = 'info') {
  m.log.unshift({ sol: m.sol, text, tone });
  if (m.log.length > 60) m.log.pop();
}

/** What one module really does in this mission, with the site, career, trait and partner counted in. */
export function moduleStats(m, id) {
  const d = moduleById(id);
  const site = siteOf(m);
  let { gen, use, air, water, food } = d;
  if (gen) {
    if (id === 'solar') gen *= site.solar;
    gen *= 1 + (m.career === 'engineer' ? 0.15 : 0) + (m.trait === 'analytical' ? 0.10 : 0);
    gen = Math.round(gen);
  }
  if (id === 'isru') {
    const k = (site.ice / 0.72) * (m.trait === 'curious' ? 1.15 : 1);
    air *= k; water *= k;
  }
  if (id === 'hydro') {
    const k = 1 + (m.career === 'botanist' ? 0.2 : 0) + (m.partner === 'maya' ? 0.1 : 0);
    air *= k; food *= k;
  }
  return { ...d, gen, use, air: round1(air), water: Math.round(water * 100) / 100, food: round1(food), income: id === 'isru' ? (m.partner === 'sam' ? 4 : 3) : 0 };
}

export const launchedMass = (m) => m.grid.reduce((a, s) => a + (s ? moduleById(s.id).mass : 0), 0);
export const readyCount = (m, id) => m.grid.filter((s) => s && s.id === id && s.ready <= m.sol).length;
export const beds = (m) => 2 + m.grid.reduce((a, s) => a + (s && s.ready <= m.sol ? moduleById(s.id).beds || 0 : 0), 0);

/** Everything the colony makes and uses in one sol, right now. */
export function rates(m) {
  let gen = m.partner === 'mateo' ? 12 : 0;
  let use = m.flare > 0 ? 10 : 0;
  const make = { air: 0, water: 0, food: 0 };
  const spend = { air: m.crew.length, water: m.crew.length, food: m.crew.length };
  const kinds = new Set();
  for (const s of m.grid) {
    if (!s || s.ready > m.sol) continue;
    const d = moduleStats(m, s.id);
    kinds.add(s.id);
    gen += s.id === 'solar' && m.dust > 0 ? Math.round(d.gen * 0.35) : d.gen;
    use += d.use;
  }
  gen += m.crew.filter((c) => c.job === 'power').length * 5;
  if (m.backup > 0) gen = Math.max(gen, use);
  const ratio = use > 0 ? Math.min(1, gen / use) : 1;
  for (const s of m.grid) {
    if (!s || s.ready > m.sol) continue;
    const d = moduleStats(m, s.id);
    for (const k of ['air', 'water', 'food']) {
      if (d[k] > 0) make[k] += d[k] * ratio; else spend[k] -= d[k];
    }
  }
  if (kinds.has('hydro')) make.food += 0.75 * m.crew.filter((c) => c.job === 'farming').length;
  if (kinds.has('isru')) make.water += 0.75 * m.crew.filter((c) => c.job === 'isru').length;
  const net = {}, left = {};
  for (const k of ['air', 'water', 'food']) {
    net[k] = round1(make[k] - spend[k]);
    left[k] = net[k] >= 0 ? Infinity : Math.max(0, Math.floor(m[k] / -net[k]));
  }
  const closure = Math.round(['air', 'water', 'food'].reduce((a, k) => a + Math.min(1, make[k] / spend[k]), 0) / 3 * 100);
  return { gen, use, spare: gen - use, ratio, make, spend, net, left, closure, kinds: kinds.size };
}

export function average(m, key) {
  return Math.round(m.crew.reduce((a, c) => a + c[key], 0) / m.crew.length);
}

export function canBuild(m, id, slot) {
  const d = moduleById(id);
  if (m.grid[slot]) return { ok: false, why: `${moduleById(m.grid[slot].id).name} is already here.` };
  if ((d.zone === 'surface') !== isSurface(slot)) {
    return { ok: false, why: d.zone === 'surface' ? `${d.name} goes on a surface pad, outside.` : `${d.name} goes in a habitat bay, on the tunnel.` };
  }
  return canAfford(m, id);
}

export function canAfford(m, id) {
  const d = moduleById(id);
  if (m.budget < d.cost) return { ok: false, why: `You need $${d.cost - m.budget}M more.` };
  const free = m.massCap - launchedMass(m);
  if (d.mass > free) return { ok: false, why: `Too heavy: ${d.mass} t, and ${free} t is left on the rocket.` };
  return { ok: true };
}

export function build(m, id, slot) {
  const check = canBuild(m, id, slot);
  if (!check.ok) return check;
  const d = moduleById(id);
  m.budget -= d.cost;
  m.grid[slot] = { id, ready: m.sol + 1 };
  note(m, `Started building: ${d.name.toLowerCase()} ($${d.cost}M, ${d.mass} t). Ready next sol.`);
  return { ok: true };
}

export const refundFor = (id) => Math.floor(moduleById(id).cost / 2);

export function recycle(m, slot) {
  const s = m.grid[slot];
  if (!s) return { ok: false, why: 'Nothing is built here.' };
  m.grid[slot] = null;
  m.budget += refundFor(s.id);
  for (const c of m.crew) if (!jobOpen(m, c, c.job).ok) c.job = 'auto';
  note(m, `Recycled: ${moduleById(s.id).name.toLowerCase()} (+$${refundFor(s.id)}M).`);
  return { ok: true };
}

export function jobOpen(m, who, job) {
  if (who.kid && job !== 'auto' && job !== 'rest') return { ok: false, why: 'Too young for this job.' };
  if (job === 'farming' && !m.grid.some((s) => s?.id === 'hydro')) return { ok: false, why: 'Build a greenhouse first.' };
  if (job === 'isru' && !m.grid.some((s) => s?.id === 'isru')) return { ok: false, why: 'Build an ice extractor first.' };
  return { ok: true };
}

export function assign(m, index, job) {
  const c = m.crew[index];
  const check = jobOpen(m, c, job);
  if (check.ok) c.job = job;
  return check;
}

export const DINNER_COST = 2;
export function dinnerReady(m) {
  const wait = m.lastDinner + 3 - m.sol;
  if (wait > 0) return { ok: false, why: `Next dinner in ${wait} ${wait === 1 ? 'sol' : 'sols'}` };
  if (m.budget < DINNER_COST) return { ok: false, why: `You need $${DINNER_COST}M` };
  return { ok: true };
}
export function dinner(m) {
  const check = dinnerReady(m);
  if (!check.ok) return check;
  m.budget -= DINNER_COST; m.lastDinner = m.sol;
  m.bond = clamp(m.bond + 6);
  for (const c of m.crew) { c.morale = clamp(c.morale + 7); c.food = clamp(c.food + 6); }
  note(m, 'The whole colony sat down to dinner. Bond +6%, morale +7%.', 'good');
  unlock(m);
  return { ok: true };
}

function learn(m, id) {
  if (m.concepts.includes(id)) return;
  m.concepts.push(id);
  note(m, `Concept earned: ${byId(CONCEPTS, id).name}.`, 'good');
}

function unlock(m) {
  const r = rates(m);
  if (r.kinds >= 5 && r.ratio >= 1) learn(m, 'systems_eng');
  if (readyCount(m, 'isru')) learn(m, 'isru');
  if (m.bond >= 55) learn(m, 'collab');
}

export const eventById = (id) => byId(EVENTS, id);

/** The effects of a choice in this mission: a planner softens the cost of cutting cargo. */
export function choiceEffects(m, event, index) {
  const fx = { ...event.choices[index].fx };
  if (m.career === 'planner' && event.concept === 'descoping') {
    for (const k in fx) if (fx[k] < 0) fx[k] = Math.ceil(fx[k] / 2);
  }
  return fx;
}

export function resolveEvent(m, index) {
  const e = eventById(m.pending);
  if (!e) return;
  const fx = choiceEffects(m, e, index);
  if (fx.budget) m.budget = Math.max(0, m.budget + fx.budget);
  if (fx.mass) m.massCap += fx.mass;
  if (fx.bond) m.bond = clamp(m.bond + fx.bond);
  for (const k of ['air', 'water', 'food']) if (fx[k]) m[k] = Math.max(0, m[k] + fx[k]);
  for (const k of ['dust', 'flare', 'backup']) if (fx[k]) m[k] = Math.max(m[k], fx[k]);
  for (const c of m.crew) {
    if (fx.health) c.health = clamp(c.health + hurt(m, fx.health));
    if (fx.morale) c.morale = clamp(c.morale + fx.morale);
    if (fx.sleep) c.sleep = clamp(c.sleep + fx.sleep);
  }
  m.pending = null;
  note(m, e.choices[index].log);
  learn(m, e.concept);
  unlock(m);
}

const habitatTarget = (ratio) => 21 - (1 - ratio) * 45;

/** Outside air in °C at a moment of the sol (0 is sunrise), from the site's typical day and night. */
export function outsideTemp(m, clock) {
  const [low, high] = siteOf(m).temps;
  const warmth = clock < 0.68 ? Math.sin(Math.PI * Math.min(1, clock / 0.68 * 0.8)) : 0.59 * (1 - (clock - 0.68) / 0.32);
  return Math.round(low + (high - low) * Math.max(0, warmth) - (m.dust > 0 ? 6 : 0));
}

const hurt = (m, v) => (v < 0 && m.trait === 'resilient' ? v * 0.85 : v);

/** Move the colony on by one sol. */
export function nextSol(m) {
  if (m.pending || m.ended) return;
  const r = rates(m);
  const heal = 1 + (m.career === 'medic' ? 0.2 : 0) + (m.partner === 'priya' ? 0.1 : 0);
  const out = {};
  for (const k of ['air', 'water', 'food']) {
    m[k] = round1(clamp(m[k] + r.net[k], 0, 20 * m.crew.length));
    out[k] = m[k] <= 0 && r.net[k] < 0;
  }
  // Heaters run on the same grid: when power falls short, the habitat cools.
  m.temp = round1(m.temp + (habitatTarget(r.ratio) - m.temp) * 0.6);
  const commons = readyCount(m, 'commons'), hydro = readyCount(m, 'hydro'), homes = readyCount(m, 'quarters');
  const crowded = m.crew.length > beds(m);

  for (const c of m.crew) {
    c.food = clamp(c.food + (out.food ? -22 : 6));
    let sleep = { auto: 4, rest: 14 }[c.job] ?? -5;
    if (sleep > 0) sleep *= heal;
    if (crowded) sleep -= 4;
    c.sleep = clamp(c.sleep + sleep);
    let mood = -2.5 + homes * 0.8 + commons * 1.8 + hydro * 0.7 + (m.bond / 100) * 1.5;
    if (r.ratio < 1) mood -= 3;
    if (m.temp < 18) mood -= 2;
    if (m.dust > 0) mood -= 1.5;
    if (crowded) mood -= 1.5;
    if (c.sleep < 40) mood -= 3;
    if (c.food < 40) mood -= 4;
    c.morale = clamp(c.morale + mood);
    let harm = 0;
    if (out.air) harm -= 30;
    if (out.water) harm -= 16;
    if (c.food < 35) harm -= 15; else if (c.food < 60 && out.food) harm -= 6;
    if (c.sleep < 25) harm -= 4;
    if (m.temp < 4) harm -= 9; else if (m.temp < 12) harm -= 4;
    c.health = clamp(c.health + (harm < 0 ? hurt(m, harm) : (1 + commons * 2) * heal));
  }

  const mood = average(m, 'morale');
  m.bond = clamp(round1(m.bond + (mood >= 70 ? 1.2 : mood < 45 ? -2 : 0) + commons * 0.8));

  m.sol += 1;
  for (const k of ['dust', 'flare', 'backup']) if (m[k] > 0) m[k] -= 1;
  m.budget += 3;
  const drills = readyCount(m, 'isru');
  if (drills) {
    m.budget += drills * moduleStats(m, 'isru').income;
    m.bricks += drills;
    if (m.bricks >= 3) { m.bricks -= 3; m.massCap += 1; }
  }
  for (const s of m.grid) if (s && s.ready === m.sol) note(m, `${moduleById(s.id).name} is up and running.`, 'good');
  if (r.ratio < 1) note(m, `Power fell short by ${r.use - r.gen} kW. Every module ran at ${Math.round(r.ratio * 100)}% and the habitat is ${Math.round(m.temp)} °C.`, 'bad');
  for (const k of ['air', 'water', 'food']) if (out[k]) note(m, `The colony is out of ${k}.`, 'bad');

  const roomy = ['air', 'water', 'food'].every((k) => m[k] >= 5 * m.crew.length);
  if (m.sol % 6 === 0 && m.bond >= 70 && roomy && m.crew.length < beds(m) && m.arrivals < RECRUITS.length) {
    const n = RECRUITS[m.arrivals++];
    m.crew.push(person({ ...n, name: n.name || `${n.first} ${m.surname}`, health: 98, food: 90, sleep: 95, morale: 95 }));
    note(m, `${m.crew.at(-1).name} joined the colony. ${n.role}.`, 'good');
    m.arrived = m.crew.length - 1;
  }

  if (m.crew.some((c) => c.health <= 0) || average(m, 'health') < 20) {
    m.ended = 'evacuated';
    note(m, 'Mission control ordered an emergency return to orbit.', 'bad');
    return;
  }
  if (m.sol >= MISSION_SOLS && !m.endless) { m.ended = 'complete'; unlock(m); return; }

  const fixed = EVENTS.find((e) => e.sol === m.sol);
  const has = (e) => !e.needs || readyCount(m, e.needs);
  if (fixed && has(fixed)) m.pending = fixed.id;
  else if (fixed || POOL_SOLS.includes(m.sol) || (m.endless && m.sol % 5 === 0)) {
    if (!m.pool.length) m.pool = EVENTS.filter((e) => !e.sol).map((e) => e.id);
    const at = m.pool.findIndex((id) => has(eventById(id)));
    if (at >= 0) m.pending = m.pool.splice(at, 1)[0];
  } else if (!m.dust && random(m) < siteOf(m).dustChance) {
    m.dust = 2;
    note(m, 'A dust storm rolled in. Solar power drops 65% for two sols.', 'bad');
  }
  unlock(m);
}

/** One line from mission control: the most urgent thing to do next. */
export function advice(m) {
  const r = rates(m);
  const coming = (id) => m.grid.some((s) => s && s.id === id && s.ready > m.sol);
  const sols = (n) => (n < 1 ? 'runs out today' : `runs out in ${n} ${n === 1 ? 'sol' : 'sols'}`);
  const free = (zone) => m.grid.some((s, i) => !s && isSurface(i) === (zone === 'surface'));
  const an = (x) => `${/^[aeiou]/i.test(x.name) ? 'an' : 'a'} ${x.name.toLowerCase()}`;
  const money = (x) => (m.budget < x.cost ? ` You need $${x.cost - m.budget}M more.` : x.mass > m.massCap - launchedMass(m) ? ' The rocket is full, so recycle something first.' : '');
  if (r.ratio < 1) {
    const text = `Power is ${r.use - r.gen} kW short, so every module runs at ${Math.round(r.ratio * 100)}% and the habitat is getting cold.`;
    if (coming('solar') || coming('nuclear')) return { tone: 'warn', text: `${text} More power comes on next sol.` };
    if (m.dust > 0 && r.use <= r.gen + 15) return { tone: 'warn', text: `${text} The dust clears in ${m.dust} ${m.dust === 1 ? 'sol' : 'sols'}. Put people on the power grid until then.` };
    if (!free('surface')) return { tone: 'bad', text: `${text} The pads are full: swap a solar array for a reactor, or put people on the power grid.`, pick: 'nuclear' };
    const reactor = m.budget >= 22 && m.grid.some((s) => s?.id === 'solar') && !m.grid.some((s) => s?.id === 'nuclear');
    return { tone: 'bad', text: `${text} Add a ${reactor ? 'reactor' : 'solar array'}, or put someone on the power grid.`, pick: reactor ? 'nuclear' : 'solar' };
  }
  const ice = free('surface') && !m.grid.some((s) => s?.id === 'isru');
  const fix = { food: 'hydro', air: 'eclss', water: ice ? 'isru' : 'eclss' };
  const low = ['food', 'water', 'air'].filter((k) => r.left[k] <= MISSION_SOLS - m.sol || (m.endless && r.left[k] < 12)).sort((x, y) => r.left[x] - r.left[y])[0];
  if (low) {
    const mod = moduleById(fix[low]);
    const name = low[0].toUpperCase() + low.slice(1);
    const tone = r.left[low] <= 5 ? 'bad' : 'warn';
    if (coming(fix[low])) return { tone: 'info', text: `${name} ${sols(r.left[low])}. The new ${mod.name.toLowerCase()} starts next sol.` };
    if (!free(mod.zone)) return { tone, text: `${name} ${sols(r.left[low])} and every bay is full. Recycle something you can spare, or put people on ${low === 'food' ? 'crops' : 'the ice drill'}.` };
    return { tone, text: `${name} ${sols(r.left[low])}. Build ${an(mod)}.${money(mod)}`, pick: mod.id };
  }
  const tired = m.crew.find((c) => c.sleep < 35);
  if (tired) return { tone: 'warn', text: `${tired.name} is worn out. Give them a rest.` };
  if (m.crew.length > beds(m)) return { tone: 'warn', text: 'There are more people than beds. Build a family habitat.', pick: 'quarters' };
  if (average(m, 'morale') < 70 && !readyCount(m, 'commons') && !coming('commons')) return { tone: 'warn', text: 'Morale is slipping. Build a commons, or host a family dinner.', pick: 'commons' };
  if (m.bond < 70) return { tone: 'good', text: `Supplies are steady. Raise the community bond to 70% (now ${Math.round(m.bond)}%) and new colonists will join.` };
  if (m.crew.length >= beds(m)) return { tone: 'good', text: 'The colony is thriving. Build a family habitat so more people can join.', pick: 'quarters' };
  return { tone: 'good', text: 'The colony is thriving. New colonists arrive every sixth sol.' };
}

export function score(m) {
  const r = rates(m);
  const parts = {
    supplies: r.closure,
    crew: Math.round((average(m, 'health') + average(m, 'morale')) / 2),
    bond: Math.round(m.bond),
    concepts: Math.round(m.concepts.length / CONCEPTS.length * 100),
    thrift: Math.round(60 * Math.min(1, m.crew.length * 9 / Math.max(1, launchedMass(m))) + 40 * Math.min(1, m.budget / 50)),
  };
  let total = Math.round(Object.values(parts).reduce((a, b) => a + b, 0) / 5);
  if (m.ended === 'evacuated') total = Math.round(total * m.sol / MISSION_SOLS / 2);
  const rank = m.ended === 'evacuated' ? 'Emergency return to orbit'
    : total >= 95 ? 'Artemis master systems architect'
    : total >= 75 ? 'Mars habitat pioneer director' : 'Colony survivor';
  return { ...parts, total, rank };
}

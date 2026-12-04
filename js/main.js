import META from './hero-meta.js';
import { createGarageBot } from './garage-bot.js';
import { BLING, TRUCK_SKINS, wearBling, truckSkinSvg } from './bling.js';

const sprite = (layer, colour) => (layer === 'body' ? `./static/hero/bot-body-${colour}.webp` : `./static/hero/bot-${layer}.webp`);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { ten_wins: 'Grocery Dynasty', galaxy: 'Grocery Galaxy', hat_trick: 'Hat-Trick Hauler', unstoppable: 'Unstoppable Conveyor', clean_sheet: 'Clean Sheet', light_speed: 'Speed of Light Delivery', photo_finish: 'Photo Finish', twenty_grand: 'Twenty Grand Groceries', midnight_marathon: 'Midnight Marathon', seven_town_sweep: 'Seven-Town Sweep', ten_k_km: 'Five Thousand Kilometre Club', oslo_overdrive: 'Karl Johan Overdrive' };

function botCard(host, { title, achievement, text, ids, colour = 'red', eyes = 'dots', dark = false }) {
  const card = document.createElement('div');
  card.className = 'card';
  const stage = document.createElement('div');
  stage.className = 'stage' + (dark ? ' dark' : '');
  card.append(stage);
  const bot = createGarageBot(stage, { meta: META.bot, sprite, colour, eyes, reduced, label: `Jump: ${title}` });
  const worn = wearBling(bot, ids, { reduced });
  if (title) card.insertAdjacentHTML('beforeend', `<h3>${title}</h3>${achievement ? `<span class="ach">🏆 ${achievement}</span>` : ''}<p>${text || ''}</p>`);
  host.append(card);
  return { bot, worn, card };
}

for (const b of BLING) botCard(document.getElementById(b.slot), { title: b.name, achievement: NAMES[b.achievement], text: b.blurb.split(': ').pop(), ids: [b.id], colour: { head: 'milk', neck: 'red', ears: 'leaf' }[b.slot] });

const SETS = [
  { title: 'The Tycoon', ids: ['dynasty_crown', 'hat_trick_chain', 'lightning_earrings'], colour: 'ink', dark: true },
  { title: 'Galaxy Gala', ids: ['galaxy_tiara', 'flawless_pearls', 'banana_hoops'], colour: 'plum' },
  { title: 'Speed Demon', ids: ['unstoppable_chain', 'lightning_earrings'], colour: 'carrot', eyes: 'visor' },
  { title: 'Lemon Royalty', ids: ['dynasty_crown', 'flawless_pearls', 'banana_hoops'], colour: 'lemon', eyes: 'happy' },
];
for (const s of SETS) botCard(document.getElementById('sets'), { ...s, text: s.ids.map(id => BLING.find(b => b.id === id).name).join(' · ') });

const trucks = document.getElementById('trucks');
const STOCK = { color: 'red', carriage: 'box', head: 'flat', decal: 'stripe', eyes: 'dots', visor: 'none' };
const truckCard = (host, html, title, ach, text) => {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<div class="tstage">${html}</div><h3>${title}</h3>${ach ? `<span class="ach">🏆 ${ach}</span>` : ''}<p>${text}</p>`;
  host.append(card);
};
truckCard(trucks, truckSkinSvg(STOCK, null, null, 'truck'), 'Stock truck', '', 'For comparison: the normal truck, unchanged.');
for (const s of TRUCK_SKINS) truckCard(trucks, truckSkinSvg(STOCK, s.id, null, 'truck'), s.name, NAMES[s.achievement], s.blurb.split(': ').pop());

const rides = document.getElementById('rides');
const RIDES = [
  ['dynasty_crown', 'gold', STOCK, 'Crown + 24-Karat Rims'],
  ['galaxy_tiara', 'galaxy', { ...STOCK, color: 'plum', head: 'slant' }, 'Tiara + Star Rims'],
  ['dynasty_crown', 'midnight', { ...STOCK, color: 'milk', head: 'high', carriage: 'cooler' }, 'Crown on a high cab'],
  ['galaxy_tiara', 'norway', { ...STOCK, head: 'nose', carriage: 'canvas' }, 'Tiara on a nose cab'],
];
for (const [hat, skin, look, title] of RIDES) truckCard(rides, truckSkinSvg(look, skin, hat, 'truck'), title, '', 'When the bot wears a crown or tiara, it rides on the cab roof too.');

// dress-up mirror: one per slot
const mirror = botCard(document.getElementById('mirror'), { title: 'Your bot', text: 'Pick one per slot. Only claimed achievements unlock items in the real game.', ids: [], colour: 'red' });
const outfit = { head: null, neck: null, ears: null };
const bar = document.getElementById('dressup');
for (const b of BLING) {
  const btn = document.createElement('button');
  btn.textContent = b.name;
  btn.setAttribute('aria-pressed', 'false');
  btn.onclick = () => {
    outfit[b.slot] = outfit[b.slot] === b.id ? null : b.id;
    for (const other of bar.children) other.setAttribute('aria-pressed', String(Object.values(outfit).includes(other.dataset.id)));
    mirror.worn.set(Object.values(outfit).filter(Boolean));
    mirror.bot.hop();
  };
  btn.dataset.id = b.id;
  bar.append(btn);
}

// Unit tests for the two paid backgrounds (data.ts): price, one-time purchase, selection, and the
// repair of a hand-edited world list in a save. Run: node test/worlds.test.mjs
import { build } from '../build/node_modules/esbuild/lib/main.js';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const buildDir = resolve(here, '../build');
const out = join(buildDir, 'worlds.test.bundle.mjs');
await build({ entryPoints: [resolve(here, '../game-source/data.ts')], bundle: true, format: 'esm', outfile: out, platform: 'node', nodePaths: [join(buildDir, 'node_modules')], absWorkingDir: buildDir, logLevel: 'warning' });
const D = await import(pathToFileURL(out).href + '?t=' + Date.now());

let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + ' ' + extra); } };

console.log('backgrounds (worlds): prices, buying and saving them in the profile');
{
  const W = D.worlds, P = D.worldPrices;
  check('there is a price for every world', P.length === W.length, `prices=${P.length} worlds=${W.length}`);
  check('the first world is free', P[0] === 0 && D.ownsWorld(D.starter, 0));
  const kupa = W.findIndex(w => w.name === 'קופה ראשית'), survival = W.findIndex(w => w.name === 'הישרדות');
  check('the two new worlds are in the list', kupa > 0 && survival > 0, `${kupa},${survival}`);
  // D29: every world price is doubled — 800 / 2,400 / 5,200 / 10,000 (kupa) / 10,000 (island) / 16,000.
  check('the prices are the doubled list', JSON.stringify(P) === JSON.stringify([0, 800, 2400, 5200, 10000, 10000, 16000]), JSON.stringify(P));
  check('קופה ראשית costs 10000', P[kupa] === 10000, 'price=' + P[kupa]);
  check('הישרדות costs 16000', P[survival] === 16000, 'price=' + P[survival]);
  check('each new world has its own tag', W[kupa].tag === 'KUPA RASHIT' && W[survival].tag === 'HISARDUT', W[kupa].tag + '/' + W[survival].tag);
  for (const i of [kupa, survival]) {
    const w = W[i];
    check(`world ${i} has a name, a subtitle and colours`, !!w.name && !!w.sub && w.sky.length === 3 && w.accents.length === 4, JSON.stringify(w));
  }

  // A world is locked until it is bought, and the bank has to cover the price.
  const poor = D.normalizeProfile({ ...D.starter, coins: 9999 });
  check('a paid world starts locked', !D.ownsWorld(poor, kupa) && !D.ownsWorld(poor, survival));
  check('one coin short does not unlock it', D.unlockWorld(poor, kupa) === poor || (D.unlockWorld(poor, kupa).worlds || []).indexOf(kupa) < 0);
  check('and it does not take the coins either', D.unlockWorld(poor, kupa).coins === 9999);
  const sad = D.unlockWorld(poor, survival);
  check('the pricier world does not unlock while the bank is short', sad.coins === 9999 && !D.ownsWorld(sad, survival));

  // Buying: exact coins, world added to the profile, selected, price paid once.
  const rich = D.normalizeProfile({ ...D.starter, coins: 10000 });
  const bought = D.unlockWorld(rich, kupa);
  check('קופה ראשית unlocks for exactly 10000', bought.coins === 0 && D.ownsWorld(bought, kupa), JSON.stringify({ coins: bought.coins, worlds: bought.worlds }));
  check('buying it also selects it', bought.world === kupa, 'world=' + bought.world);
  check('and it is remembered in profile.worlds', Array.isArray(bought.worlds) && bought.worlds.includes(kupa), JSON.stringify(bought.worlds));
  const again = D.unlockWorld(bought, kupa);
  check('picking it again costs nothing', again.coins === 0 && again.world === kupa);
  const rich6 = D.normalizeProfile({ ...D.starter, coins: 16100 });
  const bought6 = D.unlockWorld(rich6, survival);
  check('הישרדות costs 16000 and keeps the change', bought6.coins === 100 && bought6.world === survival, JSON.stringify({ coins: bought6.coins, worlds: bought6.worlds }));
  check('a world bought once is not charged again', D.unlockWorld(bought, kupa).coins === bought.coins);
  const both = D.unlockWorld(D.unlockWorld(D.normalizeProfile({ ...D.starter, coins: 26000 }), kupa), survival);
  check('buying both leaves 0 coins and both owned', both.coins === 0 && D.ownsWorld(both, kupa) && D.ownsWorld(both, survival), JSON.stringify({ coins: both.coins, worlds: both.worlds }));
  check('the owned list stays sorted and unique', both.worlds.join(',') === [...new Set(both.worlds)].sort((a, b) => a - b).join(','), JSON.stringify(both.worlds));

  // D29: every world can be bought at exactly its listed price, and not one coin before it.
  for (let i = 1; i < W.length; i++) {
    const short = D.unlockWorld(D.normalizeProfile({ ...D.starter, coins: P[i] - 1 }), i);
    check(`${W[i].name}: one coin short keeps it locked (${P[i]})`, !D.ownsWorld(short, i) && short.coins === P[i] - 1, JSON.stringify({ worlds: short.worlds, coins: short.coins }));
    const ok = D.unlockWorld(D.normalizeProfile({ ...D.starter, coins: P[i] }), i);
    check(`${W[i].name}: exactly ${P[i]} opens it and leaves 0`, D.ownsWorld(ok, i) && ok.coins === 0 && ok.world === i, JSON.stringify({ worlds: ok.worlds, coins: ok.coins }));
  }

  // Saves: a stored world list is repaired, an unknown world is dropped, an unowned one is never selected.
  const fixed = D.normalizeProfile({ ...D.starter, coins: 10, worlds: [0, survival, survival, 99, -1, 'x'], world: 99 });
  check('a hand-edited world list is cleaned up', fixed.worlds.join(',') === [0, survival].join(','), JSON.stringify(fixed.worlds));
  check('an unknown world cannot stay selected', fixed.world === 0, 'world=' + fixed.world);
  const unowned = D.normalizeProfile({ ...D.starter, coins: 10, worlds: [0], world: survival });
  check('an unowned world is not selected on load', unowned.world === 0, 'world=' + unowned.world);
  const legacy = D.normalizeProfile({ coins: 10, owned: ['mia'], runner: 'mia', world: 2 });
  check('a pre-shop save that used another world keeps all of them', legacy.world === 2 && legacy.worlds.length === W.length, JSON.stringify(legacy.worlds));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

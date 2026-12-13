// Ember Sigil — Node 22+ entry point.
//   node main.ts           self-check: files, offline-ness, game balance simulation
//   node main.ts --serve   serve game/ at http://localhost:8138
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root: string = dirname(fileURLToPath(import.meta.url));

if (process.argv.includes('--serve')) {
  const types: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };
  createServer((req, res) => {
    const path: string = join(root, 'game', req.url === '/' ? 'index.html' : (req.url ?? '').split('?')[0]);
    if (!existsSync(path) || !statSync(path).isFile()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(readFileSync(path));
  }).listen(8138, () => console.log('Ember Sigil at http://localhost:8138'));
} else {
  let failures = 0;
  const check = (name: string, ok: boolean, detail = ''): void => {
    console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  (' + detail + ')' : ''));
    if (!ok) failures++;
  };

  const required: string[] = ['main.ts', 'README.md', 'LICENSE',
    'game/index.html', 'game/style.css', 'game/game.js',
    'screenshots/01-start.png', 'screenshots/02-battle.png',
    'screenshots/03-reward.png', 'screenshots/04-victory.png'];
  for (const f of required) check('exists ' + f, existsSync(join(root, f)));

  const gameFiles: string[] = ['game/index.html', 'game/style.css', 'game/game.js'];
  const networkRef = /(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}|fetch\(|XMLHttpRequest|WebSocket/i;
  for (const f of gameFiles) {
    const src: string = readFileSync(join(root, f), 'utf8');
    check('offline (no network refs) ' + f, !networkRef.test(src));
  }

  // Load the game's pure logic (no DOM in this context) and simulate full runs.
  const ctx: Record<string, unknown> = { console };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(join(root, 'game/game.js'), 'utf8'), ctx);
  const EMBER = ctx.EMBER as {
    CARDS: Record<string, { cost: number; type: string; rarity: string }>;
    ENEMIES: Record<string, unknown>;
    RELICS: Record<string, unknown>;
    STARTER_DECK: string[];
    cardText: (id: string, up: boolean) => string;
    simulateRun: (seed: number, policy: string) => { result: string; floor: number; wins: number };
  };
  check('card pool >= 24', Object.keys(EMBER.CARDS).length >= 24, String(Object.keys(EMBER.CARDS).length) + ' cards');
  check('enemy roster >= 9 (incl. elite + boss)', Object.keys(EMBER.ENEMIES).length >= 9);
  check('relics >= 8', Object.keys(EMBER.RELICS).length >= 8);
  check('starter deck is 10 valid cards',
    EMBER.STARTER_DECK.length === 10 && EMBER.STARTER_DECK.every(id => id in EMBER.CARDS));
  check('every card renders rules text',
    Object.keys(EMBER.CARDS).every(id => EMBER.cardText(id, false).length > 5 && EMBER.cardText(id, true).length > 5));
  const rarities = new Set(Object.values(EMBER.CARDS).map(c => c.rarity));
  check('three rarities present', rarities.has('common') && rarities.has('uncommon') && rarities.has('rare'));

  for (const policy of ['greedy', 'random']) {
    let victories = 0, deaths = 0, floors = 0;
    const N = 300;
    for (let s = 1; s <= N; s++) {
      const r = EMBER.simulateRun(s * 7919, policy);
      if (r.result === 'victory') victories++; else deaths++;
      floors += r.floor;
    }
    console.log('  sim[' + policy + '] victories ' + victories + '/' + N +
      ', avg floor reached ' + (floors / N).toFixed(2));
    check('simulation terminates with wins and losses (' + policy + ')', victories > 0 && deaths > 0);
    if (policy === 'greedy') check('greedy policy wins a healthy share (10-90%)',
      victories / N > 0.10 && victories / N < 0.90, Math.round(victories / N * 100) + '%');
  }

  console.log(failures === 0 ? '\nAll checks passed.' : '\n' + failures + ' check(s) FAILED.');
  process.exit(failures === 0 ? 0 : 1);
}

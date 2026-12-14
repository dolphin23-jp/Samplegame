#!/usr/bin/env node
/**
 * 本物のキー入力で ゲームを とおしで あそぶ（開発用の通しプレイ）。
 * 道さがし（BFS）は ページの中で FieldScene.blocked を使うので、マップの当たり判定と ずれない。
 * 会話は A で送り、選択肢は きまり（pickChoice）で選び、野生は にげる、
 * トレーナー戦・シンボル戦は いちばん効く技（威力×相性×タイプ一致）で たたかう。
 *
 * 道すじは tools/dev/pt/<章>.mjs に書く（章ごとのファイル）:
 *   export const start = { map, x, y, facing?, flags?: [], badges?: [], party?: [[species, level], ...], items?: {id: n}, money? };
 *   export default async function (pt) { await pt.stage('なまえ', async () => { await pt.go('route1'); ... }); }
 * 先頭に指定した章は start の状態から（start が無ければ タイトルから）、続く章は 前の章の続きから あそぶ。
 *
 * ミハテ: mh0（プロローグ）・mh1（ハテナシ）・mh3（ベニガラだに。すすきみち 南から → しれん → しおかぜみち）・
 *   mh4（第1幕の おわり と 中盤。ケイ 2 → ほうこくかい → ヒトスジの わたし → 霧の かわ → ヨツツジ）・
 *   mh5（第2幕 西 イサゴの うみ。かれのみち → ひる・よるの すなの うみ → フイゴ → かんそくじょ → はりの とけいだい → すなぞこみち）・
 *   mh6（第2幕 東 ネユキの もり。しらかばみち → うすい こおりの かわ（ひる・よる）→ シラカバむら → こおった おがわ → みずうみの カスレ
 *   → オーロラ → こおりあなの しれん → 届け → きたのねみち の みはり）・
 *   mh7（第2幕 南 ソコゾラ。だんだんざかの ほらあな → いりぐちどう（暗やみ・結晶の灯）→ 町（ひる・よる）→ ほしぞこの ほら
 *   （光の すじ・ボカシ・くずれ）→ 大結晶 → ちていこ → ほしよみの まど → 届け → 湖の そこの 壁画）・
 *   mh8（第2幕の おわり → ハブ3 ノロシ。ヨツツジの ケイ 3 → 院長の 北の ゆるし → きりの とうげ（まよい霧）→ ノロシ → よるの のろし台
 *   （ひかりの みち・ぬりて）→ みなと（はれ・霧の 日）→ さんばし・ひがしの はし・きたの みさき → きたのねみち）。
 *   mh9（第3幕 西 ミシラズの うみ。ブイの みち（あさ）→ ミツケ → ときの しま（あさ・ひる・ゆうがた・よる）→ ニジミの まぼろしの めいろ
 *   → よりあい → おとぎの にわ → 届け → みちあかりの みち（よる）・うみの そこの ちかみち）。
 *   mh11c（第3幕の おわり C5〜C10。よるの のろし台 ボカシ 2 → ツヅリ → ケイ 4 → ふうじ しょこ → 霧の ノロシ → きりの ね
 *   （まよい霧・ぬりて・ハコベと タッグ・霧の主）→ 霧が はれる → きたの みさき → トオミじま）。
 *   mh12（クリア後 A。くもの かべ → いんちょうしつで くうろの ゆるしぶみ → 雲の通い路（滑空）→ 空路の門の 門番（ためし・にげる・つかまえる）
 *   → そらの みなと → アマツシマ（何年も あと）の けんきゅうじょ・しれんの やかた・そらの おうじゃ → ユウナギ → そらの ふねで モトイへ）。
 *   mh14（クリア後 B。しるべ守の 本気 → ケイ（毎週）→ 手合わせ所 → ニジミの なぞなぞ → ウスズミの 依頼 → ホシヨミ（にげる → つかまえる））。
 *   mhquests（依頼の のこり。ヨツツジの よっつの ふしぎ → いきものの ちず → きゃらばん 3 戦 → よいち → あめの すいろ）。
 * 使い方: node tools/dev/playthrough.mjs ch0 [ch1 ...] [--out DIR] [--starter 0|1|2] [--from STAGE] [--headed] [--ipad]
 *   出力: DIR/NNN_*.png（マップに入ったとき・戦闘・大事な場面）と DIR/log.txt（せりふと できごと）
 *   --ipad: iPad Pro 11 の よこむき（タッチ）を まねた ブラウザで あそび、ページ全体を 撮る
 * 章の ファイルは pt.handle('なにかScene', async (top) => {...}) で、settle が 知らない 画面の 進めかたを 足せる。
 * タイトル（セーブ v3）: はじめは pt.titleNewGame()（はじめから → からっぽの スロット → ソラツギの たび。
 * pt.titleNewGame({ campaign: 'mihate' }) で ミハテの たび。かいはつ用の サーバーなので じゅんびちゅう でも えらべる）、
 * とちゅうで タイトルに もどったら（施設の「やすむ」など）settle が いまの スロットの つづきから えらぶ。
 * ミハテの 区域だけを ためす ときは pt.devMihate()（src/dev/mihateStart.ts。プロローグ あとの セーブで あぜみちから）。
 * pt.time(h)・pt.weather(w) で 時計と 天気を かえる。道さがしは 霧で まよう マスを ふまず、かぜみちも なるべく よける。
 */
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const argv = process.argv.slice(2);
const VALUED = new Set(['--out', '--starter', '--from']);
const opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const chapters = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && VALUED.has(argv[i - 1])));
if (!chapters.length) chapters.push('ch0');
const out = opt('--out', `tmp/playthrough/${chapters.join('_')}`);
const starterIdx = Number(opt('--starter', '1'));
const fromStage = opt('--from', null);
const ipad = argv.includes('--ipad');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const logFile = path.join(out, 'log.txt');
const log = (s) => { fs.appendFileSync(logFile, s + '\n'); console.log(s); };

// HMR と ファイル監視は切る（ほかの作業で ファイルが変わっても ページが 読みなおされないように）
const server = await createServer({ logLevel: 'error', server: { port: 5500, strictPort: false, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const base = new URL(url).pathname; // /Samplegame/
const browser = await chromium.launch({ headless: !argv.includes('--headed') });
const page = await (await browser.newContext(ipad ? { ...devices['iPad Pro 11 landscape'] } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
const sleep = (ms) => page.waitForTimeout(ms);
let shotNo = 0;
const shot = async (name) => {
  const file = path.join(out, `${String(++shotNo).padStart(3, '0')}_${name}.png`);
  if (ipad) await page.screenshot({ path: file, scale: 'css' });
  else await page.locator('canvas#screen').screenshot({ path: file });
  log(`  [shot] ${file}`);
};
const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const press = async (key, ms = 120) => { await page.keyboard.press(key); await sleep(ms); };

/** ページの中の道具（BFS・いまの場面のようす・状態の書きかえ） */
function installHelpers(base) {
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const g = window.__game;
  const stack = () => g.scenes.stack;
  const field = () => stack().find((s) => s.constructor.name === 'FieldScene');
  const mod = (p) => import(/* @vite-ignore */ `${base}src/${p}`);
  window.__pt = {
    top() {
      const t = g.scenes.top;
      if (!t) return { name: 'none' };
      const r = { name: t.constructor.name, mode: t.mode ?? t.phase ?? null };
      const box = t.box ?? t.msg;
      if (box && box.pages) r.text = box.pages.map((p) => p.join('')).join(' / ');
      if (t.options) { r.options = t.options; r.cursor = t.cursor; r.question = t.text; r.ready = !!t.ready; }
      if (t.opts && t.opts.mode) r.partyMode = t.opts.mode;
      if (t.constructor.name === 'BattleScene') {
        r.kind = t.setup?.kind;
        r.trainer = t.setup?.trainer ? `${t.setup.trainer.cls} ${t.setup.trainer.name}`.replace('{rival}', g.save.rival).replace('{player}', g.save.name) : null;
        r.symbol = !!(t.setup?.symbol || t.setup?.legend);
      }
      return r;
    },
    pos() {
      const f = field();
      if (!f || !f.map) return null;
      const p = f.player;
      return { map: f.map.def.id, x: p.x, y: p.y, facing: p.facing, moving: p.progress > 0 || p.path.length > 0 || !!f.iceRide, busy: !!(f.busy || f.runner.running), surfing: f.surfing };
    },
    flags() { return g.save.flags; },
    /** タイトル・スロット・地方の 画面の ようす（スロットの 中身は save/save.ts の slotUsed で みる） */
    async titleState() {
      const t = g.scenes.top;
      const name = t?.constructor.name ?? 'none';
      const r = { name, cursor: t?.cursor, slot: g.slot };
      if (name === 'TitleScene') { r.phase = t.phase; r.loaded = !!t.slots; r.items = t.slots ? t.items : []; }
      if (name === 'SlotScene') {
        const { slotUsed } = await mod('save/save.ts');
        r.mode = t.mode;
        r.slots = (t.host.slots ?? []).map((x) => ({ slot: x.slot, used: slotUsed(x.save), error: !!x.error }));
      }
      if (name === 'CampaignScene') r.campaigns = [...t.campaigns];
      if (name === 'ChoiceScene') { r.options = t.options; r.ready = !!t.ready; r.question = t.text; }
      r.underTitle = g.scenes.stack.some((x) => x.constructor.name === 'TitleScene');
      return r;
    },
    summary() {
      const s = g.save;
      return { party: s.party.map((m) => `${m.species} Lv${m.level} ${m.hp}hp`), badges: s.badges, money: s.money, caught: s.caught.length };
    },
    actor(id) { const f = field(); const a = f && f.actor(id); return a ? { x: a.x, y: a.y, visible: a.visible } : null; },
    /** いちばん効く技の番号（戦闘中） */
    async bestMove() {
      const t = g.scenes.top;
      const b = t.b;
      const { MOVES } = await mod('data/moves.ts');
      const { effectiveness } = await mod('data/types.ts');
      // ダブルは いま えらんでいる 1 体と、場の 相手の うち いちばん 効く 相手
      const me = b.isDouble ? t.chooserMon() : b.player;
      const foes = b.isDouble ? b.fielded(1) : [b.enemy];
      let best = 0;
      let bestScore = -1;
      me.mon.moves.forEach((slot, i) => {
        if (!b.canUseMove(me, i)) return;
        const m = MOVES[slot.id];
        if (!m) return;
        const eff = Math.max(...foes.map((f) => effectiveness(m.type, f.types)));
        let score = m.cat === 'status' ? 1 : (m.power || 40) * (m.hits ? (m.hits[0] + m.hits[1]) / 2 : 1) * eff * (me.types.includes(m.type) ? 1.5 : 1) * ((m.acc || 100) / 100) ** 2; // あたりにくい技は さけぎみに
        if (m.cat !== 'status') score *= m.cat === 'phys' ? me.stats.atk : me.stats.spa;
        if (score > bestScore) { bestScore = score; best = i; }
      });
      t.moveCursor = best;
      return best;
    },
    /**
     * シングルの トレーナー戦・シンボル戦で、戦いの AI（battle/engine/ai.ts の chooseAction。レベル 3）に つぎの 行動を きく。
     * { kind: 'move', slot } か { kind: 'switch', to }（ダブル・野生・えらべない ときは null）。
     * AI は 戦いの 乱数を つかわない ように、きく あいだだけ Math.random に かえる。
     * 入れかえは 2 ターンに 1 かいまで・1 戦で 4 かいまで（いったり きたりを さける）。
     */
    async aiPlan() {
      const t = g.scenes.top;
      const b = t?.b;
      if (!b || b.isDouble || b.isWild) return null;
      const me = b.sides[0].active;
      if (!me || b.isForced?.(0)) return null;
      const { chooseAction } = await mod('battle/engine/ai.ts');
      const own = Object.prototype.hasOwnProperty.call(b, 'random');
      const prev = b.random;
      b.random = () => Math.random();
      let act;
      try { act = chooseAction(b, 0, { level: 3 }); } catch { act = null; } finally { if (own) b.random = prev; else delete b.random; }
      if (!act) return null;
      const st = (this._sw ??= new WeakMap()).get(b) ?? { n: 0, turn: -9 };
      if (act.kind === 'switch') {
        if (st.n >= 4 || b.field.turn - st.turn < 2 || !b.canSwitchTo?.(act.to)) return null;
        st.n++; st.turn = b.field.turn; this._sw.set(b, st);
        return { kind: 'switch', to: act.to };
      }
      if (act.kind === 'move' && act.slot >= 0 && b.canUseMove(me, act.slot)) return { kind: 'move', slot: act.slot };
      return null;
    },
    /** 入れかえの 画面で えらぶ 子（たのんだ 入れかえ か、たおれた あとの いちばん 相性の よい 子。わからなければ -1） */
    async aiReplacement(want) {
      const bs = g.scenes.stack.find((s) => s.constructor.name === 'BattleScene');
      const b = bs?.b;
      if (!b) return -1;
      if (want !== null && want !== undefined && want >= 0) return want;
      if (b.isDouble) return -1;
      const { chooseReplacement } = await mod('battle/engine/ai.ts');
      try { return chooseReplacement(b, 0, b.phase === 'pivot', 3); } catch { return -1; }
    },
    /** 入れかえの 画面の カーソルを i に */
    partyCursor(i) {
      const t = g.scenes.top;
      if (t?.constructor.name !== 'PartyScene' || i < 0 || i >= g.save.party.length) return false;
      t.cursor = i;
      return true;
    },
    /** ダブルの ねらい: いちばん 効く 相手に カーソルを あわせる（えらべる 技のとき） */
    async bestTarget() {
      const t = g.scenes.top;
      const b = t.b;
      const a = t.aim;
      if (!a || !a.pick) return null;
      const { MOVES } = await mod('data/moves.ts');
      const { effectiveness } = await mod('data/types.ts');
      const m = MOVES[t.chooserMon().mon.moves[a.slot]?.id];
      let best = -1;
      let bestScore = -1;
      a.targets.forEach((p, i) => {
        const c = b.at(p);
        if (!c || p.side !== 1 || !m) return;
        const score = effectiveness(m.type, c.types) * 1000 - c.mon.hp / 1000;
        if (score > bestScore) { bestScore = score; best = i; }
      });
      if (best >= 0) a.cursor = best;
      return best;
    },
    /** (tx,ty) まで（adjOf なら その人の となりまで）の道 */
    route(goals, adjOf) {
      const f = field();
      const m = f.map;
      const p = f.player;
      const key = (x, y) => y * m.w + x;
      const goal = new Map();
      // 出入口のマスは ふさがっていても ゴールにしてよい（ドアなど）
      const through = new Set();
      for (const [x, y, last, door] of goals) {
        if (!door && f.blocked(x, y, p) && !(x === p.x && y === p.y)) continue;
        goal.set(key(x, y), last ?? null);
        if (door) through.add(key(x, y));
      }
      if (adjOf) {
        // となりのマス（カウンターごしなら 2 マス先）から その人のほうを向く
        for (const [d, [dx, dy]] of Object.entries(DIRS)) {
          for (const dist of [1, 2]) {
            const x = adjOf[0] - dx * dist;
            const y = adjOf[1] - dy * dist;
            if (x < 0 || y < 0 || x >= m.w || y >= m.h || (f.blocked(x, y, p) && !(x === p.x && y === p.y))) continue;
            if (dist === 2 && m.tiles[(adjOf[1] - dy) * m.w + adjOf[0] - dx] !== 27) continue;
            goal.set(key(x, y), d);
          }
        }
      }
      // なみのり中は 水の上を進み、陸に上がったら そのあとは 陸だけ（陸に上がると なみのりが 終わる）
      const SURF_T = new Set([5, 21]);
      const surfing = !!f.surfing;
      // ほかの出入口は 踏まない（思わぬ ワープを さける）
      const warp = new Set();
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (f.warpAt(x, y) && !goal.has(key(x, y))) warp.add(key(x, y));
      // 踏むと動くイベントのマスも なるべく よける（見つからなければ 踏んでよい）
      const trig = new Set();
      const flags = window.__game.save.flags;
      for (const o of m.def.objects ?? []) {
        if (o.kind !== 'trigger') continue;
        if ((o.hideIf && flags[o.hideIf]) || (o.showIf && !flags[o.showIf])) continue;
        for (let y = o.y; y < o.y + (o.h ?? 1); y++) for (let x = o.x; x < o.x + (o.w ?? 1); x++) if (!goal.has(key(x, y)) && !(x === p.x && y === p.y)) trig.add(key(x, y));
      }
      // 霧（MapDef.fogs）の 中で 道から はずれる マスは ふまない（入口へ もどされる。霧の 道は 章の ファイルで 1 マスずつ 歩く）
      const lost = new Set();
      // when（時間帯・天気。ノロシの したの だんは 霧の 日だけ）も みる
      const env = window.__game.debug?.info?.() ?? null;
      const envOk = (c) => !c || !env || ((!c.time?.length || c.time.includes(env.time)) && (!c.weather?.length || c.weather.includes(env.weather)));
      const fogOn = (fg) => !((fg.hideIf && flags[fg.hideIf]) || (fg.showIf && !flags[fg.showIf])) && envOk(fg.when);
      const inR = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
      for (const fg of m.def.fogs ?? []) {
        if (!fogOn(fg)) continue;
        const path = [[fg.start.x, fg.start.y]];
        for (const c of fg.route) { const [px, py] = path[path.length - 1]; const st = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[c]; if (st) path.push([px + st[0], py + st[1]]); }
        for (let y = fg.y; y < fg.y + fg.h; y++) for (let x = fg.x; x < fg.x + fg.w; x++) {
          if (fg.clear && inR(fg.clear, x, y)) continue;
          const d = Math.min(...path.map(([px, py]) => Math.abs(px - x) + Math.abs(py - y)));
          if (d > (fg.slack ?? 1) && !goal.has(key(x, y))) lost.add(key(x, y));
        }
      }
      // かぜみち（いま 吹いている 所）は なるべく ふまない（のると 運ばれる。ほかに 道が なければ ふむ）
      const wind = new Set();
      if (typeof f.windDir === 'function') {
        for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (f.windDir(x, y) && !goal.has(key(x, y)) && !(x === p.x && y === p.y)) wind.add(key(x, y));
      }
      const LEDGE = 25;
      const CLIMB = 40;
      // いまの タイル（うすい こおりなど 潮の 層の 上書きを 見る）
      const tileOf = (x, y) => m.over?.get(key(x, y)) ?? m.tiles[key(x, y)];
      // こおりの 床（src/game/ice.ts）: こおりの 上は とまる マスまで すべる。出入口・踏むと 動く マス・段差で とまる
      const ICE = 32;
      const STOPS = new Set();
      for (const o of m.def.objects ?? []) {
        if (o.kind !== 'trigger' || (o.hideIf && flags[o.hideIf]) || (o.showIf && !flags[o.showIf])) continue;
        for (let y = o.y; y < o.y + (o.h ?? 1); y++) for (let x = o.x; x < o.x + (o.w ?? 1); x++) STOPS.add(key(x, y));
      }
      const slide = (x, y, dx, dy) => {
        for (let i = 0; i < 400; i++) {
          if (tileOf(x, y) !== ICE || STOPS.has(key(x, y)) || f.warpAt(x, y)) break;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || f.blocked(nx, ny, p) || tileOf(nx, ny) === LEDGE) break;
          x = nx; y = ny;
        }
        return [x, y];
      };
      const bfs = (avoid, avoidWind = true) => {
      const prev = new Map([[key(p.x, p.y), null]]);
      const q = [[p.x, p.y]];
      while (q.length) {
        const [x, y] = q.shift();
        const k = key(x, y);
        if (goal.has(k)) {
          const dirs = [];
          let c = k;
          while (prev.get(c)) { const [pk, d] = prev.get(c); dirs.unshift(d); c = pk; }
          return { dirs, last: goal.get(k), end: [x, y] };
        }
        for (const [d, [dx, dy]] of Object.entries(DIRS)) {
          let nx = x + dx;
          let ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
          const t = tileOf(nx, ny);
          if (t === LEDGE) {
            if (d !== 'down') continue;
            ny += 1;
            if (ny >= m.h || f.blocked(nx, ny, p)) continue;
          } else if (t === CLIMB) {
            // のぼり場: 上へ のぼる・下へ とびおりる（どちらも 2 マス。src/overworld/pathfind.ts と おなじ）
            if (d !== 'down' && d !== 'up') continue;
            ny += dy;
            if (ny < 0 || ny >= m.h || f.blocked(nx, ny, p)) continue;
          } else if (f.blocked(nx, ny, p) && !through.has(key(nx, ny))) continue;
          else if (t === ICE && !surfing) [nx, ny] = slide(nx, ny, dx, dy);
          const nk = key(nx, ny);
          if (prev.has(nk) || warp.has(nk) || lost.has(nk) || (avoid && trig.has(nk)) || (avoidWind && wind.has(nk))) continue;
          // 水から 陸へは 上がれる（なみのりが おわる）が、陸から 水へは もどれない
          if (surfing && SURF_T.has(t) && !SURF_T.has(tileOf(x, y))) continue;
          prev.set(nk, [k, d]);
          q.push([nx, ny]);
        }
      }
      return null;
      };
      return (trig.size ? bfs(true) : null) ?? bfs(false) ?? (wind.size ? (trig.size ? bfs(true, false) : null) ?? bfs(false, false) : null);
    },
    /** となりのマップ target へ行く入口（出入口のマス、または端のマス） */
    exitsTo(target) {
      const f = field();
      const m = f.map;
      const goals = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const w = f.warpAt(x, y);
        if (w && w.to === target) goals.push([x, y, m.tiles[y * m.w + x] === 19 ? 'down' : null, true]);
      }
      const e = m.def.edges ?? {};
      if (e.n?.to === target) for (let x = 0; x < m.w; x++) goals.push([x, 0, 'up']);
      if (e.s?.to === target) for (let x = 0; x < m.w; x++) goals.push([x, m.h - 1, 'down']);
      if (e.w?.to === target) for (let y = 0; y < m.h; y++) goals.push([0, y, 'left']);
      if (e.e?.to === target) for (let y = 0; y < m.h; y++) goals.push([m.w - 1, y, 'right']);
      return goals;
    },
    /**
     * 手持ちを すべて lv 以上にして 全回復。きたえた チームに する（ボスは 型つきなので）:
     * レベルで しんかする すがたまで すすめ、こうげきか とくこうの たかい ほう と すばやさに 努力値 252
     */
    async boost(lv) {
      const { createMonster, fullHeal } = await mod('game/monster.ts');
      const { SPECIES } = await mod('data/species.ts');
      const evolve = (id) => {
        let cur = SPECIES[id];
        for (let k = 0; k < 4; k++) {
          const e = (cur.evo ?? []).find((x) => 'level' in x && lv >= x.level);
          if (!e) break;
          cur = SPECIES[e.to];
        }
        return cur.id;
      };
      const evsFor = (id) => (SPECIES[id].base[1] >= SPECIES[id].base[3] ? { hp: 4, atk: 252, spe: 252 } : { hp: 4, spa: 252, spe: 252 });
      g.save.party = g.save.party.map((m) => {
        if (m.level >= lv) return m;
        const sp = evolve(m.species);
        const n = createMonster(sp, lv, { nature: m.nature, evs: evsFor(sp) });
        for (const k of ['uid', 'nickname', 'friendship', 'ot', 'item', 'ball']) if (k in m) n[k] = m[k];
        return n;
      });
      for (const m of g.save.party) fullHeal(m);
    },
    async heal() { const { fullHeal } = await mod('game/monster.ts'); for (const m of g.save.party) fullHeal(m); },
    /** 状態を作って フィールドを その場所から はじめなおす */
    async setState(st) {
      const { createMonster } = await mod('game/monster.ts');
      const s = g.save;
      s.started = true;
      for (const f of st.flags ?? []) s.flags[f] = true;
      for (const b of st.badges ?? []) if (!s.badges.includes(b)) s.badges.push(b);
      if (st.party) {
        s.party = st.party.map(([sp, lv]) => createMonster(sp, lv));
        for (const m of s.party) { if (!s.caught.includes(m.species)) s.caught.push(m.species); if (!s.seen.includes(m.species)) s.seen.push(m.species); }
      }
      if (st.money !== undefined) s.money = st.money;
      for (const [k, v] of Object.entries(st.vars ?? {})) s.vars[k] = v;
      for (const [id, n] of Object.entries(st.items ?? {})) s.bag[id] = (s.bag[id] ?? 0) + n;
      s.player = { ...s.player, map: st.map, x: st.x, y: st.y, facing: st.facing ?? 'down' };
      const F = field()?.constructor;
      if (!F) throw new Error('FieldScene が ない');
      g.scenes.reset(new F(g));
    },
  };
}

const top = () => page.evaluate(() => window.__pt.top());
const pos = () => page.evaluate(() => window.__pt.pos());
const flags = () => page.evaluate(() => window.__pt.flags());

// ------------------------------------------------------------ 場面を進める
let lastText = '';
let battles = 0;
const choiceRules = [];
/** 問いが 出きった ところで 1 まい 撮る 選択肢（pt.shotChoice） */
const choiceShots = [];
/** 戦闘画面で ふだんの すすめかたの まえに よぶ（pt.beforeBattle。撮る だけ など） */
const battleHooks = [];
/** 画面ごとの 進めかた（章のファイルから pt.handle で足す） */
const sceneHandlers = new Map();
/** 選択肢のきまり（章のファイルから pt.choose(/問い/, '答え') で足せる。答えは (問い, 選択肢) => 答え でもよい。あとから足したものが優先） */
function pickChoice(q, options) {
  const text = `${q ?? ''}`;
  for (const [re, rule] of choiceRules) {
    if (!re.test(text)) continue;
    const ans = typeof rule === 'function' ? rule(text, options) : rule;
    if (options.includes(ans)) return options.indexOf(ans);
  }
  if (/ニックネーム|なまえを つけ/.test(text)) return options.indexOf('いいえ');
  // むずかしさは はじめの せってい（むずかしい）で ためす
  if (/むずかしさ/.test(text) && options.includes('むずかしい')) return options.indexOf('むずかしい');
  if (/いれかえ|こうたい|とりかえ|かえますか/.test(text) || options.includes('そのまま')) {
    const k = options.findIndex((o) => o === 'いいえ' || o === 'そのまま');
    if (k >= 0) return k;
  }
  // いこいのいえで やすむ（あさまで／よるまで／このまま）は このまま（時計は かえない）
  if (options.includes('このまま')) return options.indexOf('このまま');
  if (/セーブ|レポート/.test(text)) return options.indexOf('いいえ');
  if (/わすれ|あきらめ/.test(text)) return options.indexOf('はい');
  if (options.includes('はい')) return options.indexOf('はい');
  return 0;
}

/** たのんだ 技・入れかえ（aiPlan の けっか。つぎの 画面で つかう） */
let planMove = null;
let planSwitch = null;
/**
 * 戦う 1 歩（コマンド → 技 → ねらい）。シングルは 戦いの AI（レベル 3）に きいて 技か 入れかえを えらび、
 * ダブルと きけない ときは いちばん 効く 技（bestMove・bestTarget）。章の ファイルの 戦いの 手順からも pt.fight で よぶ。
 */
async function fightStep(t) {
  if (t.mode === 'command') {
    const plan = await page.evaluate(() => window.__pt.aiPlan());
    planMove = plan?.kind === 'move' ? plan.slot : null;
    planSwitch = plan?.kind === 'switch' ? plan.to : null;
    if (planSwitch !== null) {
      // 2 ばんめの コマンド（いれかえ）は ひだり した
      await page.evaluate(() => { window.__game.scenes.top.cursor = 2; });
      await press('z', 150);
      return;
    }
    await press('ArrowUp', 30); await press('ArrowLeft', 30);
    await press('z', 120);
  } else if (t.mode === 'moves') {
    const ok = planMove !== null && await page.evaluate((i) => {
      const s = window.__game.scenes.top;
      const me = s.b.isDouble ? s.chooserMon() : s.b.player;
      if (!s.b.canUseMove(me, i)) return false;
      s.moveCursor = i;
      return true;
    }, planMove);
    planMove = null;
    if (!ok) await page.evaluate(() => window.__pt.bestMove());
    await press('z', 120);
  } else if (t.mode === 'target') {
    await page.evaluate(() => window.__pt.bestTarget());
    await press('z', 120);
  } else await press('z', 70);
}

/** 戦いの 入れかえの 画面: たのんだ 子 か、たおれた あとは 相性の よい 子（わからなければ いまの カーソル） */
async function partyPick() {
  const want = planSwitch;
  planSwitch = null;
  const i = await page.evaluate((w) => window.__pt.aiReplacement(w), want);
  if (i >= 0) await page.evaluate((k) => window.__pt.partyCursor(k), i);
  await press('z', 200); await press('z', 250);
}

/** フィールドで ひまになるまで、会話・選択肢・戦闘を こなす */
async function settle(limit = 3000) {
  let lastBattle = null;
  for (let i = 0; i < limit; i++) {
    const t = await top();
    if (t.text && t.text !== lastText) { lastText = t.text; log(`  「${t.text.replace(/\n/g, ' ')}」`); }
    const handler = sceneHandlers.get(t.name);
    if (handler) { await handler(t); continue; }
    switch (t.name) {
      case 'FieldScene': {
        const p = await pos();
        if (p && !p.busy && !p.moving) return true;
        await sleep(50);
        break;
      }
      case 'MessageScene': await press('z', 50); break;
      case 'ChoiceScene': {
        if (!t.options) { await press('z'); break; }
        const want = Math.max(0, pickChoice(t.question ?? t.text, t.options));
        // 問いの文を出しきってから（ready）カーソルを動かす。ready のあとの z は「決定」になるので押さない。
        // 文は ひとりでに 出きるので まず まつ（z を おした しゅんかんに 出きると 1 ばんめを えらんで しまう）。
        // まっても ready に ならない（つぎの ページを まっている）ときだけ z
        for (let k = 0; k < 40; k++) {
          for (let w = 0; w < 30 && !(await top()).ready && (await top()).name === 'ChoiceScene'; w++) await sleep(50);
          const now = await top();
          if (now.ready || now.name !== 'ChoiceScene') break;
          await press('z', 80);
        }
        const cs = choiceShots.find((x) => !x.done && x.re.test(`${t.question ?? t.text ?? ''}`));
        if (cs && (await top()).name === 'ChoiceScene') { cs.done = true; await sleep(250); await shot(cs.name); }
        for (let k = 0; k < 10; k++) {
          const c = (await top()).cursor;
          if (c === undefined || c === want) break;
          await press(c < want ? 'ArrowDown' : 'ArrowUp', 50);
        }
        log(`  ? ${t.options.join('/')} → ${t.options[want]}`);
        await press('z', 150);
        break;
      }
      case 'BattleScene': {
        for (const h of battleHooks) await h(t);
        if (lastBattle !== `${t.kind}:${t.trainer}`) {
          lastBattle = `${t.kind}:${t.trainer}`;
          battles++;
          log(`  ⚔ ${t.trainer ?? (t.symbol ? 'シンボル' : '野生')}`);
          await sleep(1200);
          await shot(`battle_${t.kind}${t.symbol ? '_symbol' : ''}`);
        }
        if (t.mode === 'command' && t.kind === 'wild' && !t.symbol) {
          await press('ArrowUp', 30); await press('ArrowLeft', 30); await press('ArrowDown', 30); await press('ArrowRight', 30);
          await press('z', 120);
        } else await fightStep(t);
        break;
      }
      case 'PartyScene':
        if (t.partyMode === 'battle') await partyPick(); else await press('x', 150);
        break;
      case 'LearnMoveScene': case 'RelearnScene': await press('x', 200); break;
      case 'NameInputScene': await press('Enter', 150); await press('z', 300); break;
      case 'StarterScene': {
        for (let k = 0; k < 3; k++) {
          const c = await page.evaluate(() => window.__game.scenes.top.cursor);
          if (c === starterIdx) break;
          await press(c < starterIdx ? 'ArrowRight' : 'ArrowLeft', 80);
        }
        await sleep(300);
        await shot('starter');
        await press('z', 300);
        break;
      }
      case 'StartMenu': case 'BagScene': case 'SummaryScene': case 'DexScene': await press('x', 150); break;
      // とちゅうで タイトルに もどった（施設の「やすむ」など）: いまの スロットの つづきから
      case 'TitleScene': case 'SlotScene': case 'CampaignScene': await throughTitle({ fresh: false }); break;
      case 'CreditsScene': await press('z', 400); break;
      default: await press('z', 100);
    }
  }
  throw new Error(`settle: 終わらない（${JSON.stringify(await top())}）`);
}

/**
 * タイトルを とおって フィールドへ。fresh: はじめから（からっぽの スロット → ソラツギの たび）／
 * そうでなければ つづきから（いまの スロット）。shots なら メニュー・スロット・地方の 画面を 1 まいずつ 撮る。
 */
async function throughTitle({ fresh = false, shots = false, campaign = 'soratsugi' } = {}) {
  const want = fresh ? 'new' : 'continue';
  const shotOnce = new Set();
  const snap = async (name) => { if (shots && !shotOnce.has(name)) { shotOnce.add(name); await sleep(300); await shot(name); } };
  const toward = async (cur, k) => press(cur < k ? 'ArrowDown' : 'ArrowUp', 80);
  for (let i = 0; i < 400; i++) {
    const t = await page.evaluate(() => window.__pt.titleState());
    if (!t.underTitle && !['TitleScene', 'SlotScene', 'CampaignScene'].includes(t.name)) return t.name;
    switch (t.name) {
      case 'TitleScene': {
        if (!t.loaded || t.phase === 'leaving') { await sleep(50); break; }
        if (t.phase === 'tap') { await press('z', 400); break; }
        const k = t.items.indexOf(want);
        if (k < 0) throw new Error(`タイトルに ${want} が ない（${t.items.join(',')}）`);
        if (t.cursor !== k) { await toward(t.cursor, k); break; }
        await snap('title_menu');
        log(`  [title] ${want}`);
        await press('z', 300);
        break;
      }
      case 'SlotScene': {
        // はじめから: からっぽの スロット（なければ 1）／つづきから: いまの スロット（なければ レポートの ある さいしょ）
        let k = fresh ? t.slots.findIndex((x) => !x.used && !x.error) : t.slots.findIndex((x) => x.slot === t.slot && x.used);
        if (k < 0) k = fresh ? 0 : t.slots.findIndex((x) => x.used);
        if (k < 0) throw new Error(`スロットが えらべない（${JSON.stringify(t.slots)}）`);
        if (t.cursor !== k) { await toward(t.cursor, k); break; }
        await snap(`title_slots_${t.mode}`);
        log(`  [slot] ${t.slots[k].slot}（${t.mode}）`);
        await press('z', 300);
        break;
      }
      case 'ChoiceScene': {
        // うわがきの たしかめ（2 回）は「はい」
        if (!t.ready) { await sleep(50); break; }
        const k = t.options.indexOf('はい');
        if (t.cursor !== k) { await toward(t.cursor, k); break; }
        log(`  ? ${t.question?.replace(/\n/g, ' ')} → はい`);
        await press('z', 300);
        break;
      }
      case 'CampaignScene': {
        const k = t.campaigns.indexOf(campaign);
        if (k < 0) throw new Error(`地方 ${campaign} が えらべない（${t.campaigns.join(',')}）`);
        if (t.cursor !== k) { await toward(t.cursor, k); break; }
        await snap('title_campaign');
        log(`  [campaign] ${campaign}`);
        await press('z', 300);
        break;
      }
      default: await sleep(50);
    }
  }
  throw new Error(`タイトルから すすめない（${JSON.stringify(await top())}）`);
}

/** 1 マス歩く（向きが違えば 向きを変えてから） */
async function step(dir) {
  const before = await pos();
  await page.keyboard.down(KEY[dir]);
  await page.waitForFunction((b) => {
    const p = window.__pt.pos();
    return !p || p.map !== b.map || p.x !== b.x || p.y !== b.y || window.__pt.top().name !== 'FieldScene';
  }, before, { timeout: 1200 }).catch(() => {});
  await page.keyboard.up(KEY[dir]);
  await page.waitForFunction(() => { const p = window.__pt.pos(); return !p || !p.moving; }, null, { timeout: 4000 }).catch(() => {});
}

async function follow(goalsFn, label, maxTries = 15) {
  for (let tries = 0; tries < maxTries; tries++) {
    await settle();
    const start = await pos();
    const r = await page.evaluate(goalsFn);
    if (!r) throw new Error(`${label}: 道が ない（${JSON.stringify(start)}）`);
    let interrupted = false;
    for (const d of r.dirs) {
      await step(d);
      const t = await top();
      const p = await pos();
      if (t.name !== 'FieldScene' || !p || p.map !== start.map || p.busy) { interrupted = true; break; }
    }
    if (!interrupted) {
      const p = await pos();
      if (p.x === r.end[0] && p.y === r.end[1]) return r.last;
      log(`  (とどかなかった: ${p.x},${p.y} → ${r.end}。道を さがしなおす)`);
      continue;
    }
    await settle();
    const p = await pos();
    if (p.map !== start.map) return 'moved';
  }
  throw new Error(`${label}: たどりつけない`);
}

let skipping = !!fromStage;
const pt = {
  page, log, shot, sleep, press, settle, step, top, pos, flags,
  /** 選択肢のきまりを足す（問いが re に合えば answer を選ぶ） */
  choose(re, answer) { choiceRules.unshift([re, answer]); },
  /** settle が その画面（constructor の なまえ）に いるとき、fn(top) で 進める */
  handle(sceneName, fn) { sceneHandlers.set(sceneName, fn); },
  /** 問いが re に 合う 選択肢を、はじめて 出たときに 撮る */
  shotChoice(re, name) { choiceShots.push({ re, name, done: false }); },
  /** 戦う 1 歩（章の ファイルの 戦いの 手順から。fightStep） */
  fight: (t) => fightStep(t),
  /** 戦闘画面に いる たびに fn(top) を よぶ（すすめかたは ふだんの まま） */
  beforeBattle(fn) { battleHooks.push(fn); },
  /** となりのマップへ（出入口・端）。そのマップに入ったら撮る */
  async go(target, { shoot = true } = {}) {
    const p0 = await pos();
    if (p0.map === target) return;
    const last = await follow(new Function(`return window.__pt.route(window.__pt.exitsTo(${JSON.stringify(target)}))`), `go ${target}`);
    if ((await pos()).map !== target && last && last !== 'moved') await step(last);
    await settle();
    const p = await pos();
    if (p.map !== target) throw new Error(`go ${target}: いまは ${p.map} (${p.x},${p.y})`);
    log(`→ ${target} (${p.x},${p.y})`);
    if (shoot) { await sleep(400); await shot(target); }
  },
  async goPath(...maps) { for (const m of maps) await pt.go(m); },
  /** (x,y) まで歩く */
  async walk(x, y) {
    await follow(new Function(`return window.__pt.route([[${x},${y}]])`), `walk ${x},${y}`);
    await settle();
  },
  /** (x,y) のマス（物・人）の となりへ行き、そちらを向いて A */
  async inspect(x, y, label = `${x},${y}`) {
    const last = await follow(new Function(`return window.__pt.route([], [${x},${y}])`), `inspect ${label}`);
    if (last && last !== 'moved') await pt.face(last);
    log(`🔍 ${label}`);
    await press('z', 200);
    await settle();
  },
  /** 人の となりまで 歩いて そちらを 向く（話しかけない） */
  async approach(id) {
    const a = await page.evaluate((i) => window.__pt.actor(i), id);
    if (!a) throw new Error(`approach: ${id} が いない`);
    const last = await follow(new Function(`return window.__pt.route([], [${a.x},${a.y}])`), `approach ${id}`);
    if (last && last !== 'moved') await pt.face(last);
  },
  /** 人に話しかける */
  async talk(id) {
    const a = await page.evaluate((i) => window.__pt.actor(i), id);
    if (!a) throw new Error(`talk: ${id} が いない`);
    if (!a.visible) throw new Error(`talk: ${id} は かくれている`);
    const last = await follow(new Function(`return window.__pt.route([], [${a.x},${a.y}])`), `talk ${id}`);
    if (last && last !== 'moved') await pt.face(last);
    log(`💬 ${id}`);
    await press('z', 200);
    await settle();
  },
  async face(dir) {
    const p = await pos();
    if (p.facing === dir) return;
    await page.keyboard.down(KEY[dir]); await sleep(40); await page.keyboard.up(KEY[dir]); await sleep(80);
  },
  async expectFlag(f, want = true) {
    const fl = await flags();
    if (!!fl[f] !== want) throw new Error(`フラグ ${f} が ${want ? '立っていない' : '立っている'}`);
    log(`  ✓ ${f}${want ? '' : ' (off)'}`);
  },
  async expectMap(id) {
    const p = await pos();
    if (p.map !== id) throw new Error(`マップ ${id} の はずが ${p.map}`);
  },
  async summary() { const s = await page.evaluate(() => window.__pt.summary()); log(`  [party] ${s.party.join(', ')} / badges ${s.badges.join(',')} / ${s.money}円 / caught ${s.caught}`); return s; },
  /** 手持ちを lv 以上にして 全回復（バランスではなく 流れを見るため） */
  async boost(lv) { await page.evaluate((l) => window.__pt.boost(l), lv); log(`  [boost] Lv${lv}`); },
  async heal() { await page.evaluate(() => window.__pt.heal()); },
  /**
   * ボス戦（fight で はじまり flag が たつ）を まけたら 回復して tries かいまで やりなおす（乱数で まける ことが あるので。流れを みる ため）。
   * まけると 回復場所へ もどされるので、はじめの 場所（その マップ）へ もどして から もう いちど
   */
  async winWithRetry(label, flag, fight, tries = 3) {
    const at = await pos();
    for (let i = 1; ; i++) {
      await pt.heal();
      if (i > 1) await pt.setState({ map: at.map, x: at.x, y: at.y, facing: at.facing });
      await fight(i);
      if ((await pt.flags())[flag] || i >= tries) break;
      log(`  [retry] ${label}（${i} かいめ まけ）`);
    }
    await pt.expectFlag(flag);
  },
  /** ゲームの とけい（h 時）・天気（null で もとに もどす） */
  async time(h, m = 0) { await page.evaluate(([a, b]) => window.__game.debug.setTime(a, b), [h, m]); await sleep(300); log(`  [time] ${h}:${String(m).padStart(2, '0')}`); },
  async weather(w) { await page.evaluate((x) => window.__game.debug.setWeather(x), w); await sleep(300); log(`  [weather] ${w}`); },
  /** 開発用: ミハテの 旅を プロローグの あと（あぜみち）から（src/dev/mihateStart.ts） */
  async devMihate(o = {}) {
    await page.evaluate(() => { window.__game.save.settings.textSpeed = 2; window.__game.save.settings.battleSpeed = 2; });
    await page.evaluate((x) => window.__devMihate(x), o);
    await sleep(800);
    await settle();
    log(`  [mihate] ${JSON.stringify(await pos())}`);
  },
  async setState(st) { await page.evaluate((s) => window.__pt.setState(s), st); await sleep(800); await settle(); log(`  [state] ${st.map} (${st.x},${st.y})`); },
  /** タイトルから はじめから（からっぽの スロット → ソラツギの たび。opts.campaign で 地方を えらぶ）。フィールドに 出るまで まつ */
  async titleNewGame(opts = {}) {
    await throughTitle({ fresh: true, ...opts });
    for (let i = 0; i < 200 && (await top()).name !== 'FieldScene'; i++) await sleep(50);
  },
  /** タイトルから いまの スロットの つづきから */
  async titleContinue(opts = {}) {
    await throughTitle({ fresh: false, ...opts });
    for (let i = 0; i < 200 && (await top()).name !== 'FieldScene'; i++) await sleep(50);
  },
  /** 段階。--from で 途中から はじめるときは、それより前を とばす */
  async stage(name, fn) {
    if (skipping && name === fromStage) skipping = false;
    if (skipping) { log(`== ${name} (skip)`); return; }
    log(`== ${name}`);
    await fn();
  },
};

let failed = null;
try {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  await page.evaluate(installHelpers, base);
  let first = true;
  for (const ch of chapters) {
    const file = path.resolve('tools/dev/pt', `${ch}.mjs`);
    const modu = await import(pathToFileURL(file).href);
    log(`######## ${ch}`);
    if (first && modu.start) {
      // タイトルを とばして はじめる
      await page.evaluate(() => { window.__game.save.settings.textSpeed = 2; window.__game.save.settings.battleSpeed = 2; });
      await pt.titleNewGame();
      await settle();
      await pt.setState(modu.start);
    }
    first = false;
    await page.evaluate(() => { window.__game.save.settings.textSpeed = 2; window.__game.save.settings.battleSpeed = 2; });
    await modu.default(pt);
    await pt.summary();
  }
} catch (e) {
  failed = e;
  log(`!! ${e.message}`);
  try { log(`   top=${JSON.stringify(await top())} pos=${JSON.stringify(await pos())}`); await shot('failed'); } catch { /* */ }
} finally {
  log(`battles: ${battles}`);
  if (errors.length) { log('page errors:'); for (const e of errors.slice(0, 20)) log('  ' + e); }
  log(failed ? 'RESULT: FAIL' : 'RESULT: OK');
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);

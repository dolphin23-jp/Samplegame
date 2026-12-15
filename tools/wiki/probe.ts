/**
 * マップの 台本（Script）を にせの ScriptCtx で うごかして、なにが おきるかを 書きとる（攻略ページ用。ゲームでは つかわない）。
 * 店の しなもの・回復・もらえる 道具や モンスター・台本の 勝負・伝説との であい・証 などを 台本の 中から ひろう。
 *  - 台本が 読んだ フラグ・道具の 有無・依頼の ようす・証の 数・えらぶ 番号を おぼえて、ちがう 値で なんども うごかす
 *    （分岐を ひとつずつ ひらく。1 つの 台本で RUNS 回まで）
 *  - はい／いいえ は はい。命令が 多すぎたら（くりかえし）とちゅうで やめる
 *  - 画面を つかう もの（ext）は ためせないので そこで やめる
 * ためしきれない 分岐も あるので、ページには「台本から ひろった もの」と して だす。
 */
import { newSave } from '../../src/save/save';
import type { Script, ScriptCtx } from '../../src/world/types';

export type ProbeEvent =
  | { k: 'shop'; items: string[] }
  | { k: 'give'; item: string; n: number; b?: number }
  | { k: 'giveMon'; sp: string; lv: number; shiny?: boolean; hidden?: boolean }
  | { k: 'battle'; id: string; partner?: string }
  | { k: 'wild'; sp: string; lv: number; legend?: boolean; noCatch?: boolean }
  | { k: 'heal' }
  | { k: 'pc' }
  | { k: 'relearn' }
  | { k: 'badge'; id: string }
  | { k: 'questStart'; id: string }
  | { k: 'questClaim'; id: string }
  | { k: 'landmark'; id: string }
  | { k: 'money'; n: number }
  | { k: 'starter'; choices: string[] }
  | { k: 'warp'; map: string; x?: number; y?: number }
  | { k: 'difficulty' }
  | { k: 'ext' };

class Stop extends Error {}

type Val = boolean | number | string;
type Assign = Record<string, Val>;

interface Run {
  events: ProbeEvent[];
  texts: string[];
  speaker?: string;
  /** 読んだ 鍵と、ためせる 値 */
  reads: [string, Val[]][];
}

const LIMIT = 400;
const RUNS = 160;
const QUEST_STATES = ['available', 'active', 'done', 'claimed', 'locked'];
const BADGES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

async function runOnce(script: Script, a: Assign, pos: { map: string; x: number; y: number }): Promise<Run> {
  const events: ProbeEvent[] = [];
  const texts: string[] = [];
  const reads: [string, Val[]][] = [];
  const readSet = new Set<string>();
  let speaker: string | undefined;
  let calls = 0;
  let chooses = 0;
  const local = new Map<string, Val>();
  const tick = () => { if (++calls > LIMIT) throw new Stop('limit'); };
  const read = <T extends Val>(key: string, dflt: T, options: Val[]): T => {
    tick();
    if (local.has(key)) return local.get(key) as T;
    if (!readSet.has(key)) { readSet.add(key); reads.push([key, options]); }
    return (key in a ? a[key] : dflt) as T;
  };
  const ev = (e: ProbeEvent) => { tick(); events.push(e); };
  const badges = () => read<number>('badges', 0, BADGES);
  const s: ScriptCtx = {
    async say(text, name) { tick(); texts.push(text); if (name && !speaker) speaker = name; },
    async yesno(text) { tick(); texts.push(text); return true; },
    async choose(text, options) {
      texts.push(text);
      const k = chooses++;
      if (k > 12) throw new Stop('menu');
      return read<number>(`c#${k}`, 0, options.map((_, i) => i).slice(0, 5));
    },
    flag(f) { return read<boolean>(`f:${f}`, false, [true]); },
    set(f, v = true) { tick(); local.set(`f:${f}`, v); },
    getVar(k) { return Number(read<number>(`v:${k}`, 0, [1, 2, 3])); },
    setVar(k, v) { tick(); local.set(`v:${k}`, v); },
    async give(item, count = 1) { ev({ k: 'give', item, n: count, ...('badges' in a || readSet.has('badges') ? { b: Number(a.badges ?? 0) } : {}) }); },
    has(item) { return read<boolean>(`h:${item}`, false, [true]); },
    take() { tick(); return true; },
    async giveMon(species, level, opts) { ev({ k: 'giveMon', sp: species, lv: level, ...(opts?.shiny ? { shiny: true } : {}), ...(opts?.hidden ? { hidden: true } : {}) }); },
    async heal() { ev({ k: 'heal' }); },
    money(n) { ev({ k: 'money', n }); },
    moneyNow() { tick(); return 999999; },
    async badge(id) { ev({ k: 'badge', id }); },
    badges,
    async battle(id, opts) { ev({ k: 'battle', id, ...(opts?.partner ? { partner: opts.partner } : {}) }); return true; },
    async wild(species, level, opts) { ev({ k: 'wild', sp: species, lv: level, ...(opts?.legend ? { legend: true } : {}), ...(opts?.noCatch ? { noCatch: true } : {}) }); return 'win'; },
    async move() { tick(); },
    face() { tick(); },
    show() { tick(); },
    hide() { tick(); },
    faceToPlayer() { tick(); },
    async exclaim() { tick(); },
    async warp(map, x, y) { ev({ k: 'warp', map, ...(typeof x === 'number' && typeof y === 'number' ? { x, y } : {}) }); },
    async wait() { tick(); },
    async fadeOut() { tick(); },
    async fadeIn() { tick(); },
    async shake() { tick(); },
    bgm() { tick(); },
    restoreBgm() { tick(); },
    async jingle() { tick(); },
    sfx() { tick(); },
    async cry() { tick(); },
    async shop(stock) { ev({ k: 'shop', items: [...stock] }); },
    async pc() { ev({ k: 'pc' }); },
    async nameInput() { tick(); },
    async starter(choices) { ev({ k: 'starter', choices: [...choices] }); return choices[0]; },
    async pickMon() { tick(); return -1; },
    player: 'ミチ',
    rival: 'ケイ',
    pos() { tick(); return { x: pos.x, y: pos.y + 1, facing: 'up', map: pos.map }; },
    partyCount() { tick(); return 6; },
    caughtCount() { return read<number>('caught', 0, [400]); },
    async credits() { tick(); },
    async relearn() { ev({ k: 'relearn' }); },
    dismount() { tick(); },
    async landmark(id) { ev({ k: 'landmark', id }); return true; },
    resetPushables() { tick(); },
    weather() { tick(); },
    time() { return read<string>('time', 'day', ['morning', 'evening', 'night']) as ReturnType<ScriptCtx['time']>; },
    clock() { tick(); return { day: 0, minute: 12 * 60, real: false }; },
    setClock() { tick(); },
    areaWeather() { return read<string>('weather', 'clear', ['rain', 'fog', 'snow', 'sand']) as ReturnType<ScriptCtx['areaWeather']>; },
    setDifficulty() { ev({ k: 'difficulty' }); },
    quest(id) { return read<string>(`q:${id}`, 'available', QUEST_STATES) as ReturnType<ScriptCtx['quest']>; },
    async questStart(id) { ev({ k: 'questStart', id }); return true; },
    async questClaim(id) { ev({ k: 'questClaim', id }); return true; },
    questStep(id) { return read<number>(`qs:${id}`, 0, [1, 2, 3]); },
    // 画面を つかう もの: にせの セーブだけ わたして ためす（めじるし・道具・モンスターを わたす ものは 書きとれる）
    async ext(fn) {
      tick();
      const save = newSave('mihate');
      save.landmarks = [];
      try {
        const v = await fn({ game: { save, scenes: {}, input: {}, debug: {} }, field: {} } as never);
        for (const id of save.landmarks ?? []) events.push({ k: 'landmark', id });
        for (const [item, n] of Object.entries(save.bag)) if (n > 0) events.push({ k: 'give', item, n });
        for (const m of [...save.party, ...save.boxes.flat()]) events.push({ k: 'giveMon', sp: m.species, lv: m.level });
        return v;
      } catch {
        events.push({ k: 'ext' });
        throw new Stop('ext');
      }
    },
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      script(s),
      new Promise((_, rej) => { timer = setTimeout(() => rej(new Stop('timeout')), 200); }),
    ]);
  } catch {
    // とちゅうで やめた・台本が ゲームの 画面を さわった（ここでは ためせない）
  } finally {
    if (timer) clearTimeout(timer);
  }
  return { events, texts, speaker, reads };
}

export interface ProbeResult {
  events: ProbeEvent[];
  /** 名前つきの 会話の 名前（はじめの もの） */
  speaker?: string;
  /** 会話の 文（伝承さがし用） */
  texts: string[];
  /** 店: 証の 数 → しなもの */
  shops: Record<number, string[]>;
}

/** 分岐を ひらきながら なんども うごかして まとめる */
export async function probeAll(script: Script, pos: { map: string; x: number; y: number }): Promise<ProbeResult> {
  const events: ProbeEvent[] = [];
  const seen = new Set<string>();
  const texts = new Set<string>();
  let speaker: string | undefined;
  const queue: Assign[] = [{}];
  const tried = new Set<string>(['{}']);
  let shopRead = false;
  const shopBy: Record<number, string[]> = {};
  const shops: Record<number, string[]> = {};
  for (let n = 0; n < queue.length && n < RUNS; n++) {
    const a = queue[n];
    const r = await runOnce(script, a, pos);
    speaker ??= r.speaker;
    for (const t of r.texts) texts.add(t);
    for (const e of r.events) {
      if (e.k === 'shop') {
        shopRead = true;
        const b = typeof a.badges === 'number' ? a.badges : r.reads.some(([k]) => k === 'badges') ? 0 : -1;
        if (!shopBy[b] || shopBy[b].length < e.items.length) shopBy[b] = e.items;
        continue;
      }
      const key = JSON.stringify(e);
      if (!seen.has(key)) { seen.add(key); events.push(e); }
    }
    for (const [key, vals] of r.reads) {
      if (key in a) continue;
      for (const v of vals) {
        const b = { ...a, [key]: v };
        const id = JSON.stringify(Object.entries(b).sort());
        if (tried.has(id)) continue;
        tried.add(id);
        queue.push(b);
      }
    }
  }
  if (shopRead) {
    // 証の 数ごとに いちばん 多い しなもの（証を 読まない 店は -1 → 0 に まとめる）
    for (const b of Object.keys(shopBy).map(Number).sort((x, y) => x - y)) shops[Math.max(0, b)] = shopBy[b];
    const vals = Object.values(shops).map((x) => JSON.stringify(x));
    if (vals.length && vals.every((v) => v === vals[0])) for (const k of Object.keys(shops).slice(1)) delete shops[Number(k)];
    events.unshift({ k: 'shop', items: [...new Set(Object.values(shops).flat())] });
  }
  return { events, speaker, texts: [...texts], shops };
}

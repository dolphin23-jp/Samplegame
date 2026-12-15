// こうりゃく ずかんの けいさんき: ダメージ けいさん（#/calc）・タイプ あいしょう（#/matchup）・チームの くみたて（#/team/<コード>）。
// ダメージは dmg.js（ゲームの エンジンの うつし。tests/wikiDamage.test.ts で いっちを たしかめている）。
// データは strat/calc.json（種族・技・おぼえる わざ・もちもの・とくせい・相性の 表）。
import { combatant, damageRolls, effFromChart, field, koChances, speedOf } from './dmg.js';

let W, X;
export function init(w, x) { W = w; X = x; }
const esc = (s) => W.esc(s);

/** calc.json を まって から ページを かく */
function withCalc(names, fn) {
  return X.withData(names, (C) => { prep(C); return fn(C); });
}
let P = null; // calc.json から つくる 表
export function prep(C) {
  if (P && P.C === C) return;
  const types = C.types.map((t) => t.id);
  const L = { items: {}, evo: {}, campaign: 'mihate', eff: effFromChart(types, C.chart) };
  for (const i of C.items) L.items[i.id] = { held: i.held, ...(i.ht ? { heldType: i.ht } : {}) };
  for (const [id, s] of Object.entries(C.species)) L.evo[id] = s[5];
  const byName = new Map(Object.entries(C.species).map(([id, s]) => [s[0], id]));
  const TN = Object.fromEntries(C.types.map((t) => [t.id, t.n]));
  const nat = Object.fromEntries(C.natures.map((n) => [n.id, n]));
  P = { C, types, L, byName, TN, nat };
}
const tp = (t) => W.tp(P.TN[t] ?? t);
const spN = (id) => P.C.species[id]?.[0] ?? id;
const pct = (x) => `${Math.round(x * 100)}%`;
const seg = (cur) => `<div class="seg" style="margin:0 0 12px">${[['calc', 'ダメージ けいさん'], ['matchup', 'タイプ あいしょう'], ['team', 'チームの くみたて']].map(([k, n]) => `<a href="#/${k}"${k === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
const STYLE = `<style id="sx-tools">
.tx-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px}
.tx-f{display:grid;grid-template-columns:7em minmax(0,1fr);gap:6px 8px;align-items:center;font-size:14px}
.tx-f input,.tx-f select{width:100%;height:40px}.tx-f input[type=checkbox]{width:auto;height:auto}
.tx-ev{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px}.tx-ev label{font-size:12px;color:var(--sub);display:flex;align-items:center;gap:4px}.tx-ev input{height:36px;padding:0 6px;text-align:right;flex:1}
.tx-f>.tx-evh{grid-column:1/-1;margin-top:4px}
.tx-out{font-size:18px}.tx-out b{font-size:24px;color:var(--hd)}.tx-rolls{font-size:12px;color:var(--sub);word-break:break-all}
.tx-bar{height:14px;border-radius:7px;background:var(--line);overflow:hidden;position:relative;margin:6px 0}.tx-bar i{position:absolute;top:0;bottom:0;background:var(--red)}.tx-bar i.min{background:var(--acc)}
.tx-x td{text-align:center;padding:2px;font-size:13px;min-width:34px}.tx-x .e0{background:light-dark(#555,#000);color:#fff}.tx-x .eq{background:light-dark(#f8d7d3,#5a2a2a)}.tx-x .eh{background:light-dark(#d6efd6,#24452a)}.tx-x .e4{background:light-dark(#f3a69a,#8a2a2a);font-weight:700}.tx-x .e1{color:var(--sub)}
.tx-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:10px}
.tx-slot{border:2px solid var(--line);border-radius:12px;padding:8px;background:var(--card)}.tx-slot .hd{display:flex;align-items:center;gap:6px;margin-bottom:6px}
.tx-slot input,.tx-slot select{width:100%;height:38px;margin:2px 0;font-size:14px}
.tx-warn{color:var(--red);font-weight:700}
</style>`;
function style() { if (!document.getElementById('sx-tools')) document.head.insertAdjacentHTML('beforeend', STYLE); }

export function page(name, arg) {
  style();
  return withCalc(name === 'matchup' ? ['calc'] : ['calc', 'meta'], (C) => (name === 'calc' ? calcPage(C, arg) : name === 'matchup' ? matchupPage(C, arg) : teamPage(C, arg)));
}

// ---------------------------------------------------------------- 種族を えらぶ 入力（なまえで さがす）
const spList = () => `<datalist id="tx-sp">${Object.entries(P.C.species).map(([, s]) => `<option value="${esc(s[0])}">`).join('')}</datalist>`;
const spFrom = (v) => P.byName.get(String(v).trim()) ?? (P.C.species[v] ? v : null);
const abilitiesOf = (id) => { const s = P.C.species[id]; return [...new Set([...(s?.[3] ?? []), ...(s?.[4] ? [s[4]] : [])])]; };

// ---------------------------------------------------------------- ダメージ けいさん
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const STJ = ['HP', 'こう', 'ぼう', 'とくこ', 'とくぼ', 'すば'];
const WEATHER = [['', 'なし'], ['sun', 'ひざしが つよい'], ['rain', 'あめ'], ['sand', 'すなあらし'], ['snow', 'ゆき'], ['fog', 'きり']];
const TERRAIN = [['', 'なし'], ['electric', 'いなずまのにわ'], ['grassy', 'わかばのにわ'], ['psychic', 'ゆめうつつのにわ'], ['misty', 'あさもやのにわ']];
const side = (sp, ev) => ({ sp, lv: 50, na: 'まじめ', ev: { ...ev }, ab: abilitiesOf(sp)[0] ?? '', it: '', st: 0, status: '', hp: 100 });
let cs = null;
function calcState(arg) {
  if (!cs) { const a = fromBuild('oboromusha') ?? side('mebaku', EVS.AS); cs = { a, d: fromBuild('ishibumi') ?? side('hikoro', EVS.HB), mv: a.mv0 ?? '', weather: '', terrain: '', crit: false, spread: false, ref: false, ls: false }; }
  const id = spFrom(arg ?? '');
  if (id && id !== cs.a.sp && arg !== cs.lastArg) { cs.a = fromBuild(id) ?? side(id, { atk: 252, spa: 252, spe: 4 }); cs.mv = cs.a.mv0 ?? ''; }
  cs.lastArg = arg;
  return cs;
}
const EVS = { AS: { hp: 4, atk: 252, spe: 252 }, CS: { hp: 4, spa: 252, spe: 252 }, HA: { hp: 252, atk: 252, spd: 4 }, HC: { hp: 252, spa: 252, def: 4 }, HB: { hp: 252, def: 252, spd: 4 }, HD: { hp: 252, spd: 252, def: 4 } };
/** しせつ むけの いちばん よい 型（ランキングの データが あれば）で うめる */
function fromBuild(id) {
  const b = X.peek('meta')?.builds?.[id];
  if (!b) return null;
  const mv0 = b.mv.find((m) => P.C.moves[m] && P.C.moves[m].cat !== 'status');
  return { ...side(id, EVS[b.ev] ?? {}), na: b.na, ab: b.ab, it: b.it ?? '', mv0 };
}
function movesFor(sp) {
  const ids = P.C.learn[sp] ?? [];
  return ids.map((id) => P.C.moves[id]).filter((m) => m && m.cat !== 'status').sort((a, b) => (b.power || 0) - (a.power || 0) || a.name.localeCompare(b.name, 'ja'));
}
function sidePanel(k, s) {
  const sp = P.C.species[s.sp];
  const statKey = k === 'a' ? 'こうげきの ランク' : 'ぼうぎょの ランク';
  return `<div class="card"><h3 style="margin-top:0">${k === 'a' ? 'こうげきする がわ' : 'うける がわ'}</h3>
<div class="tx-f"><label for="tx-${k}-sp">モンスター</label><input id="tx-${k}-sp" data-f="${k}.sp" list="tx-sp" value="${esc(sp?.[0] ?? '')}" autocomplete="off">
<span>タイプ</span><span>${(sp?.[1] ?? []).map(tp).join(' ')}</span>
<label for="tx-${k}-lv">レベル</label><input id="tx-${k}-lv" data-f="${k}.lv" type="number" min="1" max="100" value="${s.lv}">
<label for="tx-${k}-na">せいかく</label><select id="tx-${k}-na" data-f="${k}.na">${P.C.natures.map((n) => `<option${n.id === s.na ? ' selected' : ''} value="${esc(n.id)}">${esc(n.id)}${n.up ? `（${STJ[STATS.indexOf(n.up)]}↑ ${STJ[STATS.indexOf(n.down)]}↓）` : ''}</option>`).join('')}</select>
<label for="tx-${k}-ab">とくせい</label><select id="tx-${k}-ab" data-f="${k}.ab">${abilitiesOf(s.sp).map((a) => `<option value="${esc(a)}"${a === s.ab ? ' selected' : ''}>${esc(P.C.abilities[a] ?? a)}${a === sp?.[4] ? '（かくれ）' : ''}</option>`).join('')}</select>
<label for="tx-${k}-it">もちもの</label><select id="tx-${k}-it" data-f="${k}.it"><option value="">なし</option>${P.C.items.map((i) => `<option value="${esc(i.id)}"${i.id === s.it ? ' selected' : ''}>${esc(i.n)}</option>`).join('')}</select>
<label for="tx-${k}-st">${statKey}</label><select id="tx-${k}-st" data-f="${k}.st">${[6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6].map((n) => `<option value="${n}"${n === s.st ? ' selected' : ''}>${n > 0 ? '+' : ''}${n}</option>`).join('')}</select>
${k === 'a' ? `<label for="tx-a-status">じょうたい</label><select id="tx-a-status" data-f="a.status"><option value="">なし</option><option value="brn"${s.status === 'brn' ? ' selected' : ''}>やけど</option><option value="par"${s.status === 'par' ? ' selected' : ''}>まひ</option><option value="psn"${s.status === 'psn' ? ' selected' : ''}>どく</option></select>`
    : `<label for="tx-d-hp">のこり HP（%）</label><input id="tx-d-hp" data-f="d.hp" type="number" min="1" max="100" value="${s.hp}">`}
<span class="tx-evh">どりょくち（0〜252）</span><div class="tx-ev">${STATS.map((st, i) => `<label>${STJ[i]}<input data-f="${k}.ev.${st}" type="number" min="0" max="252" step="4" value="${s.ev[st] ?? 0}" aria-label="どりょくち ${STJ[i]}"></label>`).join('')}</div>
</div></div>`;
}
function calcPage(C, arg) {
  const s = calcState(arg);
  queueMicrotask(bindCalc);
  return `<h2>けいさんき</h2>${seg('calc')}${spList()}
<div class="card"><p style="margin:0">ゲームの ダメージの しきを そのまま うつした けいさんき（らんすう 85〜100% の 16 とおり）。こたいちは 31。 ほかの ページの <a href="#/ranks">モンスター</a> から「けいさんきで つかう」で こうげきする がわに はいります。</p></div>
<div id="tx-calc">${calcInner(s)}</div>`;
}
function calcInner(s) {
  const mv = movesFor(s.a.sp);
  if (!mv.some((m) => m.id === s.mv)) s.mv = mv[0]?.id ?? '';
  return `<div class="card" id="tx-res" aria-live="polite"></div><div class="tx-cols">${sidePanel('a', s.a)}${sidePanel('d', s.d)}
<div class="card"><h3 style="margin-top:0">わざと ば</h3><div class="tx-f">
<label for="tx-mv">わざ</label><select id="tx-mv" data-f="mv">${mv.map((m) => `<option value="${esc(m.id)}"${m.id === s.mv ? ' selected' : ''}>${esc(m.name)}（${esc(P.TN[m.type])}・${m.cat === 'phys' ? 'ぶつり' : 'とくしゅ'}・${m.power || '—'}）</option>`).join('')}</select>
<label for="tx-w">てんき</label><select id="tx-w" data-f="weather">${WEATHER.map(([v, n]) => `<option value="${v}"${v === s.weather ? ' selected' : ''}>${n}</option>`).join('')}</select>
<label for="tx-t">にわ</label><select id="tx-t" data-f="terrain">${TERRAIN.map(([v, n]) => `<option value="${v}"${v === s.terrain ? ' selected' : ''}>${n}</option>`).join('')}</select>
<span>うける がわの かべ</span><span><label><input type="checkbox" data-f="ref"${s.ref ? ' checked' : ''}> ぶつりを へらす</label> <label><input type="checkbox" data-f="ls"${s.ls ? ' checked' : ''}> とくしゅを へらす</label></span>
<span>そのた</span><span><label><input type="checkbox" data-f="crit"${s.crit ? ' checked' : ''}> きゅうしょ</label> <label><input type="checkbox" data-f="spread"${s.spread ? ' checked' : ''}> ダブルで ふたりに あたる</label></span>
</div><p style="margin:8px 0 0"><button class="btn" id="tx-swap" type="button">⇄ いれかえ</button></p></div></div>`;
}
function mk(sd, k) {
  const s = P.C.species[sd.sp];
  const n = P.nat[sd.na];
  const boost = k === 'a' ? { atk: sd.st, spa: sd.st } : { def: sd.st, spd: sd.st };
  return combatant({ species: sd.sp, base: s[2], types: s[1], level: Math.max(1, Math.min(100, Number(sd.lv) || 50)), nature: n ? { up: n.up, down: n.down } : null, evs: sd.ev, ability: sd.ab, item: sd.it || null, status: sd.status || null, boosts: boost, hpPct: k === 'd' ? sd.hp : 100, side: k === 'a' ? 0 : 1 });
}
export function compute(s) {
  const c = mk(s.a, 'a'), t = mk(s.d, 'd');
  const b = field({ weather: s.weather || null, terrain: s.terrain || null, double: s.spread, d: { reflect: s.ref, lightScreen: s.ls } });
  const mv = P.C.moves[s.mv];
  if (!mv) return null;
  const r = damageRolls(P.L, b, c, t, mv, { crit: s.crit, spread: s.spread });
  return { r, c, t, mv, ko: koChances(r.rolls, t.mon.hp), speA: speedOf(P.L, b, c), speD: speedOf(P.L, b, t) };
}
function calcResult() {
  const el = document.getElementById('tx-res'); if (!el) return;
  const x = compute(cs);
  if (!x) { el.innerHTML = '<p class="dim">わざを えらんでね</p>'; return; }
  const { r, t, ko } = x;
  const hp = t.stats.hp, lo = Math.min(...r.rolls), hi = Math.max(...r.rolls);
  const eff = r.eff === 0 ? 'こうかが ない' : r.eff >= 2 ? `こうかは ばつぐん（${r.eff}ばい）` : r.eff < 1 ? `いまひとつ（${r.eff}ばい）` : 'ふつう';
  const koT = ko.findIndex((p) => p > 0);
  const koText = r.absorbed ? `とくせいで うけとめられる（${esc(P.C.abilities[r.absorbed] ?? r.absorbed)}）` : koT < 0 ? '4かい あてても たおせない' : ko[koT] >= 1 ? `かくじつに ${koT + 1}かいで たおせる` : `${koT + 1}かいで たおせる かくりつ ${pct(ko[koT])}${ko[koT + 1] >= 1 ? `（${koT + 2}かいなら かくじつ）` : ''}`;
  el.innerHTML = `<p class="tx-out"><b>${lo}〜${hi}</b> ダメージ（のこり HP ${t.mon.hp}/${hp} の <b>${(lo / hp * 100).toFixed(1)}〜${(hi / hp * 100).toFixed(1)}%</b>）</p>
<div class="tx-bar" aria-hidden="true"><i style="left:0;width:${Math.min(100, (hi / hp) * 100)}%"></i><i class="min" style="left:0;width:${Math.min(100, (lo / hp) * 100)}%"></i></div>
<p>${esc(koText)}・わざの タイプ ${tp(r.type)}・${esc(eff)}${r.hits > 1 ? `・${r.hits}かい あたる として` : ''}${r.fixed ? '・きまった ダメージ' : ''}</p>
<p class="note">すばやさ（とくせい・もちもの・まひ こみ）: こうげきする がわ ${x.speA} ／ うける がわ ${x.speD}${x.speA > x.speD ? '（こうげきする がわが さき）' : x.speA < x.speD ? '（うける がわが さき）' : '（おなじ）'}</p>
<p class="tx-rolls">らんすう 16 とおり: ${r.rolls.join(', ')}</p>`;
}
function bindCalc() {
  const root = document.getElementById('tx-calc'); if (!root) return;
  const set = (path, v) => { const ks = path.split('.'); let o = cs; while (ks.length > 1) o = o[ks.shift()]; o[ks[0]] = v; };
  const redraw = () => { root.innerHTML = calcInner(cs); calcResult(); };
  root.addEventListener('change', (e) => {
    const f = e.target.dataset?.f; if (!f) return;
    if (f.endsWith('.sp')) {
      const id = spFrom(e.target.value); if (!id) return;
      const k = f[0];
      cs[k].sp = id; cs[k].ab = abilitiesOf(id)[0] ?? ''; if (k === 'a') cs.mv = '';
      redraw(); return;
    }
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Math.max(0, Number(e.target.value) || 0) : f.endsWith('.st') ? Number(e.target.value) : e.target.value;
    set(f, v); calcResult();
  });
  root.addEventListener('input', (e) => { if (e.target.type === 'number' && e.target.dataset.f) { set(e.target.dataset.f, Math.max(0, Number(e.target.value) || 0)); calcResult(); } });
  root.addEventListener('click', (e) => { if (e.target.id === 'tx-swap') { const a = cs.a; cs.a = cs.d; cs.d = a; cs.a.status = ''; cs.d.hp = 100; cs.mv = ''; redraw(); } });
  calcResult();
}

// ---------------------------------------------------------------- タイプ あいしょう
const effCls = (x) => (x === 0 ? 'e0' : x >= 4 ? 'e4' : x > 1 ? 'eq' : x < 1 ? 'eh' : 'e1');
const effTxt = (x) => (x === 0 ? '0' : x === 0.25 ? '¼' : x === 0.5 ? '½' : x === 1 ? '・' : String(x));
let mu = { d1: 'water', d2: '', atk: 'fire' };
function matchupPage(C, arg) {
  if (arg && C.species[arg]) { mu.d1 = C.species[arg][1][0]; mu.d2 = C.species[arg][1][1] ?? ''; }
  queueMicrotask(bindMatch);
  return `<h2>タイプ あいしょう</h2>${seg('matchup')}<div id="tx-mu">${matchInner()}</div>`;
}
function matchInner() {
  const ts = P.types;
  const def = [mu.d1, mu.d2].filter(Boolean);
  const opt = (v, none) => `${none ? '<option value="">なし</option>' : ''}${ts.map((t) => `<option value="${t}"${t === v ? ' selected' : ''}>${esc(P.TN[t])}</option>`).join('')}`;
  const groups = [[4, '4ばい'], [2, '2ばい'], [1, 'ふつう'], [0.5, '1/2'], [0.25, '1/4'], [0, 'きかない']];
  const by = (x) => ts.filter((a) => P.L.eff(a, def) === x);
  const atkRow = ts.map((d) => [d, P.L.eff(mu.atk, [d])]);
  return `<div class="tx-cols"><div class="card"><h3 style="margin-top:0">うける がわ</h3><div class="tx-f"><label for="tx-d1">タイプ 1</label><select id="tx-d1" data-m="d1">${opt(mu.d1)}</select><label for="tx-d2">タイプ 2</label><select id="tx-d2" data-m="d2">${opt(mu.d2, true)}</select></div>
<dl class="sx-eff" style="margin-top:10px">${groups.map(([x, n]) => { const l = by(x); return l.length ? `<dt>${n}</dt><dd>${l.map(tp).join(' ')}</dd>` : ''; }).join('')}</dl></div>
<div class="card"><h3 style="margin-top:0">こうげきする タイプ</h3><div class="tx-f"><label for="tx-at">タイプ</label><select id="tx-at" data-m="atk">${opt(mu.atk)}</select></div>
<dl class="sx-eff" style="margin-top:10px">${[[2, 'ばつぐん'], [1, 'ふつう'], [0.5, 'いまひとつ'], [0, 'きかない']].map(([x, n]) => { const l = atkRow.filter(([, e]) => e === x).map(([d]) => d); return l.length ? `<dt>${n}</dt><dd>${l.map(tp).join(' ')}</dd>` : ''; }).join('')}</dl></div></div>
<h3>あいしょう ひょう</h3><p class="note">たて: こうげきする わざの タイプ、よこ: うける タイプ。</p>
<div class="scroll"><table class="tx-x chart"><thead><tr><th></th>${ts.map((d) => `<th class="ch" title="${esc(P.TN[d])}">${esc(P.TN[d])}</th>`).join('')}</tr></thead><tbody>${ts.map((a) => `<tr><th class="rh">${esc(P.TN[a])}</th>${ts.map((d) => { const x = P.L.eff(a, [d]); return `<td class="${effCls(x)}">${effTxt(x)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function bindMatch() {
  const root = document.getElementById('tx-mu'); if (!root) return;
  root.addEventListener('change', (e) => { const k = e.target.dataset?.m; if (!k) return; mu[k] = e.target.value; root.innerHTML = matchInner(); });
}

// ---------------------------------------------------------------- チームの くみたて  #/team/<sp~m1,m2,m3,m4>.<sp>...
let team = null;
export function decodeTeam(code) {
  return String(code || '').split('.').filter(Boolean).slice(0, 6).map((x) => { const [sp, mv] = x.split('~'); return { sp, mv: (mv ?? '').split(',').filter(Boolean).slice(0, 4) }; }).filter((m) => P.C.species[m.sp]);
}
export const encodeTeam = (t) => t.filter((m) => m.sp).map((m) => m.sp + (m.mv.length ? `~${m.mv.join(',')}` : '')).join('.');
function teamPage(C, arg) {
  const code = arg ?? '';
  if (!team || code !== encodeTeam(team)) team = decodeTeam(code);
  queueMicrotask(bindTeam);
  const me = X.peek('meta');
  return `<h2>チームの くみたて</h2>${seg('team')}${spList()}
<div class="card"><p style="margin:0">モンスターを 6 ぴきまで いれると、うける あいしょう・わざの はんい・すばやさを まとめます。わざを えらばない ときは タイプ いっちの わざが ある ものと して かぞえます。 この ページの アドレスを おくれば おなじ チームを みせられます。</p></div>
<div id="tx-team">${teamInner(me)}</div>`;
}
function teamInner(me) {
  const slots = [...team, ...Array(Math.max(0, 6 - team.length)).fill(null)].slice(0, 6);
  const slotHtml = (m, i) => {
    const s = m ? P.C.species[m.sp] : null;
    const mv = m ? (P.C.learn[m.sp] ?? []).map((id) => P.C.moves[id]).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'ja')) : [];
    return `<div class="tx-slot"><div class="hd">${m ? W.sprite(m.sp, 36) : ''}<input data-t="${i}" list="tx-sp" placeholder="${i + 1}ぴきめ" value="${esc(s?.[0] ?? '')}" aria-label="${i + 1}ぴきめ" autocomplete="off">${m ? `<button class="btn" data-x="${i}" type="button" aria-label="はずす" style="height:38px">×</button>` : ''}</div>
${m ? `<div>${s[1].map(tp).join(' ')} <a href="#/mon/${esc(m.sp)}" style="font-size:13px">くわしく ▶</a></div>${[0, 1, 2, 3].map((k) => `<select data-mv="${i}.${k}" aria-label="わざ ${k + 1}"><option value="">（わざ ${k + 1}）</option>${mv.map((x) => `<option value="${esc(x.id)}"${m.mv[k] === x.id ? ' selected' : ''}>${esc(x.name)}（${esc(P.TN[x.type])}${x.cat === 'status' ? '' : `・${x.power || '—'}`}）</option>`).join('')}</select>`).join('')}` : ''}</div>`;
  };
  const ms = team;
  let out = `<div class="tx-slots">${slots.map(slotHtml).join('')}</div>`;
  if (!ms.length) return out + '<p class="dim">モンスターを いれてね</p>';
  const ts = P.types;
  // うける あいしょう
  const row = (a) => { const xs = ms.map((m) => P.L.eff(a, P.C.species[m.sp][1])); const w = xs.filter((x) => x > 1).length, r = xs.filter((x) => x < 1).length; return { a, xs, w, r }; };
  const rows = ts.map(row);
  const danger = rows.filter((x) => x.w >= 3 || (x.w >= 2 && x.r === 0));
  out += `<h3>うける あいしょう</h3>${danger.length ? `<p class="tx-warn">きを つけたい タイプ: ${danger.map((x) => tp(x.a)).join(' ')}</p>` : '<p>おおきな あなは ない</p>'}
<div class="scroll"><table class="tx-x"><thead><tr><th>わざ</th>${ms.map((m) => `<th>${W.sprite(m.sp, 28)}</th>`).join('')}<th>にがて</th><th>うける</th></tr></thead><tbody>${rows.map((x) => `<tr><th class="rh">${tp(x.a)}</th>${x.xs.map((e) => `<td class="${effCls(e)}">${effTxt(e)}</td>`).join('')}<td class="${x.w >= 3 ? 'eq' : ''}">${x.w || ''}</td><td>${x.r || ''}</td></tr>`).join('')}</tbody></table></div>`;
  // わざの はんい
  const atkTypes = new Set();
  for (const m of ms) {
    const sel = m.mv.map((id) => P.C.moves[id]).filter((x) => x && x.cat !== 'status' && x.power > 0);
    if (sel.length) for (const x of sel) atkTypes.add(x.type);
    else for (const t of P.C.species[m.sp][1]) atkTypes.add(t);
  }
  const best = ts.map((d) => ({ d, x: Math.max(0, ...[...atkTypes].map((a) => P.L.eff(a, [d]))) }));
  const none = best.filter((b) => b.x < 1).map((b) => b.d), se = best.filter((b) => b.x > 1).map((b) => b.d);
  out += `<h3>わざの はんい</h3><p>ばつぐんを とれる（${se.length}/18）: ${se.map(tp).join(' ') || '—'}</p>${none.length ? `<p class="tx-warn">いまひとつ しか とれない: ${none.map(tp).join(' ')}</p>` : ''}
<p class="note">つかう わざの タイプ: ${[...atkTypes].map(tp).join(' ')}</p>`;
  // すばやさ
  const spd = ms.map((m) => { const s = P.C.species[m.sp]; const c = combatant({ species: m.sp, base: s[2], types: s[1], level: 50, evs: { spe: 252 } }); return { sp: m.sp, v: c.stats.spe }; }).sort((a, b) => b.v - a.v);
  out += `<h3>すばやさ（Lv50・どりょくち 252・せいかく ふつう）</h3><div class="party">${spd.map((x) => `<div class="pm">${W.sprite(x.sp, 28)}<b>${esc(spN(x.sp))}</b> ${x.v}</div>`).join('')}</div>`;
  // たりない ところを うめる 候補
  if (ms.length < 6 && me && danger.length + none.length) {
    const have = new Set(ms.map((m) => m.sp));
    const cand = me.rows.filter((r) => r.fin && !have.has(r.id)).map((r) => {
      const ty = P.C.species[r.id][1];
      let v = 0;
      for (const x of danger) { const e = P.L.eff(x.a, ty); if (e < 1) v += 2; else if (e > 1) v -= 1.5; }
      for (const d of none) if (ty.some((t) => P.L.eff(t, [d]) > 1)) v += 1;
      v += (r.tiers.open?.[1] ?? 0.45) * 4;
      return { id: r.id, v };
    }).sort((a, b) => b.v - a.v).slice(0, 6);
    out += `<h3>うめる 候補 <span class="tag gold">けいさん</span></h3><p class="note">きを つけたい タイプを うけられて、たりない タイプに ばつぐんを とれる 最終進化（しせつの かちわりも すこし くわえた）。</p>
<div class="party">${cand.map((c) => `<button class="pm" data-add="${esc(c.id)}" type="button" style="cursor:pointer">${W.sprite(c.id, 32)}${esc(spN(c.id))} ＋</button>`).join('')}</div>`;
  }
  out += `<p style="margin-top:14px"><button class="btn" id="tx-copy" type="button">この チームの リンクを コピー</button> <span id="tx-copied" class="note"></span></p>`;
  return out;
}
function bindTeam() {
  const root = document.getElementById('tx-team'); if (!root) return;
  const save = () => { const code = encodeTeam(team); history.replaceState(null, '', `#/team/${code}`); root.innerHTML = teamInner(X.peek('meta')); };
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.t != null) { const id = spFrom(t.value); const i = Number(t.dataset.t); if (id) { if (i < team.length) team[i] = { sp: id, mv: [] }; else team.push({ sp: id, mv: [] }); save(); } return; }
    if (t.dataset.mv) { const [i, k] = t.dataset.mv.split('.').map(Number); const mv = [...team[i].mv]; mv[k] = t.value; team[i].mv = [0, 1, 2, 3].map((j) => mv[j] ?? '').filter(Boolean); save(); }
  });
  root.addEventListener('click', (e) => {
    const x = e.target.closest('[data-x]'); if (x) { team.splice(Number(x.dataset.x), 1); save(); return; }
    const a = e.target.closest('[data-add]'); if (a && team.length < 6) { team.push({ sp: a.dataset.add, mv: [] }); save(); return; }
    if (e.target.id === 'tx-copy') { navigator.clipboard?.writeText(location.href).then(() => { document.getElementById('tx-copied').textContent = 'コピーしました'; }, () => { document.getElementById('tx-copied').textContent = location.href; }); }
  });
}

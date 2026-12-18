// こうりゃく ずかんの「ふかい じょうほう」: モンスターごとの ページ・おすすめ・ボスの たいさく・ランキング。
// index.html の window.WIKI（ルート・ヘルパー）に ページを たす。データは strat/*.json を ひつような ときに よむ。
// けいさんき（ダメージ・相性・チーム）は tools.js（はじめて ひらいた ときに よむ）。
const W = window.WIKI;
const { R, esc, sprite, spName } = W;

// ---------------------------------------------------------------- データ
const S = {};
function load(name) {
  const s = (S[name] ??= {});
  if (!s.p) {
    s.p = fetch(`strat/${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { s.d = d; }).catch((e) => { s.e = e; console.error(e); }).finally(() => { if (wants(name)) W.route(); });
  }
  return s.d;
}
// いまの ページが その データを まっているか（ちがう ページに うつっていたら よみなおさない）
const wantMap = { mon: ['mons'], osusume: ['story', 'meta'], boss: ['story'], ranks: ['meta', 'story'], tr: ['story'], calc: ['calc', 'meta'], matchup: ['calc'], team: ['calc', 'meta'] };
function wants(name) { const [p] = location.hash.replace(/^#\/?/, '').split('/'); return (wantMap[p] ?? []).includes(name); }
function withData(names, fn) {
  const ds = names.map(load);
  if (names.some((n) => S[n].e)) return '<p>データを よみこめなかった（ネットに つないで もういちど ひらいてね）</p>';
  if (ds.some((d) => !d)) return '<p class="dim">よみこみちゅう…</p>';
  return fn(...ds);
}

// ---------------------------------------------------------------- 小さな 部品
const pct = (x) => `${Math.round(x * 100)}%`;
const tpId = (TN, t) => W.tp(TN[t] ?? t);
const mvN = (N, id) => N.mv[id]?.[0] ?? id;
const mvTag = (N, TN, id) => { const m = N.mv[id]; return m ? `<span class="sx-mv" title="${esc(TN[m[1]] ?? '')}"><i style="background:${tcol(TN[m[1]])}"></i>${esc(m[0])}</span>` : esc(id); };
const TCOL = { 'ノーマル': '#a8a090', 'ほのお': '#f07838', 'みず': '#4890e8', 'くさ': '#58b858', 'でんき': '#e0b818', 'こおり': '#58bcd0', 'かくとう': '#c04830', 'どく': '#a050b8', 'じめん': '#c09848', 'ひこう': '#7f98e6', 'エスパー': '#f05888', 'むし': '#90a818', 'いわ': '#a89048', 'ゴースト': '#6858a0', 'ドラゴン': '#7058d8', 'あく': '#685848', 'はがね': '#98a0b4', 'フェアリー': '#e88cc4' };
const tcol = (n) => TCOL[n] ?? '#888';
const abN = (N, id) => N.ab[id] ?? id;
const itN = (N, id) => N.it[id] ?? id;
const EVN = { AS: 'こうげき・すばやさ', CS: 'とくこう・すばやさ', HA: 'HP・こうげき', HC: 'HP・とくこう', HB: 'HP・ぼうぎょ', HD: 'HP・とくぼう' };
const mark = (s) => (s >= 0.75 ? '◎' : s >= 0.6 ? '○' : s >= 0.45 ? '△' : '×');
const markCls = (s) => (s >= 0.75 ? 'sx-a' : s >= 0.6 ? 'sx-b' : s >= 0.45 ? 'sx-c' : 'sx-d');
const markHtml = (s, title = '') => `<b class="sx-mk ${markCls(s)}" title="${esc(title || `${Math.round(s * 100)}てん`)}">${mark(s)}</b>`;
const tierHtml = (t) => (t ? `<b class="sx-tier sx-t${t}">${t}</b>` : '<span class="dim">—</span>');
const monA = (id, px = 28) => W.mon(id, px);
const ciText = (lo, hi) => `${pct(lo)}〜${pct(hi)}`;
function wilson(w, n) {
  if (!n) return [0, 1];
  const z = 1.96, p = w / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
const winText = (w, n) => { const [lo, hi] = wilson(w, n); return `<b>${pct(w / n)}</b> <small class="dim">（${Math.round(w)}/${n}・95%の はば ${ciText(lo, hi)}）</small>`; };
const calcBadge = '<span class="tag gold" title="ゲームの データから 計算・シミュレーションした 目安">けいさん</span>';
const camps = ['mihate', 'trial'];
const stageCamp = (id) => (id?.startsWith('t') ? 'trial' : 'mihate');

/** 型の 1 ぴき（パーティーの 箱） */
function setBox(N, TN, sp, s, extra = '') {
  return `<div class="pm sx-pm">${sprite(sp, 40)}<div><b>${monA(sp, 0)}</b>${s.lv ? ` Lv${s.lv}` : ''}${s.it ? ` <span class="tag">${esc(itN(N, s.it))}</span>` : ''}
<span class="mv">${esc(abN(N, s.ab))}${s.na ? `・${esc(s.na)}` : ''}${s.ev ? `・${esc(EVN[s.ev] ?? s.ev)}` : ''}</span>
<span class="mv">${s.mv.map((m) => mvTag(N, TN, m)).join(' ')}</span>${extra}</div></div>`;
}
const STYLE = `<style id="sx-style">
.sx-mk{font-size:16px}.sx-a{color:var(--grn)}.sx-b{color:var(--hd)}.sx-c{color:var(--acc)}.sx-d{color:var(--red)}
.sx-tier{display:inline-block;min-width:1.7em;text-align:center;border-radius:6px;color:#fff;font-size:13px;line-height:1.6}
.sx-tS{background:#c0392b}.sx-tA{background:#e67e22}.sx-tB{background:#2f5bbf}.sx-tC{background:#6c7a89}.sx-tD{background:#95a5a6}
.sx-mv{white-space:nowrap;margin-right:4px}.sx-mv i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:2px;vertical-align:0}
.sx-pm{align-items:flex-start;padding:4px 8px 4px 2px}.sx-pm .mv{white-space:normal}.sx-pm b a.mon{white-space:normal}
.sx-hero{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.sx-hero .sp{border-radius:12px;background:var(--bg)}
.sx-bars{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;gap:3px 8px;align-items:center;font-size:14px}
.sx-bars span.b{display:block;height:10px;border-radius:5px;background:var(--hd)}.sx-bars .r{color:var(--sub);font-size:12px;white-space:nowrap}
.sx-eff{display:grid;grid-template-columns:4.5em minmax(0,1fr);gap:6px 10px;align-items:start;font-size:14px}.sx-eff dt{color:var(--sub);font-weight:700}.sx-eff dd{margin:0}
.sx-list{display:flex;flex-wrap:wrap;gap:6px 14px}.sx-list>span{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;max-width:100%}
.sx-list a.mon,.kv a.mon,.sx-pm a.mon{white-space:normal}
.sx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.sx-chips a{border:2px solid var(--line);border-radius:10px;padding:4px 10px;text-decoration:none;background:var(--card);min-height:36px;display:inline-flex;align-items:center}
.sx-tiers{display:grid;grid-template-columns:3em minmax(0,1fr);gap:6px;align-items:start}.sx-tiers>div{display:flex;flex-wrap:wrap;gap:4px}
.sx-tiers .sx-tm{display:inline-flex;flex-direction:column;align-items:center;font-size:11px;width:64px;text-align:center;line-height:1.3;text-decoration:none;color:var(--ink)}
th.sx-sort{cursor:pointer;user-select:none}th.sx-sort[aria-sort]{color:var(--hd)}
.sx-filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
.sx-pros li::marker{content:"＋ ";color:var(--grn)}.sx-cons li::marker{content:"－ ";color:var(--red)}
td .party{flex-wrap:nowrap}
.rk-box{margin:10px 0 4px;padding:10px 12px;border-left:3px solid var(--acc);background:var(--bg);border-radius:8px}
.rk-cards{margin-top:12px}
.rk-cards>details{margin:0 0 8px}
.rk-sum{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.rk-sum .rk-sp{display:inline-flex;align-items:center;gap:1px}
.rk-mu{display:flex;flex-wrap:wrap;gap:4px 6px;margin:4px 0 8px}
.rk-stat{display:inline-block;font-size:12px;color:var(--sub);margin-left:4px}
@media(max-width:600px){.sx-eff{grid-template-columns:3.8em minmax(0,1fr)}.sx-tiers .sx-tm{width:56px}}
</style>`;
function style() { if (!document.getElementById('sx-style')) document.head.insertAdjacentHTML('beforeend', STYLE); }
style();

// ---------------------------------------------------------------- モンスターごとの ページ  #/mon/<id>
const STJ = ['HP', 'こうげき', 'ぼうぎょ', 'とくこう', 'とくぼう', 'すばやさ'];
const RSN = { open: 'かざしるべの ルール', mihate: 'ミハテの ルール', standard: 'いっぱんせん', ubers: 'てんかいせん', factory: 'レンタルバトル' };
R.mon = (id) => withData(['mons'], (M) => {
  const m = M.mons[id];
  const TN = M.TN, N = M.N;
  if (!m) return '<p>みつからない</p>';
  const D = W.D, sp = D.species[id];
  const rk = m.fin ? m.ranks.fin : m.ranks.all, nn = m.fin ? m.ranks.nFin : m.ranks.nAll;
  const stat = (k) => (k === 6 ? m.base.reduce((a, x) => a + x, 0) : m.base[k]);
  const eff = m.def.base;
  const grp = [[4, '4ばい'], [2, '2ばい'], [0.5, '1/2'], [0.25, '1/4'], [0, 'きかない']];
  const effRows = grp.map(([x, lab]) => { const ts = Object.keys(eff).filter((t) => (x === 0 ? eff[t] === 0 : x === 4 ? eff[t] >= 4 : x === 0.25 ? eff[t] > 0 && eff[t] <= 0.25 : eff[t] === x)); return ts.length ? `<dt>${lab}</dt><dd>${ts.map((t) => tpId(TN, t)).join(' ')}</dd>` : ''; }).join('');
  const abNotes = m.def.abil.map((a) => `<li>とくせい「${esc(abN(N, a.ab))}」${a.hidden ? '<small class="dim">（かくれ）</small>' : ''}: ${a.ch.map((c) => `${tpId(TN, c.t)} ${c.from}ばい → ${c.to === 0 ? 'きかない' : `${c.to}ばい`}`).join('・')}${a.note ? ` <small class="dim">${esc(a.note)}</small>` : ''}</li>`).join('');
  const off = m.off;
  const firstTxt = (c) => {
    const f = m.first[c];
    if (!f) return `<span class="dim">${c === 'trial' ? 'たいけんばんの なかでは' : 'ものがたりの なかでは'} 手に はいらない</span>`;
    return `<b>${esc(stageNameOf(f.stage))}</b> から ${esc(f.how)}${f.map ? `（${W.mapA(f.map)}）` : ''}${f.from ? `<small class="dim">（${spName(f.from)} から）</small>` : ''}`;
  };
  const story = m.builds.story;
  const storyRows = story.map((p) => [
    `<span class="tag">${esc(W.campName(stageCamp(p.stage)))}</span>${esc(stageNameOf(p.stage))}`, `${markHtml(p.score)} <small class="dim">${Math.round(p.score * 100)}</small>`,
    `${p.rank}/${p.n}`, `Lv${p.set.lv} ${esc(abN(N, p.set.ab))}${p.set.it ? `・${esc(itN(N, p.set.it))}` : ''}・${esc(p.set.na)}<br>${p.set.mv.map((x) => mvTag(N, TN, x)).join(' ')}`,
  ]);
  const fac = m.builds.facility;
  const tiers = Object.entries(m.tiers);
  const html = `<h2 class="sx-hero">${sprite(id, 72)}<span>${esc(spName(id))}</span></h2>
<p>${(sp?.t ?? []).map(W.tp).join(' ')} <span class="tag grn">${esc(m.role.main)}</span>${m.role.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
 <a href="${esc(D.dexHref)}#m/${esc(id)}">ずかんで みる ▶</a> ・ <a href="#/calc/${esc(id)}">けいさんきで つかう ▶</a> ・ <a href="#/team/${esc(id)}">チームに いれる ▶</a></p>
${m.fin ? '' : `<div class="card"><p style="margin:0">しんかの とちゅう。さいごの すがた: ${m.finals.map((f) => monA(f)).join('・') || '—'}（しせつ むけの 型と ティアは さいごの すがたの ページに あります）</p></div>`}
<div class="grid">
<div class="card"><h3 style="margin-top:0">しゅぞくちの じゅんい</h3>
<div class="sx-bars">${STJ.map((n, k) => `<span>${n}</span><b class="s">${stat(k)}</b><span class="b" style="width:${Math.min(100, stat(k) / 1.6)}%"></span><span class="r">${rk[k]}い</span>`).join('')}
<span>ごうけい</span><b>${stat(6)}</b><span></span><span class="r">${rk[6]}い</span></div>
<p class="note" style="margin:6px 0 0">じゅんいは ${m.fin ? `最終進化 ${nn}` : `ぜんぶの 種族 ${nn}`} の なかで（1 が いちばん 上）。</p></div>
<div class="card"><h3 style="margin-top:0">すばやさ（Lv50）</h3><dl class="kv"><dt>さいそく</dt><dd>${m.speed.max} <small class="dim">（どりょくち 252・せいかく↑）</small></dd><dt>じゅんそく</dt><dd>${m.speed.fast} <small class="dim">（252・せいかく ふつう）</small></dd>
<dt>むふり</dt><dd>${m.speed.zero}</dd><dt>さいおそ</dt><dd>${m.speed.min} <small class="dim">（こたいち 0・せいかく↓）</small></dd></dl>
<p class="note" style="margin:0">じゅんそくどうしなら 最終進化の <b>${m.speed.outspeed}%</b> より はやい。</p></div>
<div class="card"><h3 style="margin-top:0">うける あいしょう</h3><dl class="sx-eff">${effRows}</dl>${abNotes ? `<ul class="note" style="margin:8px 0 0">${abNotes}</ul>` : ''}</div>
<div class="card"><h3 style="margin-top:0">こうげきの はんい</h3>
<p>タイプ いっち: ${off.stab.map((x) => `${tpId(TN, x.t)} ${x.best ? mvTag(N, TN, x.best) : '<span class="dim">わざなし</span>'}`).join(' ・ ')}</p>
<p>ばつぐんを とれる（${off.se.length}/18）: ${off.se.map((t) => tpId(TN, t)).join(' ') || '<span class="dim">なし</span>'}</p>
${off.resisted.length ? `<p>いまひとつ しか とれない: ${off.resisted.map((t) => tpId(TN, t)).join(' ')}</p>` : '<p class="dim">どの タイプにも いまひとつ いじょうが とれる</p>'}
<p class="note" style="margin:0">いりょく 50 いじょうの おぼえる わざ（レベル・わざマシン・タマゴ）で かぞえた。</p></div>
</div>
<div class="grid" style="margin-top:12px">
<div class="card"><h3 style="margin-top:0">いいところ ${calcBadge}</h3>${m.pros.length ? `<ul class="sx-pros">${m.pros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="dim">とくに めだつ ところは ない</p>'}</div>
<div class="card"><h3 style="margin-top:0">にがてな ところ ${calcBadge}</h3>${m.cons.length ? `<ul class="sx-cons">${m.cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="dim">とくに めだつ ところは ない</p>'}</div>
<div class="card"><h3 style="margin-top:0">手に はいる 時期</h3><dl class="kv"><dt>ミハテ</dt><dd>${firstTxt('mihate')}</dd><dt>体験版</dt><dd>${firstTxt('trial')}</dd></dl>
<p class="note" style="margin:0">いちばん はやく 手に はいる ステージ（やせい・もらう・こうかん・しんか）。くわしい ばしょは <a href="${esc(D.dexHref)}#m/${esc(id)}">ずかん</a>。</p></div>
</div>
<h3>ものがたりでの つよさ ${calcBadge}</h3>
${storyRows.length ? `<p class="note">その ステージの ボスたちと 1 たい 1 で くらべた 点（${markHtml(0.8)} とても つよい・${markHtml(0.65)} つよい・${markHtml(0.5)} ふつう・${markHtml(0.3)} にがて）と、その ころ 手に はいる なかでの じゅんい。型は その ころ おぼえる わざと 手に はいる もちものから えらんだ もの。</p>${W.table(['ステージ', '点', '*じゅんい', 'その ころの おすすめの 型'], storyRows)}` : '<p class="dim">ものがたりでは つかえない（手に はいらない）</p>'}
${m.fin ? `<h3>しせつ むけの 型 ${calcBadge}</h3>
<p class="note">きまりで つくった 型の 候補を、やかたの つよい あいて 40 ぴきと 1 たい 1 で たたかわせて くらべた（Lv50）。かちわりは ひきわけを はんぶんと して かぞえる。</p>
<div class="grid">${fac.map((f, i) => `<div class="card"><h4 style="margin-top:0">${i === 0 ? '★ いちばん よい 型' : `こうほ ${i + 1}`}：${esc(M.kinds[f.set.kind] ?? f.set.kind)}</h4>
<div class="party">${setBox(N, TN, id, f.set)}</div>${f.n ? `<p style="margin:6px 0 0">1 たい 1 の かちわり ${winText(f.w, f.n)}</p>` : '<p class="dim">シミュ まだ</p>'}</div>`).join('')}</div>
<h3>しせつの ティア ${calcBadge}</h3>
${tiers.length ? W.table(['ルール', 'ティア', '*かちわり', '95%の はば', '*しあい'], tiers.map(([r, t]) => [`<a href="#/ranks/tier-${r}">${esc(RSN[r] ?? r)}</a>`, tierHtml(t.tier), pct(t.wr), ciText(t.lo, t.hi), t.g])) + '<p class="note">3 たい 3 で でたらめに くんだ チームどうしを たくさん たたかわせ、この モンスターが いた チームの かちわり（S 60%〜・A 55%〜・B 50%〜・C 45%〜・D それより 下）。</p>' : '<p class="dim">ルールで だせない か シミュ まだ</p>'}
${rankedMonSection(D, N, TN, id)}
<h3>あいぼう（しせつ むけ） ${calcBadge}</h3>
${m.partners.length ? `<div class="grid">${m.partners.map((p) => `<div class="card">${monA(p.sp, 40)}<ul class="note" style="margin:6px 0 0">${p.why.map((w) => `<li>${esc(w)}</li>`).join('') || '<li>しせつで つよい</li>'}</ul></div>`).join('')}</div><p class="note">あいしょう（たがいの じゃくてんを うけあう）と しせつの かちわりで えらんだ。</p>` : '<p class="dim">—</p>'}` : ''}
<p class="note">この ページは ゲームの データから 自動で つくっています（バランスが かわると こうしんされます）。「けいさん」の ついた ところは きまりや シミュレーションの 目安です。</p>`;
  return html;
});
const RK_ROLE = { lead: '先発', sweeper: 'エース', wall: '受け', pivot: '交代', weather: '天候', breaker: '崩し' };
function rkMvTag(D, id) {
  const m = D.rankedSim?.names?.mv?.[id];
  return m ? `<span class="sx-mv" title="${esc(m[1])}"><i style="background:${tcol(m[1])}"></i>${esc(m[0])}</span>` : esc(id);
}
const rkAbN = (D, id) => D.rankedSim?.names?.ab?.[id] ?? id;
const rkItA = (D, id) => (D.rankedSim?.names?.it?.[id] ? W.itA(id) : esc(id));

function rankedSpeciesGuideBlock(D, rs, showMonLink) {
  const g = rs?.guide;
  if (!g) return '';
  const log = g.log;
  const splitLine = log
    ? `<p style="margin:0 0 6px;font-size:13px"><span class="tag gold">6万戦個別ログ（${log.games.toLocaleString()}選出）</span> 先発時勝率 <b>${log.leadWr}%</b><small class="dim">（${log.leadN.toLocaleString()}戦）</small> ／ 後発時勝率 <b>${log.backWr}%</b><small class="dim">（${log.backN.toLocaleString()}戦）</small> ／ 平均試合長 <b>${log.avgTurns}T</b>${showMonLink ? ` ／ <a href="#/mon/${esc(rs.id)}">個別ページで種族値・詳細を見る ▶</a>` : ''}</p>`
    : '';
  const setsTable = log?.sets?.length
    ? `<p style="margin:6px 0 4px"><b>型別実戦勝率（60,000 戦ログ集計）</b></p>${W.table(
        ['特性・もちもの・配分', '代表的な技構成', '*選出数', '*勝率'],
        log.sets.map((s) => [
          `${s.isBestWr ? '<span class="tag grn">★最高勝率</span>' : ''}<b>${esc(rkAbN(D, s.ab))}</b> ／ ${rkItA(D, s.it)} ／ <span class="tag">${esc(s.ev)}</span><small class="dim">(${esc(s.na)})</small>`,
          s.mv.map((m) => rkMvTag(D, m)).join(' '),
          `${s.n.toLocaleString()}戦`,
          `<b>${s.wr}%</b>`,
        ]),
      )}`
    : '';
  const pillList = (arr, cls) =>
    arr?.length
      ? arr.map((x) => `<span class="tag ${cls}">${monA(x.sp, 20)} <b>${x.wr}%</b><small class="dim">(${x.n})</small></span>`).join(' ')
      : '<span class="dim">—</span>';
  const muHtml = log
    ? `<dl class="kv" style="margin:8px 0 6px">
<dt>◎ 有利相手</dt><dd><div class="rk-mu">${pillList(log.bestVs, 'grn')}</div></dd>
<dt>▲ 苦手相手</dt><dd><div class="rk-mu">${pillList(log.worstVs, 'red')}</div></dd>
<dt>★ 最強相棒</dt><dd><div class="rk-mu">${pillList(log.bestAllies, 'gold')}</div></dd>
</dl>`
    : '';
  return `<div class="rk-box">
<p style="margin:0 0 4px"><b>環境解説（役割: ${esc(g.role)}）</b></p>
${g.mstarTrajectory ? `<p class="note" style="margin:0 0 6px">${esc(g.mstarTrajectory)}</p>` : ''}${splitLine}${setsTable}${muHtml}
<dl class="kv" style="margin:6px 0 0">
<dt>環境での強み</dt><dd>${W.rich(g.strength)}</dd>
${g.selectionGuide ? `<dt>選出・調整指針</dt><dd>${W.rich(g.selectionGuide)}</dd>` : ''}
<dt>定番・注目型</dt><dd>${W.rich(g.signatureSets)}</dd>
<dt>対面時の対策</dt><dd>${W.rich(g.counters)}</dd>
</dl>
</div>`;
}

function rankedMonSection(D, N, TN, id) {
  const rs = D.rankedSim?.species?.[id];
  if (!rs) return '';
  const meta = D.rankedSim.meta;
  const dec = rs.wins + rs.losses;
  const pctOf = (n) => `${Math.round((n / Math.max(1, rs.picked)) * 100)}%`;
  const items = rs.topItems.map(([it, n]) => `<span class="tag">${esc(itN(N, it))} ${pctOf(n)}</span>`).join(' ');
  const abs = rs.topAbilities.map(([ab, n]) => `<span class="tag">${esc(abN(N, ab))} ${pctOf(n)}</span>`).join(' ');
  const mvs = rs.topMoves.map(([mv, n]) => `${mvTag(N, TN, mv)}<small class="dim">${pctOf(n)}</small>`).join(' ');
  const parts = rs.partners?.length
    ? `<p style="margin:8px 0 0"><b>よく 組まれる 相棒（同時選出）:</b> ${rs.partners.map((p) => `${monA(p.sp, 24)} <small class="dim">(${p.picked}戦・勝率${p.wr.toFixed(1)}%)</small>`).join(' ／ ')}</p>`
    : '';
  const guideHtml = rankedSpeciesGuideBlock(D, rs, false);
  return `<h3>ランクバトル実戦データ（6→3・${meta.totalTeams.toLocaleString()}構築） ${calcBadge}</h3>
<div class="card">
<p style="margin:0 0 8px">${tierHtml(rs.tier)} <b>選出数 ${rs.rank}位</b> ／ 採用 <b>${rs.teams}/${meta.totalTeams.toLocaleString()}</b>構築（遭遇率 ${((rs.teams / meta.totalTeams) * 100).toFixed(1)}%） ／ 型バリエーション <b>${rs.sets}種</b> ／ <a href="#/g/ranked">全 ${meta.totalTeams.toLocaleString()} 構築データベース＆解説を見る ▶</a></p>
<dl class="kv">
<dt>実戦選出率</dt><dd><b>${rs.pickRate.toFixed(1)}%</b> <small class="dim">（${rs.picked.toLocaleString()} / ${rs.offered.toLocaleString()} 戦）</small></dd>
<dt>先発選出率</dt><dd><b>${rs.leadRate.toFixed(1)}%</b> <small class="dim">（先発 ${rs.leads.toLocaleString()} 回）</small></dd>
<dt>選出時勝率</dt><dd>${dec ? winText(rs.wins, dec) : '—'}</dd>
<dt>人気もちもの</dt><dd>${items || '—'}</dd>
<dt>人気とくせい</dt><dd>${abs || '—'}</dd>
<dt>人気わざ</dt><dd>${mvs || '—'}</dd>
</dl>${parts}${guideHtml}
<p class="note" style="margin:8px 0 0">現行 ${meta.totalTeams.toLocaleString()} 構築環境における AI4 大規模リーグ（全 ${meta.totalMatches.toLocaleString()} 試合・各構築 ${meta.matchesPerTeam} 戦）の実測統計。</p>
</div>`;
}

function rankedBuildCardsHtml(D) {
  const list = D.rankedSim?.buildGuides;
  if (!list?.length) return '';
  return `<div class="rk-cards"><p class="note" style="margin:10px 0 6px">▼ 各構築をクリックすると 6 体フルレシピ・個別選出率・最頻 3 体選出・PSRO 直接対決ログ・立ち回り＆対策が開きます。</p>${list
    .map((b, idx) => {
      const log = b.log;
      const memRateBySp = Object.fromEntries((log?.members ?? []).map((x) => [x.sp, x]));
      const recipeHtml = b.members
        .map((m) => {
          const mr = memRateBySp[m.sp];
          const statSub = mr
            ? `<span class="mv" style="color:var(--hd)">6万戦選出 <b>${mr.pickPct}%</b>（先発 ${mr.leadPct}%）・勝率 <b>${mr.wrPct}%</b></span>`
            : '';
          return `<div class="pm sx-pm">${sprite(m.sp, 40)}<div><b>${monA(m.sp, 0)}</b> <span class="tag">${esc(RK_ROLE[m.role] ?? m.role)}</span> ${rkItA(D, m.it)}
<span class="mv">${esc(rkAbN(D, m.ab))}・${esc(m.na)}・${esc(EVN[m.ev] ?? m.ev)}</span>
<span class="mv">${m.mv.map((mv) => rkMvTag(D, mv)).join(' ')}</span>${statSub}</div></div>`;
        })
        .join('');
      const triosHtml = log?.topTrios?.length
        ? `<ol style="margin:0 0 8px">${log.topTrios
            .map((t) => `<li>先発 ${monA(t.lead, 24)} → ${monA(t.back[0], 24)} ＋ ${monA(t.back[1], 24)} <span class="tag grn">${t.count}回・勝率 ${t.wr}%</span></li>`)
            .join('')}</ol>`
        : '';
      const hardOppHtml = log?.hardOpp?.length
        ? `<div class="rk-mu"><small class="dim">6万戦ログ苦手対面（5戦以上）:</small> ${log.hardOpp.map((o) => `<span class="tag red">${monA(o.sp, 20)} 勝率 ${o.wr}%<small class="dim">(${o.n}戦)</small></span>`).join(' ')}</div>`
        : '';
      return `<details id="build-${esc(b.teamId)}"${idx < 2 ? ' open' : ''}>
<summary><span class="rk-sum"><span>${idx + 1}. ${esc(b.archetype)}</span><span class="tag gold">${esc(b.badge)}</span><span class="tag">R${b.rating}・${b.w}勝${b.l}敗(${b.wr.toFixed(0)}%)</span><span class="rk-sp">${b.members.map((m) => sprite(m.sp, 26)).join('')}</span></span></summary>
<p class="note" style="margin:0 0 8px">${W.rich(b.mstarSummary)}${log ? ` ／ 勝時平均 <b>${log.winTurns}T</b>・敗時平均 <b>${log.loseTurns}T</b>` : ''}</p>
<p style="margin:0 0 4px"><b>6 体フルレシピ ＆ 60,000 戦個別選出ログ</b></p>
<div class="party" style="margin:0 0 10px">${recipeHtml}</div>
${triosHtml ? `<p style="margin:0 0 4px"><b>最頻 3 体選出パターン Top 3（100 戦ログ）</b></p>${triosHtml}` : ''}
<div class="rk-mu">${b.psroMatchups.good.map((x) => `<span class="tag grn">◎ ${W.rich(x)}</span>`).join(' ')}</div>
<div class="rk-mu">${b.psroMatchups.bad.map((x) => `<span class="tag red">▲ ${W.rich(x)}</span>`).join(' ')}</div>
${hardOppHtml}
<dl class="kv" style="margin:8px 0 8px">
<dt>強み・勝ち筋</dt><dd>${W.rich(b.strength)}</dd>
<dt>選出・立ち回り</dt><dd>${W.rich(b.howToPlay)}</dd>
<dt>主な対策・弱点</dt><dd>${W.rich(b.counters)}</dd>
</dl>
</details>`;
    })
    .join('')}</div>`;
}

function rankedSpeciesCardsHtml(D) {
  const spMap = D.rankedSim?.species;
  if (!spMap) return '';
  const list = Object.values(spMap).filter((s) => s.guide).sort((a, b) => a.rank - b.rank);
  if (!list.length) return '';
  const chips = `<div class="sx-chips" style="margin:10px 0 8px">${list
    .map((s) => `<a href="#/g/ranked" data-jump="spguide-${esc(s.id)}">${sprite(s.id, 24)}<span>#${s.rank} ${esc(spName(s.id))}</span></a>`)
    .join('')}</div>`;
  return `<div class="rk-cards"><p class="note" style="margin:10px 0 4px">▼ モンスター名をクリック（または下のカードを展開）すると、60,000 戦ログの型別勝率テーブル・実戦相性・選出＆カスタム調整指針が開きます。</p>${chips}${list
    .map(
      (s, idx) => `<details id="spguide-${esc(s.id)}"${idx === 0 ? ' open' : ''}>
<summary><span class="rk-sum">${tierHtml(s.tier)}<span>#${s.rank}</span>${sprite(s.id, 28)}<span>${esc(spName(s.id))}</span><span class="tag">${esc(s.guide.role)}</span><span class="rk-stat">採用 ${s.teams}構築・選出 ${s.pickRate.toFixed(1)}%・勝率 ${s.wr.toFixed(1)}%</span></span></summary>
${rankedSpeciesGuideBlock(D, s, true)}
</details>`,
    )
    .join('')}</div>`;
}
let stageNames = {};
const stageNameOf = (id) => stageNames[id] ?? ({ m0: 'じょしょう〜モトイ', m1: 'だい1まく', m2: 'ちゅうばん', m3: 'だい2まく', m4: 'だい3まく', m5: 'やまば', m6: 'しゅうしょう', m7: 'クリアご', t0: 'じょしょう', t1: 'だい1しょう', t2: 'だい2しょう', t3: 'だい3しょう' })[id] ?? id;

// ---------------------------------------------------------------- おすすめ  #/osusume/<mihate|trial|facility>
const bossName = (id) => { const t = W.I.tr[id]; return t ? `${t.cls} ${t.name}`.replace(/\{rival\}/g, 'ライバル').replace(/\{player\}/g, 'じぶん') : id; };
const bossA = (id) => `<a href="#/boss/${esc(id)}">${esc(bossName(id))}</a>`;
function whyHtml(text, bossTeams) {
  if (!text) return '<span class="dim">チームの バランス（じゃくてんを うめる）</span>';
  return text.split(',').map((x) => { const [b, i] = x.split('#'); const sp = bossTeams[b]?.[Number(i)]?.sp; return `${esc(bossName(b))}の ${sp ? esc(spName(sp)) : '?'}`; }).join('・') + ' に つよい';
}
R.osusume = (arg) => withData(['story', 'meta'], (St, Me) => {
  for (const s of St.stages) stageNames[s.id] = s.name;
  const tab = arg === 'facility' ? 'facility' : arg === 'trial' || arg === 'mihate' ? arg : W.camp;
  const seg = `<div class="seg" style="margin:0 0 12px">${[['mihate', 'ミハテ'], ['trial', '体験版'], ['facility', 'しせつ']].map(([k, n]) => `<a href="#/osusume/${k}"${k === tab ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
  const stale = St.sim.fresh ? '' : `<div class="card" style="border-color:var(--red)"><p style="margin:0">シミュレーションの 結果が いまの データより ふるい ため、かちわりは 目安です（npm run wiki:sim で こうしん）。</p></div>`;
  if (tab === 'facility') return `<h2>おすすめ（しせつ）</h2>${seg}${stale}${facilityHtml(Me)}`;
  const N = St.N, TN = St.TN;
  const bossTeams = Object.fromEntries(St.bosses.map((b) => [b.id, b.team]));
  const sts = St.stages.filter((s) => s.c === tab);
  const st0 = St.starters[tab];
  const chips = `<div class="sx-chips">${sts.map((s) => `<a href="#/osusume/${tab}#st-${s.id}" data-jump="st-${s.id}">${esc(s.name)} <small class="dim">Lv${s.level}</small></a>`).join('')}</div>`;
  const body = sts.map((s) => {
    const top = s.top.filter((m) => m.score > 0).slice(0, 8);
    const parties = s.parties.map((p) => {
      const simT = p.sim ? `<p style="margin:6px 0 0">この パーティーで ボスに いどむ シミュ: ${winText(p.sim.w, p.sim.n)}</p>
<details><summary>ボスごとの かちわり</summary>${W.table(['ボス', '*かち', '*のこり'], Object.entries(p.sim.per).map(([b, [w, n, left]]) => [bossA(b), `${pct(w / n)} <small class="dim">${w}/${n}</small>`, w ? (left / w).toFixed(1) + 'ひき' : '—']))}</details>` : '';
      return `<div class="card"><h4 style="margin-top:0">さいしょの 1ぴき: ${monA(p.starterSp, 28)} を えらんだ とき</h4>
<div class="party">${p.members.map((x, i) => setBox(N, TN, x, p.sets[i], `<span class="mv">${whyHtml(p.why[i]?.text, bossTeams)}</span>`)).join('')}</div>
<p class="note" style="margin:6px 0 0">わざで ばつぐんを とれる タイプ ${p.cover}/18${p.weak.length ? `・みんなが にがて: ${p.weak.map((t) => tpId(TN, t)).join(' ')}` : ''}</p>${simT}</div>`;
    }).join('');
    return `<section id="st-${s.id}"><h3>${esc(s.name)} <small class="dim">めやす Lv${s.level}・手に はいる ${s.avail}しゅ</small></h3>
${top.length ? `<div class="card"><h4 style="margin-top:0">この ころ つよい モンスター ${calcBadge}</h4><div class="sx-list">${top.map((m) => `<span>${markHtml(m.score)}${monA(m.sp)} <small class="dim">${esc(m.how)}</small></span>`).join('')}</div>
<p class="note" style="margin:6px 0 0">ボスの 1 ぴきずつと 1 たい 1 で くらべた 点。でんせつの モンスターは パーティーの おすすめ からは はずしています。</p></div>` : `<p class="dim">この ころは ボスが いない ので くらべて いません。</p>`}
${s.parties.length ? `<h4>おすすめ パーティー ${calcBadge}</h4><div class="grid">${parties}</div>` : ''}
${s.bosses.length ? `<p>ボスの たいさく: ${s.bosses.map(bossA).join('・')}</p>` : ''}</section>`;
  }).join('');
  return `<h2>おすすめ モンスターと パーティー（${W.campName(tab)}）</h2>${seg}${stale}
<div class="card"><p>ステージごとに、その ころ 手に はいる モンスターを その ころの レベル・わざ・もちもので ボスたちと くらべ、つよい 子と、じゃくてんが かさならない 6 ぴきを えらびました ${calcBadge}。 パーティーは さいしょに えらぶ 1 ぴきごと（ライバルの てもちが かわる ため）。
「シミュ」は この パーティーで ボスに ${St.sim.settings.BOSS_N} かいずつ いどんだ ときの かちわり（むずかしさ「しんげき」の AI・かいふくの くすりを すこし つかう）です。</p>
<p class="note" style="margin:0">レベルは ふつうに すすめた ときの めやす。わざは レベルで おぼえる ものと その ころ 手に はいる わざマシンから えらんでいます。</p></div>${chips}${body}`;
});
function facilityHtml(Me) {
  const N = Me.N, TN = Me.TN;
  const rs = ['mihate', 'open', 'standard', 'ubers'];
  return `<div class="card"><p>しせつ（Lv50・3 たい 3 の シングル）の おすすめ チーム ${calcBadge}: ルールで だせる モンスターの 「いちばん よい 型」を つかって、でたらめに くんだ 3 たい 3 を ${Me.sim.settings.META_N.toLocaleString()} かい たたかわせ、つよい モンスターと あいしょうの よい 3 びきを えらび、でたらめに くんだ あいての チームと ${Me.sim.settings.TEAM_N} かい たたかわせた かちわりです（あいては よわい チームも まざる ので かちわりは たかめに でます）。 おなじ もちものは 2 つ もてない ルールに あわせています。</p>
<p class="note" style="margin:0">ダブルと レンタルバトルの チームは のせて いません（レンタルは <a href="#/ranks/tier-factory">やかたの 型の ティア</a> を みてね）。</p></div>
<div class="sx-chips">${rs.map((r) => `<a href="#/osusume/facility#fac-${r}" data-jump="fac-${r}">${esc(Me.rsName[r])}</a>`).join('')}</div>
${rs.map((r) => {
    const ts = Me.teams[r] ?? [];
    const top = Me.tiers[r].rows.slice(0, 10);
    return `<section id="fac-${r}"><h3>${esc(Me.rsName[r])} <small class="dim">だせる ${Me.rules.find((x) => x.id === r)?.n ?? '?'}しゅ</small></h3>
<div class="card"><h4 style="margin-top:0">つよい モンスター（かちわり 上位）</h4><div class="sx-list">${top.map((t) => `<span>${tierHtml(t.tier)}${monA(t.sp)} <small class="dim">${pct(t.wr)}</small></span>`).join('')}</div>
<p class="note" style="margin:6px 0 0"><a href="#/ranks/tier-${r}">ティアひょう ぜんぶ ▶</a></p></div>
${ts.length ? `<div class="grid">${ts.slice(0, 4).map((t, i) => `<div class="card"><h4 style="margin-top:0">チーム ${i + 1}: ${winText(t.w, t.n)}</h4><div class="party">${t.members.map((x, k) => setBox(N, TN, x, t.sets[k])).join('')}</div>
<p class="note" style="margin:6px 0 0"><a href="#/team/${t.members.map(esc).join('.')}">チームの くみたてで みる ▶</a></p></div>`).join('')}</div>` : '<p class="dim">シミュ まだ</p>'}</section>`;
  }).join('')}`;
}

// ---------------------------------------------------------------- ボスの たいさく  #/boss/<id>
R.boss = (id) => withData(['story'], (St) => {
  for (const s of St.stages) stageNames[s.id] = s.name;
  if (!id) return bossIndex(St);
  const b = St.bosses.find((x) => x.id === id);
  const t = W.I.tr[id];
  if (!b) return `<h2>${esc(bossName(id))}</h2><p>この トレーナーの たいさくは ありません（ボスでは ない か、ものがたりの ながれに いない）。 ${t ? W.trA(id) : ''}</p>`;
  const N = St.N, TN = St.TN;
  const team = b.team;
  const thr = b.threat;
  const notes = thr.notes.map((n) => { const [i, k, ms] = n.split(':'); const sp = team[Number(i)].sp; return `<li>${esc(spName(sp))}は ${k === 'setup' ? 'つみわざ' : 'じょうたいいじょうの わざ'}（${ms.split(',').map((x) => mvTag(N, TN, x)).join(' ')}）を つかう${k === 'setup' ? '。つまれる まえに たおすか、こうげきを さげる・リセットする わざで たいおう' : '。きかない タイプや とくせい、かいふくの どうぐを よういする'}</li>`; }).join('');
  const teamBox = `<div class="party">${team.map((m, i) => setBox(N, TN, m.sp, { lv: m.level, ab: m.ability, it: m.item, na: '', mv: m.moves },
    `<span class="mv">すばやさ ${m.spe}${i === thr.biggest ? ' <span class="tag red">いちばんの きょうい</span>' : ''}${i === thr.fastest ? ' <span class="tag gold">いちばん はやい</span>' : ''}</span>`)).join('')}</div>`;
  const counters = b.counters.map((c, i) => [i + 1, monA(c.sp), `${markHtml(c.score)} <small class="dim">${Math.round(c.score * 100)}</small>`,
    `<div class="party">${c.vs.map((v) => `<span title="${esc(spName(team[v.mon].sp))}: ${v.tA}かいで たおせる / ${v.tB}かいで たおされる">${sprite(team[v.mon].sp, 24)}${markHtml(v.score)}</span>`).join('')}</div>`, `<small>${esc(c.how)}</small>`]);
  const perMon = b.perMon.map((p) => [`${sprite(team[p.mon].sp, 28)}${esc(spName(team[p.mon].sp))}`, p.best.map((x) => `${monA(x.sp, 24)} ${markHtml(x.score)}${x.move ? ` <small class="dim">${esc(mvN(N, x.move))}</small>` : ''}`).join('<br>')]);
  const sims = b.sims.map((s) => [`${monA(s.starterSp, 24)}`, `<div class="party">${s.members.map((x) => sprite(x, 28)).join('')}</div>`, winText(s.w, s.n), s.w ? (s.left / s.w).toFixed(1) + 'ひき' : '—']);
  return `<h2>${esc(bossName(id))} の たいさく</h2>
<p><span class="tag">${esc(W.campName(stageCamp(b.stage)))}</span><span class="tag">${esc(stageNameOf(b.stage))}</span>${b.double ? '<span class="tag">ダブルバトル</span>' : ''}${b.tag ? '<span class="tag">タッグ</span>' : ''} ${t ? `<a href="#/tr/${esc(id)}">トレーナーの ページ ▶</a>` : ''}</p>
<div class="card"><dl class="kv"><dt>めやすの レベル</dt><dd><b>Lv${b.level}</b> <small class="dim">（${b.source === 'balance' ? 'ふつうに すすめた ときの てもちの へいきん' : 'あいての いちばん 上の レベル −3'}）</small></dd>
<dt>いちばんの きょうい</dt><dd>${monA(team[thr.biggest].sp)} <small class="dim">（つよい みかた 15 ひきに たいして いちばん つよい）</small></dd>
<dt>いちばん はやい</dt><dd>${monA(team[thr.fastest].sp)} すばやさ ${team[thr.fastest].spe}</dd></dl>${notes ? `<ul style="margin:0">${notes}</ul>` : ''}</div>
<h3>あいての てもち</h3>${teamBox}
<p class="note">むずかしさ「しんげき」の ときの てもち${b.badges ? `（あかし ${b.badges}こ の とき）` : ''}。すばやさは じっさいの のうりょくち。</p>
<h3>つよい みかた ${calcBadge}</h3>
<p class="note">この ころ 手に はいる モンスターを Lv${b.level} に して、あいての 1 ぴきずつと 1 たい 1 で くらべた 点（エースは おもく）。アイコンに ゆびを のせると なんかいで たおせるか でます。</p>
${W.table(['#', 'みかた', '点', 'あいて ごと', '手に いれかた'], counters)}
<h3>1 ぴきずつの こたえ</h3>${W.table(['あいて', 'つよい みかた（わざ）'], perMon)}
${sims.length ? `<h3>おすすめ パーティーで いどむと ${calcBadge}</h3>${W.table(['さいしょの 1ぴき', 'パーティー', 'かちわり', '*のこり'], sims)}
<p class="note">「おすすめ」の パーティー（Lv${b.level}）で ${St.sim.settings.BOSS_N} かい たたかわせた シミュ。みかたは かしこい AI、くすりを すこし つかう。のこりは かった ときに たっている みかたの かず。</p>` : ''}
<p class="note"><a href="#/osusume/${stageCamp(b.stage)}#st-${b.stage}">${esc(stageNameOf(b.stage))} の おすすめ ▶</a></p>`;
});
function bossIndex(St) {
  const by = {};
  for (const b of St.bosses) (by[b.stage] ??= []).push(b);
  return `<h2>ボスの たいさく</h2>${camps.map((c) => `<h3>${W.campName(c)}</h3>${St.stages.filter((s) => s.c === c && by[s.id]).map((s) => `<details><summary>${esc(s.name)} <small class="dim">（${by[s.id].length}）</small></summary>${W.table(['ボス', '*めやす Lv', 'てもち'], by[s.id].map((b) => [bossA(b.id), b.level, b.team.map((m) => sprite(m.sp, 24)).join('')]))}</details>`).join('')}`).join('')}`;
}

// ---------------------------------------------------------------- ランキング  #/ranks  #/ranks/tier-<rs>
const rk = { sort: 'bst', dir: -1, q: '', type: '', fin: true, role: '' };
const COLS = [
  ['name', 'モンスター'], ['types', 'タイプ'], ['bst', '*ごうけい'], ['h', '*H'], ['a', '*A'], ['b', '*B'], ['c', '*C'], ['d', '*D'], ['s', '*S'], ['role', 'やくわり'],
  ['open', '*かざしるべ'], ['mihate', '*ミハテ'], ['standard', '*いっぱん'], ['ubers', '*てんかい'], ['duel', '*1たい1'], ['story', '*ものがたり'], ['first', '*手に はいる'],
];
const STAGE_ORDER = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'];
function rowVal(r, k) {
  switch (k) {
    case 'name': return spName(r.id);
    case 'types': return r.types.join();
    case 'bst': return r.bst;
    case 'h': case 'a': case 'b': case 'c': case 'd': case 's': return r.base['habcds'.indexOf(k)];
    case 'role': return r.role;
    case 'duel': return r.duel ?? -1;
    case 'story': return r.story.mihate ? -(r.story.mihate[1] / r.story.mihate[2]) : -9;
    case 'first': return r.first.mihate ? -STAGE_ORDER.indexOf(r.first.mihate) : -99;
    default: return r.tiers[k]?.[1] ?? -1;
  }
}
function rankRows(Me) {
  const q = rk.q.trim();
  const rows = Me.rows.filter((r) => (!rk.fin || r.fin) && (!rk.type || r.types.includes(rk.type)) && (!rk.role || r.role === rk.role) && (!q || spName(r.id).includes(q)));
  rows.sort((a, b) => { const x = rowVal(a, rk.sort), y = rowVal(b, rk.sort); return (typeof x === 'string' ? x.localeCompare(y, 'ja') : x - y) * rk.dir; });
  return rows.map((r) => `<tr><td>${monA(r.id, 28)}</td><td class="nw">${r.types.map((t) => tpId(Me.TN, t)).join('')}</td><td class="s">${r.bst}</td>${r.base.map((v) => `<td class="s">${v}</td>`).join('')}<td><small>${esc(r.role)}</small></td>
${['open', 'mihate', 'standard', 'ubers'].map((k) => `<td class="s">${r.tiers[k] ? `${tierHtml(r.tiers[k][0])} <small class="dim">${pct(r.tiers[k][1])}</small>` : '<span class="dim">—</span>'}</td>`).join('')}
<td class="s">${r.duel != null ? pct(r.duel) : '—'}</td><td class="s">${r.story.mihate ? `<small>${esc(stageNameOf(r.story.mihate[0]))}</small> ${r.story.mihate[1]}/${r.story.mihate[2]}` : '—'}</td><td class="s"><small>${r.first.mihate ? esc(stageNameOf(r.first.mihate)) : '—'}</small></td></tr>`).join('');
}
R.ranks = (arg) => withData(['meta'], (Me) => {
  if (S.story?.d) for (const s of S.story.d.stages) stageNames[s.id] = s.name; else load('story');
  const tierRs = arg?.startsWith('tier-') ? arg.slice(5) : null;
  const hasRanked = !!W.D.rankedSim?.tierRows?.length;
  const rm = W.D.rankedSim?.meta;
  const rLabel = rm ? `${rm.totalTeams.toLocaleString()}構築` : '1,200構築';
  const rMatches = rm ? `${rm.totalMatches.toLocaleString()}戦` : '60,000戦';
  const seg = `<div class="seg" style="margin:0 0 12px"><a href="#/ranks"${!tierRs ? ' aria-current="page"' : ''}>ひょう</a>${hasRanked ? `<a href="#/ranks/tier-ranked"${tierRs === 'ranked' ? ' aria-current="page"' : ''}>ランク6→3（${rLabel}）</a>` : ''}${['mihate', 'open', 'standard', 'ubers', 'factory'].map((r) => `<a href="#/ranks/tier-${r}"${r === tierRs ? ' aria-current="page"' : ''}>${esc(Me.rsName[r])}</a>`).join('')}</div>`;
  const stale = Me.sim.fresh ? '' : '<p class="note" style="color:var(--red)">シミュレーションの 結果が いまの データより ふるい（目安）。</p>';
  if (tierRs === 'ranked' && hasRanked) return `<h2>ティアひょう（ランク6→3・${rLabel} ${rMatches}）</h2>${seg}${rankedTierHtmlFull(W.D.rankedSim, Me.N)}`;
  if (tierRs) return `<h2>ティアひょう（${esc(Me.rsName[tierRs])}）</h2>${seg}${stale}${tierHtmlFull(Me, tierRs)}`;
  queueMicrotask(bindRanks);
  const roles = [...new Set(Me.rows.map((r) => r.role))].sort();
  return `<h2>ランキング</h2>${seg}${stale}
<div class="card"><p style="margin:0">みだしを おすと ならびかえ。 ティア（S〜D）と かちわりは しせつの シミュ ${calcBadge}（Lv50・3 たい 3）。 「1たい1」は いちばん よい 型で やかたの つよい あいて 40 ぴきと たたかった かちわり。 「ものがたり」は ミハテで いちばん じゅんいが 上だった ステージと じゅんい。${hasRanked ? ` ／ <a href="#/ranks/tier-ranked">ランク6→3（${rLabel}・${rMatches}）ティア表 ▶</a> ・ <a href="#/g/ranked">環境データベース ▶</a>` : ''}</p></div>
<div class="sx-filters"><input type="search" id="rkq" placeholder="なまえで しぼる" value="${esc(rk.q)}" aria-label="なまえで しぼる">
<select id="rkt" aria-label="タイプ"><option value="">タイプ ぜんぶ</option>${Object.entries(Me.TN).map(([t, n]) => `<option value="${t}"${t === rk.type ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
<select id="rkr" aria-label="やくわり"><option value="">やくわり ぜんぶ</option>${roles.map((r) => `<option${r === rk.role ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>
<label><input type="checkbox" id="rkf"${rk.fin ? ' checked' : ''}> さいごの すがただけ</label></div>
<div class="scroll"><table id="rktab"><thead><tr>${COLS.map(([k, h]) => `<th class="sx-sort${h.startsWith('*') ? ' s' : ''}" data-k="${k}"${rk.sort === k ? ` aria-sort="${rk.dir < 0 ? 'descending' : 'ascending'}"` : ''} tabindex="0">${esc(h.replace(/^\*/, ''))}${rk.sort === k ? (rk.dir < 0 ? '▼' : '▲') : ''}</th>`).join('')}</tr></thead><tbody>${rankRows(Me)}</tbody></table></div>`;
});
function rankedTierHtmlFull(RS, N) {
  const by = { S: [], A: [], B: [], C: [], D: [] };
  for (const x of RS.tierRows) by[x.tier].push(x);
  const m = RS.meta;
  return `<div class="card"><p style="margin:0">現行 <b>${m.totalTeams.toLocaleString()} 構築</b>・AI4 大規模リーグ（全 <b>${m.totalMatches.toLocaleString()} 試合</b>／各構築 ${m.matchesPerTeam} 戦／延べ ${m.totalPicks.toLocaleString()} 体選出）で 300 戦以上実戦選出された ${RS.tierRows.length} 種の選出時勝率ティア表 ${calcBadge}。 S 56%〜・A 52%〜・B 48%〜・C 44%〜・D 44%未満。 アイコンにカーソルを合わせると選出率・先発率・最多持ち物が確認できます。 <a href="#/g/ranked">相性表・人気型・最強構築の詳細データを見る ▶</a></p></div>
<div class="sx-tiers">${Object.entries(by).map(([t, xs]) => `${tierHtml(t)}<div>${xs.map((x) => `<a class="sx-tm" href="#/mon/${esc(x.sp)}" title="${esc(spName(x.sp))} 選出勝率${x.wr.toFixed(1)}%（${x.picked.toLocaleString()}選出 / 採用${x.teams}構築 / 選出率${x.pickRate.toFixed(1)}% / 先発率${x.leadRate.toFixed(1)}% / 型${x.sets}種${x.topItem ? ` / 最多:${itN(N, x.topItem)}` : ''}）">${sprite(x.sp, 40)}<span>${esc(spName(x.sp))}</span><small class="dim">${x.wr.toFixed(1)}%</small></a>`).join('') || '<span class="dim">—</span>'}</div>`).join('')}</div>`;
}
function bindRanks() {
  const tab = document.getElementById('rktab'); if (!tab) return;
  const Me = S.meta.d;
  const redraw = () => { tab.tBodies[0].innerHTML = rankRows(Me); for (const th of tab.tHead.rows[0].cells) { const on = th.dataset.k === rk.sort; th.toggleAttribute('aria-sort', on); if (on) th.setAttribute('aria-sort', rk.dir < 0 ? 'descending' : 'ascending'); th.textContent = th.textContent.replace(/[▼▲]$/, '') + (on ? (rk.dir < 0 ? '▼' : '▲') : ''); } };
  const sortBy = (k) => { if (rk.sort === k) rk.dir = -rk.dir; else { rk.sort = k; rk.dir = k === 'name' || k === 'types' || k === 'role' ? 1 : -1; } redraw(); };
  tab.tHead.addEventListener('click', (e) => { const th = e.target.closest('th[data-k]'); if (th) sortBy(th.dataset.k); });
  tab.tHead.addEventListener('keydown', (e) => { const th = e.target.closest('th[data-k]'); if (th && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sortBy(th.dataset.k); } });
  document.getElementById('rkq').addEventListener('input', (e) => { rk.q = e.target.value; redraw(); });
  document.getElementById('rkt').addEventListener('change', (e) => { rk.type = e.target.value; redraw(); });
  document.getElementById('rkr').addEventListener('change', (e) => { rk.role = e.target.value; redraw(); });
  document.getElementById('rkf').addEventListener('change', (e) => { rk.fin = e.target.checked; redraw(); });
}
function tierHtmlFull(Me, r) {
  const T = Me.tiers[r];
  if (!T?.rows.length) return '<p class="dim">シミュ まだ</p>';
  const by = { S: [], A: [], B: [], C: [], D: [] };
  for (const x of T.rows) by[x.tier].push(x);
  const avgW = T.rows.reduce((a, x) => a + (x.hi - x.lo), 0) / T.rows.length;
  const fset = (x) => (x.set != null ? Me.factory[x.set] : null);
  return `<div class="card"><p style="margin:0">${r === 'factory' ? 'レンタルバトル（やかたの 型を でたらめに かりる）で、その 型が いた チームの かちわり。' : 'その ルールで だせる モンスターの「いちばん よい 型」で でたらめに くんだ 3 たい 3 の、その モンスターが いた チームの かちわり。'}
 ぜんぶで ${T.n.toLocaleString()} しあい・1 ぴき あたり だいたい ${Math.round((T.n * 6) / T.rows.length)} しあい・かちわりの ぶれ（95%）は ±${Math.round((avgW / 2) * 100)}% くらい ${calcBadge}。 S 60%〜・A 55%〜・B 50%〜・C 45%〜・D それより 下。</p></div>
<div class="sx-tiers">${Object.entries(by).map(([t, xs]) => `${tierHtml(t)}<div>${xs.map((x) => { const f = fset(x); return `<a class="sx-tm" href="#/mon/${esc(x.sp)}" title="${esc(spName(x.sp))} ${pct(x.wr)}（${ciText(x.lo, x.hi)}）${f ? ` ${itN(Me.N, f.it)}・${f.mv.map((m) => mvN(Me.N, m)).join('・')}` : ''}">${sprite(x.sp, 40)}<span>${esc(spName(x.sp))}</span><small class="dim">${pct(x.wr)}</small></a>`; }).join('') || '<span class="dim">—</span>'}</div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- けいさんき（tools.js を はじめて つかう ときに よむ）
let toolsMod = null, toolsErr = null;
function tools(name) {
  return (arg) => {
    if (toolsMod) return toolsMod.page(name, arg);
    if (toolsErr) return '<p>けいさんきを よみこめなかった</p>';
    import('./tools.js').then((m) => { toolsMod = m; m.init(W, { withData, peek: (n) => (load(n), S[n].d) }); })
      .catch((e) => { toolsErr = e; console.error(e); }).finally(() => { if (['calc', 'matchup', 'team'].includes(location.hash.replace(/^#\/?/, '').split('/')[0])) W.route(); });
    return '<p class="dim">よみこみちゅう…</p>';
  };
}
R.calc = tools('calc');
R.matchup = tools('matchup');
R.team = tools('team');

// ---------------------------------------------------------------- ナビ・トレーナーの ページ・つなぎ
const at = W.NAV.findIndex((n) => n[0] === 'trials');
W.NAV.splice(at + 1, 0, ['osusume', 'おすすめ'], ['ranks', 'ランキング'], ['calc', 'けいさんき']);
// トレーナーの ページ: 手書きの「たたかいかた」の となりに けいさんの たいさく（めやすの レベル・つよい みかた・シミュ）
W.EXT.trBoss = (id) => {
  const St = load('story');
  if (S.story.e) return '';
  if (!St) return '<div class="card"><p class="dim" style="margin:0">けいさんの たいさくを よみこみちゅう…</p></div>';
  const b = St.bosses.find((x) => x.id === id);
  if (!b) return '';
  const sims = b.sims.map((x) => `${monA(x.starterSp, 24)}を えらんだ とき ${winText(x.w, x.n)}`).join('<br>');
  return `<div class="card"><h3 style="margin-top:0">けいさんの たいさく ${calcBadge}</h3><dl class="kv"><dt>めやすの レベル</dt><dd>Lv${b.level}</dd>
<dt>いちばんの きょうい</dt><dd>${monA(b.team[b.threat.biggest].sp)}</dd>
<dt>つよい みかた</dt><dd><div class="sx-list">${b.counters.slice(0, 5).map((c) => `<span>${markHtml(c.score)}${monA(c.sp)}</span>`).join('')}</div></dd>
${sims ? `<dt>おすすめ パーティーの かちわり</dt><dd>${sims}</dd>` : ''}</dl>
<p style="margin:0"><a href="#/boss/${esc(id)}">くわしい たいさく（1 ぴきずつの こたえ・あいての わざ） ▶</a></p></div>`;
};
W.EXT.guideSecExtra = (gid, s) => {
  if (gid !== 'ranked' || !W.D) return '';
  if (s.id === 'build_guides') return rankedBuildCardsHtml(W.D);
  if (s.id === 'species_guides') return rankedSpeciesCardsHtml(W.D);
  return '';
};
document.addEventListener('click', (e) => {
  const j = e.target.closest('[data-jump]');
  if (!j) return;
  const el = document.getElementById(j.dataset.jump);
  if (el && el.tagName === 'DETAILS') el.open = true;
});
if (W.D) W.route();

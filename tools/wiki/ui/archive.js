// こうりゃく ずかんの「おんがく（サウンドトラック）」「キャラクターいちらん」「ストーリーしょうさい」。
// index.html の window.WIKI に ページと プレイヤーを たす（vite.config.ts の wiki/ui/** で 先読みから はずす）。
const W = window.WIKI;
const { R, I, esc, rich, sprite, mon, mapA, trA, itA, badgeA, tp, table, paras, campName, campSeg } = W;

const STYLE = `<style id="ar-style">
.ar-px{image-rendering:pixelated;display:block}
.ar-filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}
.ar-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.ar-chips a,.ar-chips button{border:2px solid var(--line);border-radius:10px;padding:4px 10px;text-decoration:none;background:var(--card);color:var(--ink);cursor:pointer;min-height:36px;display:inline-flex;align-items:center;gap:6px;font-size:14px}
.ar-chips button[aria-pressed=true]{background:var(--blue);color:#fff;border-color:var(--blue)}
.ar-char-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,265px),1fr));gap:10px;margin:0 0 18px}
.ar-char-card{display:flex;gap:12px;align-items:center;background:var(--card);border:2px solid var(--line);border-radius:14px;padding:10px 12px;text-decoration:none;color:var(--ink);transition:border-color .15s}
.ar-char-card:hover{border-color:var(--hd)}
.ar-ava{width:68px;height:68px;flex:none;border-radius:12px;background:var(--bg);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ar-ava img.ar-face{width:68px;height:68px;object-fit:contain}
.ar-ava img.ar-tr{max-width:64px;max-height:64px;object-fit:contain}
.ar-char-meta{min-width:0;flex:1}
.ar-char-meta b{display:block;font-size:15px;color:var(--hd);line-height:1.3}
.ar-char-meta .ar-role{display:block;font-size:12px;color:var(--sub);margin:2px 0 4px}
.ar-char-meta small{display:block;font-size:12px;color:var(--ink);line-height:1.45}
.ar-hero{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
.ar-visuals{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}
.ar-facebox{width:104px;height:104px;border-radius:14px;background:var(--bg);border:2px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ar-facebox img{width:96px;height:96px}
.ar-trbox{height:104px;min-width:68px;padding:4px 8px;border-radius:14px;background:var(--bg);border:1px solid var(--line);display:flex;align-items:center;justify-content:center}
.ar-trbox img{max-height:96px;max-width:88px;object-fit:contain}
.ar-walk{width:32px;height:48px;display:inline-block;background-repeat:no-repeat;background-size:384px 48px;background-position:0 0;image-rendering:pixelated;flex:none}
.ar-walk-2x{width:64px;height:96px;background-size:768px 96px}
.ar-quote{border-left:4px solid var(--acc);background:var(--bg);padding:8px 12px;border-radius:0 10px 10px 0;margin:8px 0 10px;font-weight:700}
.ar-quote small{display:block;color:var(--sub);font-weight:500;margin-top:2px}
.ar-exprs{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}
.ar-expr{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px;border-radius:10px;border:2px solid var(--line);background:var(--bg);cursor:pointer;min-width:74px;color:var(--ink)}
.ar-expr[aria-pressed=true]{border-color:var(--blue);background:var(--blue2)}
.ar-expr img{width:56px;height:56px}
.ar-expr span{font-size:12px}
.ar-mchip{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 4px;border:1px solid var(--line);border-radius:999px;background:var(--bg);text-decoration:none;color:var(--ink);font-size:13px;margin:0 6px 6px 0}
.ar-mchip img{width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--card)}
/* ストーリー */
.ar-tl{position:relative;padding-left:20px;border-left:3px solid var(--line);margin:8px 0 16px}
.ar-tl-item{position:relative;margin:0 0 12px;padding:10px 14px;background:var(--card);border:1px solid var(--line);border-radius:12px}
.ar-tl-item::before{content:"";position:absolute;left:-28px;top:16px;width:12px;height:12px;border-radius:50%;background:var(--acc);border:2px solid var(--bg)}
.ar-tl-when{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:6px;background:var(--blue2);margin-bottom:4px}
.ar-song{font:400 18px/1.9 "DotGothic16",monospace;background:var(--bg);padding:12px 16px;border-radius:12px;border:1px solid var(--line);margin:8px 0}
.ar-ev{border-left:4px solid var(--hd);padding:4px 0 4px 12px;margin:12px 0}
.ar-ev h4{margin:0 0 6px;font-size:16px;color:var(--hd)}
/* サウンドトラック */
.ar-trk{display:flex;gap:12px;align-items:flex-start;background:var(--card);border:2px solid var(--line);border-radius:14px;padding:11px 14px;margin:0 0 10px}
.ar-trk.playing{border-color:var(--blue);background:light-dark(#eef3ff,#232b4d)}
.ar-play{flex:none;width:44px;height:44px;border-radius:50%;border:2px solid var(--blue);background:var(--blue);color:#fff;font-size:18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.ar-play.alt{background:var(--card);color:var(--hd);border-color:var(--line);width:auto;border-radius:10px;padding:0 10px;font-size:13px;height:34px}
.ar-play-mini{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--hd);font-size:12px;cursor:pointer;vertical-align:middle;margin:0 4px 2px 0;min-height:28px}
.ar-play-mini:hover{border-color:var(--blue);background:var(--blue2)}
.ar-trk-body{flex:1;min-width:0}
.ar-trk-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px}
.ar-trk-head b{font-size:16px}
.ar-trk-meta{font-size:12px;color:var(--sub);margin:4px 0 0;line-height:1.6}
/* 画面下の プレイヤーバー */
#ar-player{position:fixed;left:0;right:0;bottom:0;z-index:20;background:var(--card);border-top:2px solid var(--blue);box-shadow:0 -4px 16px rgba(0,0,0,.18);padding:8px 14px;display:none}
#ar-player.on{display:block}
body.ar-has-player{padding-bottom:96px}
.ar-pl-wrap{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.ar-pl-ctrl{display:flex;gap:6px;align-items:center}
.ar-pl-ctrl button{height:38px;min-width:38px;padding:0 10px;border-radius:10px;border:2px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer;font-weight:700}
.ar-pl-ctrl button.pri{background:var(--blue);border-color:var(--blue);color:#fff}
.ar-pl-ctrl button[aria-pressed=true]{background:var(--blue2);border-color:var(--blue);color:var(--hd)}
.ar-pl-info{flex:1 1 200px;min-width:0}
.ar-pl-title{font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar-pl-sub{font-size:12px;color:var(--sub);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ar-seek-wrap{position:relative;flex:2 1 240px;display:flex;align-items:center;gap:8px}
.ar-seek-box{position:relative;flex:1;height:20px;display:flex;align-items:center}
.ar-loop-band{position:absolute;height:6px;border-radius:4px;background:var(--acc);opacity:.45;pointer-events:none}
.ar-seek-box input[type=range]{position:relative;width:100%;margin:0;accent-color:var(--blue);cursor:pointer}
.ar-time{font:12px monospace;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.ar-vol{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--sub)}
.ar-vol input{width:76px;accent-color:var(--blue)}
@media(max-width:640px){.ar-vol{display:none}.ar-facebox{width:84px;height:84px}.ar-facebox img{width:76px;height:76px}}
</style>`;

if (!document.getElementById('ar-style')) document.head.insertAdjacentHTML('beforeend', STYLE);

const asset = (rel) => `${W.D?.assetBase ?? '../'}${rel}`;
const faceUrl = (f) => asset(`sprites/faces/${f}.png`);
const trainerUrl = (id) => asset(`sprites/trainers/${id}.png`);
const charWalkUrl = (id) => asset(`sprites/field/chars/${id}.png`);
const audioUrl = (t) => asset(`audio/${t.kind === 'amb' ? 'amb' : 'bgm'}/${t.id}.m4a`);

const CAT_NAME = {
  title: 'タイトル',
  town: 'まち・いえ',
  field: 'みち・ばしょ',
  dungeon: 'ダンジョン・しれん',
  battle: 'たたかい',
  event: 'できごと・エンディング',
  night: 'よるアレンジ',
  amb: 'かんきょうおん',
};

const fmtSec = (s) => {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
};

// ==================================================================== サウンドトラック プレイヤー（Web Audio シームレスループ）
const PL = {
  ctx: null,
  gain: null,
  src: null,
  cache: new Map(),
  track: null,
  buffer: null,
  playing: false,
  loading: false,
  loop: true,
  vol: 0.75,
  t0: 0,
  offset: 0,
  req: 0,
  raf: 0,
  list: [],
  err: null,
};

function ensureAudio() {
  if (!PL.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    PL.ctx = new AC();
    PL.gain = PL.ctx.createGain();
    PL.gain.gain.value = PL.vol;
    PL.gain.connect(PL.ctx.destination);
  }
  if (PL.ctx.state === 'suspended') PL.ctx.resume().catch(() => {});
}

function stopSource() {
  if (PL.src) {
    PL.src.onended = null;
    try { PL.src.stop(); } catch {}
    try { PL.src.disconnect(); } catch {}
    PL.src = null;
  }
}

function currentPos() {
  if (!PL.buffer) return 0;
  if (!PL.playing || !PL.ctx) return PL.offset;
  const raw = PL.offset + (PL.ctx.currentTime - PL.t0);
  const ls = PL.track?.loopStart ?? 0;
  const le = Math.min(PL.track?.loopEnd || PL.buffer.duration, PL.buffer.duration);
  if (PL.loop && le > ls + 0.5 && raw >= le) {
    return ls + ((raw - ls) % (le - ls));
  }
  return Math.min(raw, PL.buffer.duration);
}

function startSourceAt(sec) {
  stopSource();
  if (!PL.buffer || !PL.ctx || !PL.track) return;
  const dur = PL.buffer.duration;
  const pos = Math.max(0, Math.min(sec, Math.max(0, dur - 0.05)));
  const src = PL.ctx.createBufferSource();
  src.buffer = PL.buffer;
  const ls = Math.max(0, Math.min(PL.track.loopStart ?? 0, dur - 0.2));
  const le = Math.min(PL.track.loopEnd || dur, dur);
  if (PL.loop && le > ls + 0.5) {
    src.loop = true;
    src.loopStart = ls;
    src.loopEnd = le;
  } else {
    src.loop = false;
  }
  src.connect(PL.gain);
  src.onended = () => {
    if (PL.src !== src) return;
    PL.src = null;
    PL.playing = false;
    PL.offset = 0;
    updatePlayerUi();
    if (!PL.loop) playStep(1);
  };
  PL.t0 = PL.ctx.currentTime;
  PL.offset = pos;
  PL.playing = true;
  src.start(0, pos);
  PL.src = src;
  tickPlayer();
  updatePlayerUi();
}

async function playTrack(id, opts = {}) {
  const tr = W.D?.music?.tracks?.find((x) => x.id === id);
  if (!tr) return;
  if (PL.track?.id === id && PL.buffer && opts.toggle) {
    togglePause();
    return;
  }
  ensureAudio();
  stopSource();
  const myReq = ++PL.req;
  PL.track = tr;
  PL.buffer = null;
  PL.playing = false;
  PL.loading = true;
  PL.err = null;
  PL.offset = 0;
  updatePlayerUi();
  refreshTrackButtons();
  try {
    let p = PL.cache.get(id);
    if (!p) {
      p = fetch(audioUrl(tr)).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      }).then((ab) => PL.ctx.decodeAudioData(ab));
      PL.cache.set(id, p);
      p.catch(() => PL.cache.delete(id));
    }
    const buf = await p;
    if (myReq !== PL.req) return;
    PL.buffer = buf;
    PL.loading = false;
    const startAt = opts.keepPos && Number.isFinite(opts.pos) ? Math.min(opts.pos, buf.duration - 0.2) : 0;
    startSourceAt(startAt);
    refreshTrackButtons();
  } catch (e) {
    if (myReq !== PL.req) return;
    PL.loading = false;
    PL.err = 'おとを よみこめなかった（ビルドばん・プレビューで きけます）';
    console.error(e);
    updatePlayerUi();
    refreshTrackButtons();
  }
}

function togglePause() {
  if (!PL.track || PL.loading) return;
  if (PL.playing) {
    PL.offset = currentPos();
    stopSource();
    PL.playing = false;
    updatePlayerUi();
    refreshTrackButtons();
  } else if (PL.buffer) {
    ensureAudio();
    startSourceAt(PL.offset);
    refreshTrackButtons();
  } else {
    playTrack(PL.track.id);
  }
}

function closePlayer() {
  PL.req++;
  stopSource();
  PL.playing = false;
  PL.loading = false;
  PL.track = null;
  PL.buffer = null;
  cancelAnimationFrame(PL.raf);
  updatePlayerUi();
  refreshTrackButtons();
}

function playStep(dir) {
  const list = PL.list.length ? PL.list : (W.D?.music?.tracks ?? []);
  if (!list.length || !PL.track) return;
  const idx = list.findIndex((t) => t.id === PL.track.id);
  const next = list[(idx + dir + list.length) % list.length];
  if (next) playTrack(next.id);
}

function ensurePlayerBar() {
  let bar = document.getElementById('ar-player');
  if (bar) return bar;
  bar = document.createElement('div');
  bar.id = 'ar-player';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'サウンドトラック プレイヤー');
  bar.innerHTML = `<div class="ar-pl-wrap">
<div class="ar-pl-ctrl">
  <button id="ar-prev" title="まえの きょく" aria-label="まえの きょく">⏮</button>
  <button id="ar-pp" class="pri" title="さいせい / いちじていし" aria-label="さいせい・いちじていし">▶</button>
  <button id="ar-next" title="つぎの きょく" aria-label="つぎの きょく">⏭</button>
  <button id="ar-loop" aria-pressed="true" title="シームレス ループ">🔁</button>
  <button id="ar-pair" class="hide" title="ひる・よる きりかえ"></button>
</div>
<div class="ar-pl-info">
  <div class="ar-pl-title" id="ar-pl-title">—</div>
  <div class="ar-pl-sub" id="ar-pl-sub"></div>
</div>
<div class="ar-seek-wrap">
  <span class="ar-time" id="ar-cur">0:00</span>
  <div class="ar-seek-box"><div class="ar-loop-band" id="ar-lband"></div><input type="range" id="ar-seek" min="0" max="100" step="0.1" value="0" aria-label="さいせい いち"></div>
  <span class="ar-time" id="ar-dur">0:00</span>
</div>
<div class="ar-vol">🔊<input type="range" id="ar-vol" min="0" max="1" step="0.02" value="0.75" aria-label="おんりょう"></div>
<div class="ar-pl-ctrl"><button id="ar-close" title="とじる" aria-label="プレイヤーを とじる">✕</button></div>
</div>`;
  document.body.appendChild(bar);
  bar.querySelector('#ar-prev').addEventListener('click', () => playStep(-1));
  bar.querySelector('#ar-pp').addEventListener('click', togglePause);
  bar.querySelector('#ar-next').addEventListener('click', () => playStep(1));
  bar.querySelector('#ar-close').addEventListener('click', closePlayer);
  bar.querySelector('#ar-loop').addEventListener('click', () => {
    PL.loop = !PL.loop;
    if (PL.playing && PL.buffer) startSourceAt(currentPos());
    updatePlayerUi();
  });
  bar.querySelector('#ar-pair').addEventListener('click', () => {
    if (!PL.track?.pair) return;
    playTrack(PL.track.pair, { keepPos: true, pos: currentPos() });
  });
  bar.querySelector('#ar-seek').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    if (PL.playing && PL.buffer) startSourceAt(v);
    else { PL.offset = v; updateTimeUi(); }
  });
  bar.querySelector('#ar-vol').addEventListener('input', (e) => {
    PL.vol = Number(e.target.value);
    if (PL.gain) PL.gain.gain.value = PL.vol;
  });
  return bar;
}

function updatePlayerUi() {
  const bar = ensurePlayerBar();
  const on = !!PL.track;
  bar.classList.toggle('on', on);
  document.body.classList.toggle('ar-has-player', on);
  if (!on) return;
  const t = PL.track;
  bar.querySelector('#ar-pl-title').innerHTML = `<a href="#/music/${esc(t.id)}" style="text-decoration:none;color:var(--hd)">${esc(t.title)}</a>`;
  const status = PL.err ? `<span style="color:var(--red)">${esc(PL.err)}</span>`
    : PL.loading ? 'よみこみちゅう…'
      : `${t.kind === 'amb' ? 'かんきょうおん' : t.c === 'mihate' ? 'ミハテ' : 'ソラツギ'}・ループ ${fmtSec(t.loopStart)}→${fmtSec(t.loopEnd)}${t.bpm ? `・BPM ${esc(t.bpm)}` : ''}`;
  bar.querySelector('#ar-pl-sub').innerHTML = status;
  bar.querySelector('#ar-pp').textContent = PL.loading ? '…' : PL.playing ? '❚❚' : '▶';
  const lb = bar.querySelector('#ar-loop');
  lb.setAttribute('aria-pressed', String(PL.loop));
  lb.title = PL.loop ? 'シームレス ループ: オン' : 'シームレス ループ: オフ（おわったら つぎの きょく）';
  const pb = bar.querySelector('#ar-pair');
  if (t.pair) {
    pb.classList.remove('hide');
    pb.textContent = t.cat === 'night' ? '☀ ひる' : '🌙 よる';
  } else {
    pb.classList.add('hide');
  }
  const dur = PL.buffer?.duration || t.loopEnd || 60;
  const sk = bar.querySelector('#ar-seek');
  sk.max = String(Math.max(1, dur));
  const band = bar.querySelector('#ar-lband');
  const ls = Math.min(t.loopStart || 0, dur);
  const le = Math.min(t.loopEnd || dur, dur);
  band.style.left = `${(ls / dur) * 100}%`;
  band.style.width = `${Math.max(0, ((le - ls) / dur) * 100)}%`;
  updateTimeUi();
}

function updateTimeUi() {
  const bar = document.getElementById('ar-player');
  if (!bar || !PL.track) return;
  const dur = PL.buffer?.duration || PL.track.loopEnd || 0;
  const pos = currentPos();
  bar.querySelector('#ar-cur').textContent = fmtSec(pos);
  bar.querySelector('#ar-dur').textContent = fmtSec(dur);
  const sk = bar.querySelector('#ar-seek');
  if (document.activeElement !== sk) sk.value = String(pos);
}

function tickPlayer() {
  cancelAnimationFrame(PL.raf);
  if (!PL.playing) return;
  updateTimeUi();
  PL.raf = requestAnimationFrame(tickPlayer);
}

function refreshTrackButtons() {
  for (const el of document.querySelectorAll('[data-play-track]')) {
    const id = el.dataset.playTrack;
    const isCur = PL.track?.id === id;
    if (el.classList.contains('ar-play') && !el.classList.contains('alt')) {
      el.textContent = isCur && PL.loading ? '…' : isCur && PL.playing ? '❚❚' : '▶';
    }
    const card = el.closest('.ar-trk');
    if (card && !el.classList.contains('alt')) card.classList.toggle('playing', isCur);
  }
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-play-track]');
  if (!b) return;
  e.preventDefault();
  playTrack(b.dataset.playTrack, { toggle: true });
});

function miniPlayBtn(id, label) {
  const t = W.D?.music?.tracks?.find((x) => x.id === id);
  if (!t) return '';
  return `<button class="ar-play-mini" data-play-track="${esc(id)}" title="この ページのまま きく">▶ ${esc(label || t.title)}</button>`;
}

// ==================================================================== サウンドトラック ページ #/music
const MF = { camp: 'all', cat: 'all', q: '', motif: false, hideSpoiler: false };

function filteredTracks() {
  const all = W.D?.music?.tracks ?? [];
  const q = MF.q.trim().toLowerCase();
  return all.filter((t) => {
    if (MF.camp === 'mihate' && t.c !== 'mihate') return false;
    if (MF.camp === 'trial' && t.c !== 'trial') return false;
    if (MF.camp === 'amb' && t.kind !== 'amb') return false;
    if (MF.cat !== 'all' && t.cat !== MF.cat) return false;
    if (MF.motif && !t.motif) return false;
    if (MF.hideSpoiler && t.spoiler) return false;
    if (q) {
      const hay = `${t.id} ${t.title} ${t.scene} ${t.desc} ${t.maps.map((m) => W.mapName(m)).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function trackCard(t) {
  const isCur = PL.track?.id === t.id;
  const campTag = t.kind === 'amb' ? '<span class="tag grn">かんきょうおん</span>'
    : t.c === 'mihate' ? '<span class="tag">ミハテ</span>' : '<span class="tag">ソラツギ</span>';
  const catTag = `<span class="tag">${esc(CAT_NAME[t.cat] || t.cat)}</span>`;
  const pairBtn = t.pair ? `<button class="ar-play alt" data-play-track="${esc(t.pair)}">${t.cat === 'night' ? '☀ ひるを きく' : '🌙 よるを きく'}</button>` : '';
  const whereMaps = t.maps.slice(0, 6).map(mapA).join('・') + (t.maps.length > 6 ? ` ほか${t.maps.length - 6}` : '');
  const whereTrs = t.trainers.slice(0, 5).map(trA).join('・') + (t.trainers.length > 5 ? ` ほか` : '');
  const loopText = t.whole ? `ぜんたい ${fmtSec(t.loopEnd)}` : `ループ ${fmtSec(t.loopStart)}→${fmtSec(t.loopEnd)}（${Math.max(0, Math.round(t.loopEnd - t.loopStart))}びょう）`;
  return `<div class="ar-trk${isCur ? ' playing' : ''}" id="trk-${esc(t.id)}">
<button class="ar-play" data-play-track="${esc(t.id)}" aria-label="${esc(t.title)}を さいせい">${isCur && PL.loading ? '…' : isCur && PL.playing ? '❚❚' : '▶'}</button>
<div class="ar-trk-body">
  <div class="ar-trk-head">
    <b>${esc(t.title)}</b>
    ${campTag}${catTag}
    ${t.motif ? '<span class="tag gold">♪ ちょうさの モチーフ</span>' : ''}
    ${t.bpm ? `<span class="tag">BPM ${esc(t.bpm)}</span>` : ''}
    ${t.spoiler ? '<span class="tag red">こうはん</span>' : ''}
    ${pairBtn}
  </div>
  ${t.desc ? `<p style="margin:0 0 4px;font-size:14px">${esc(t.desc)}</p>` : ''}
  <div class="ar-trk-meta">
    <span><b>ばめん:</b> ${esc(t.scene || '—')}</span>
    ${whereMaps ? ` ／ <span><b>ばしょ:</b> ${whereMaps}</span>` : ''}
    ${whereTrs ? ` ／ <span><b>しょうぶ:</b> ${whereTrs}</span>` : ''}
    <br><span class="dim">${esc(loopText)} ・ <code>${esc(t.id)}</code> ・ ${t.kb} KB</span>
  </div>
</div></div>`;
}

R.music = (focusId) => {
  const M = W.D.music;
  if (!M) return '<p>おんがく データが みつからない</p>';
  const bgmMh = M.tracks.filter((t) => t.c === 'mihate').length;
  const bgmTr = M.tracks.filter((t) => t.c === 'trial').length;
  const ambN = M.tracks.filter((t) => t.kind === 'amb').length;
  const list = filteredTracks();
  PL.list = list;
  const camps = [['all', `すべて（${M.tracks.length}）`], ['mihate', `ミハテ（${bgmMh}）`], ['trial', `ソラツギ（${bgmTr}）`], ['amb', `かんきょうおん（${ambN}）`]];
  const cats = [['all', 'しゅるい ぜんぶ'], ['title', 'タイトル'], ['town', 'まち・いえ'], ['field', 'みち・ばしょ'], ['dungeon', 'ダンジョン・しれん'], ['battle', 'たたかい'], ['event', 'できごと'], ['night', 'よるアレンジ'], ['amb', 'かんきょうおん']];
  setTimeout(() => {
    bindMusicFilters();
    if (focusId) {
      const el = document.getElementById(`trk-${focusId}`);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('hl'); }
    }
  }, 0);
  return `<h2>サウンドトラック</h2>
<div class="card">
  <p>ゲーム本編の BGM（ミハテ ${bgmMh}曲・ソラツギ ${bgmTr}曲）と かんきょうおん ${ambN}種を、本編と おなじ <b>シームレス ループ</b>で 聴ける サウンドルームです。下の プレイヤーバーは ほかの ページへ 移動しても 鳴りつづけます。</p>
  <p class="note">曲ごとの「ばしょ」「しょうぶ」リンクは ゲームの データから 自動で あつめています。 昼の 曲と 夜の アレンジは 1 クリックで 聴きくらべできます。</p>
</div>
<div class="ar-chips" id="ar-mcamps">${camps.map(([k, n]) => `<button data-mc="${k}" aria-pressed="${MF.camp === k}">${esc(n)}</button>`).join('')}</div>
<div class="ar-filters">
  <input type="search" id="ar-mq" placeholder="きょくめい・ばしょ・がっき で しぼる" value="${esc(MF.q)}" aria-label="きょくを しぼる">
  <select id="ar-mcat" aria-label="しゅるい">${cats.map(([k, n]) => `<option value="${k}"${MF.cat === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
  <label><input type="checkbox" id="ar-mmotif"${MF.motif ? ' checked' : ''}> ♪ ちょうさの モチーフだけ</label>
  <label><input type="checkbox" id="ar-mspoil"${MF.hideSpoiler ? ' checked' : ''}> こうはんの きょくを かくす</label>
</div>
<p class="note" id="ar-mcount">${list.length} きょく ひょうじちゅう</p>
<div id="ar-mlist">${list.map(trackCard).join('') || '<p class="dim">あてはまる きょくが ありません</p>'}</div>
<h3>ジングル・ファンファーレ（${M.jingles.length}しゅ・プログラム合成）</h3>
<div class="card"><p class="note">勝利・捕獲・証・回復 などの 短い ジングルは、ゲーム内で プログラム合成して 鳴らしています。</p>
${table(['ジングル', 'ながれる とき'], M.jingles.map((j) => [`<b>${esc(j.title)}</b> <small class="dim">(${esc(j.id)})</small>`, esc(j.when)]))}</div>
<h3>おとづくりの メモ</h3>
<div class="grid">${M.notes.map((n) => `<div class="card"><h4 style="margin-top:0">${esc(n.title)}</h4>${n.text.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`).join('')}</div>`;
};

function bindMusicFilters() {
  const redraw = () => {
    const list = filteredTracks();
    PL.list = list;
    const cnt = document.getElementById('ar-mcount');
    const box = document.getElementById('ar-mlist');
    if (cnt) cnt.textContent = `${list.length} きょく ひょうじちゅう`;
    if (box) box.innerHTML = list.map(trackCard).join('') || '<p class="dim">あてはまる きょくが ありません</p>';
  };
  document.getElementById('ar-mcamps')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mc]');
    if (!b) return;
    MF.camp = b.dataset.mc;
    for (const x of document.querySelectorAll('#ar-mcamps button')) x.setAttribute('aria-pressed', String(x.dataset.mc === MF.camp));
    redraw();
  });
  document.getElementById('ar-mq')?.addEventListener('input', (e) => { MF.q = e.target.value; redraw(); });
  document.getElementById('ar-mcat')?.addEventListener('change', (e) => { MF.cat = e.target.value; redraw(); });
  document.getElementById('ar-mmotif')?.addEventListener('change', (e) => { MF.motif = e.target.checked; redraw(); });
  document.getElementById('ar-mspoil')?.addEventListener('change', (e) => { MF.hideSpoiler = e.target.checked; redraw(); });
}

// ==================================================================== キャラクターいちらん #/chars と #/char/<id>
const CF = { camp: 'all', q: '' };

function charAvatarHtml(ch, media) {
  if (media?.face) return `<img class="ar-px ar-face" src="${esc(faceUrl(media.face))}" alt="" loading="lazy">`;
  if (media?.trainer) return `<img class="ar-px ar-tr" src="${esc(trainerUrl(media.trainer))}" alt="" loading="lazy">`;
  if (media?.char) return `<span class="ar-walk" style="background-image:url(${esc(charWalkUrl(media.char))})"></span>`;
  return '<span class="dim">?</span>';
}

function charChip(id) {
  const ch = (W.D.content.characters || []).find((x) => x.id === id);
  if (!ch) return esc(id);
  const m = W.D.charMedia?.[id];
  const img = m?.face ? `<img class="ar-px" src="${esc(faceUrl(m.face))}" alt="" loading="lazy">`
    : m?.trainer ? `<img class="ar-px" src="${esc(trainerUrl(m.trainer))}" alt="" loading="lazy">` : '';
  return `<a class="ar-mchip" href="#/char/${esc(id)}">${img}<span>${esc(ch.name)}</span></a>`;
}

function renderCharList(list) {
  const groups = [...new Set(list.map((c) => c.group))];
  if (!groups.length) return '<p class="dim">あてはまる キャラクターが ありません</p>';
  return groups.map((gr) => {
    const members = list.filter((c) => c.group === gr);
    return `<h3>${esc(gr)}（${members.length}）</h3><div class="ar-char-grid">${members.map((ch) => {
      const m = W.D.charMedia?.[ch.id];
      const typeTag = ch.type ? tp(W.D.labels[`tp:${ch.type}`] || ch.type) : '';
      return `<a class="ar-char-card" href="#/char/${esc(ch.id)}">
<div class="ar-ava">${charAvatarHtml(ch, m)}</div>
<div class="ar-char-meta">
  <b>${esc(ch.name)}</b>
  <span class="ar-role">${esc(ch.role)}${ch.age ? `・${esc(ch.age)}` : ''}</span>
  <div>${typeTag}${ch.late ? '<span class="tag red">こうはん</span>' : ''}${m?.faces?.length > 1 ? `<span class="tag">ひょうじょう ${m.faces.length}</span>` : ''}</div>
  <small>${rich(ch.summary)}</small>
</div></a>`;
    }).join('')}</div>`;
  }).join('');
}

R.chars = (arg) => {
  if (arg === 'mihate' || arg === 'trial' || arg === 'all') CF.camp = arg;
  const all = W.D.content.characters || [];
  const mhN = all.filter((c) => c.c === 'mihate').length;
  const trN = all.filter((c) => c.c === 'trial').length;
  const filterList = () => {
    const q = CF.q.trim().toLowerCase();
    return all.filter((c) => {
      if (CF.camp !== 'all' && c.c !== CF.camp) return false;
      if (q && !`${c.name} ${c.role} ${c.group} ${c.summary} ${(c.bio || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  };
  const list = filterList();
  setTimeout(() => {
    const box = document.getElementById('ar-clist');
    const redraw = () => { if (box) box.innerHTML = renderCharList(filterList()); };
    document.getElementById('ar-ccamps')?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-cc]');
      if (!b) return;
      CF.camp = b.dataset.cc;
      for (const x of document.querySelectorAll('#ar-ccamps button')) x.setAttribute('aria-pressed', String(x.dataset.cc === CF.camp));
      redraw();
    });
    document.getElementById('ar-cq')?.addEventListener('input', (e) => { CF.q = e.target.value; redraw(); });
  }, 0);
  return `<h2>キャラクターいちらん</h2>
<div class="card"><p>ミハテ編（${mhN}にん）と ソラツギ体験版・バトル施設（${trN}にん）の 主な 登場人物です。カードを選ぶと <b>表情ギャラリー・人物紹介・人間関係・手持ち・関連BGM</b>を 見られます（物語の ひみつは ネタバレ折りたたみで 守って あります）。</p></div>
<div class="ar-chips" id="ar-ccamps">
  <button data-cc="all" aria-pressed="${CF.camp === 'all'}">すべて（${all.length}）</button>
  <button data-cc="mihate" aria-pressed="${CF.camp === 'mihate'}">ミハテ（${mhN}）</button>
  <button data-cc="trial" aria-pressed="${CF.camp === 'trial'}">ソラツギ・しせつ（${trN}）</button>
</div>
<div class="ar-filters"><input type="search" id="ar-cq" placeholder="なまえ・やくわり・グループ で しぼる" value="${esc(CF.q)}" aria-label="キャラクターを しぼる"></div>
<div id="ar-clist">${renderCharList(list)}</div>`;
};

R.char = (id) => {
  const ch = (W.D.content.characters || []).find((x) => x.id === id);
  if (!ch) return '<p>キャラクターが みつからない</p>';
  const m = W.D.charMedia?.[id] || { faces: [] };
  const typeTag = ch.type ? tp(W.D.labels[`tp:${ch.type}`] || ch.type) : '';
  const relPub = (ch.relations || []).filter((r) => !r.spoiler);
  const relSp = (ch.relations || []).filter((r) => r.spoiler);
  const trRows = (ch.trainers || []).map((tid) => I.tr[tid]).filter(Boolean).map((t) => {
    const lv = t.tiers ? t.tiers.map((x) => `あかし${x.b}: Lv${W.maxLv(x.party)}`).join(' / ') : `Lv${W.maxLv(t.party)}`;
    const where = [...new Set(t.where.map((w) => w.map))].map(mapA).join('・') || '<span class="dim">イベント</span>';
    return [trA(t.id), where, (t.tiers ? t.tiers.at(-1).party : t.party).map((x) => sprite(x.sp, 28)).join(''), lv];
  });
  const partnerCards = (ch.partners || []).map((pid) => (W.D.partners || []).find((p) => p.id === pid)).filter(Boolean);
  const exprHtml = (list, targetId) => `<div class="ar-exprs" data-expr-target="${targetId}">${list.map((f, i) => `<button class="ar-expr" data-face="${esc(faceUrl(f.file))}" aria-pressed="${i === 0}"><img class="ar-px" src="${esc(faceUrl(f.file))}" alt="${esc(f.label)}"><span>${esc(f.label)}</span></button>`).join('')}</div>`;
  setTimeout(() => {
    for (const grp of document.querySelectorAll('[data-expr-target]')) {
      grp.addEventListener('click', (e) => {
        const b = e.target.closest('button.ar-expr');
        if (!b) return;
        const img = document.getElementById(grp.dataset.exprTarget);
        if (img) img.src = b.dataset.face;
        for (const x of grp.querySelectorAll('button.ar-expr')) x.setAttribute('aria-pressed', String(x === b));
      });
    }
  }, 0);

  return `<h2>${esc(ch.name)}</h2>
<p><a href="#/chars/${esc(ch.c)}">← キャラクターいちらん</a> <span class="tag">${campName(ch.c)}</span><span class="tag">${esc(ch.group)}</span>${typeTag}${ch.age ? `<span class="tag">${esc(ch.age)}</span>` : ''}${ch.badge ? ` ${badgeA(ch.badge)}` : ''}</p>
<div class="card"><div class="ar-hero">
  <div class="ar-visuals">
    ${m.face ? `<div class="ar-facebox"><img id="ar-hero-face" class="ar-px" src="${esc(faceUrl(m.face))}" alt="${esc(ch.name)}"></div>` : ''}
    ${m.trainer ? `<div class="ar-trbox"><img class="ar-px" src="${esc(trainerUrl(m.trainer))}" alt="${esc(ch.name)} せんとうの え"></div>` : ''}
    ${m.char ? `<div class="ar-trbox" title="フィールドの すがた"><span class="ar-walk ar-walk-2x" style="background-image:url(${esc(charWalkUrl(m.char))})"></span></div>` : ''}
  </div>
  <div style="flex:1 1 280px">
    <p style="margin:0 0 6px"><b>${esc(ch.role)}</b></p>
    ${ch.quote ? `<div class="ar-quote">${esc(ch.quote)}</div>` : ''}
    ${paras(ch.bio)}
  </div>
</div>
${m.faces.length > 1 ? `<h4 style="margin:14px 0 4px">ひょうじょう ギャラリー（おすと 顔が かわる）</h4>${exprHtml(m.faces, 'ar-hero-face')}` : ''}
</div>
${ch.spoiler || m.spoilerFaces?.length ? `<details class="spoil"><summary>${esc(ch.spoiler?.title || 'ひみつ・べつの すがた')}</summary>
  ${paras(ch.spoiler?.text)}
  ${m.spoilerFaces?.length ? `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0"><div class="ar-facebox"><img id="ar-spoil-face" class="ar-px" src="${esc(faceUrl(m.spoilerFaces[0].file))}" alt=""></div><div style="flex:1"><b>すがお（ツヅリ）の ひょうじょう</b>${exprHtml(m.spoilerFaces, 'ar-spoil-face')}</div></div>` : ''}
</details>` : ''}
${(ch.signature?.length || ch.maps?.length || ch.bgm?.length) ? `<div class="card"><h3 style="margin-top:0">プロフィール・かんれん データ</h3><dl class="kv">
  ${ch.signature?.length ? `<dt>だいひょう モンスター</dt><dd>${ch.signature.map((sp) => mon(sp, 30)).join(' ')}</dd>` : ''}
  ${ch.maps?.length ? `<dt>おもな とうじょう ばしょ</dt><dd>${ch.maps.map(mapA).join('・')}</dd>` : ''}
  ${ch.bgm?.length ? `<dt>かんれん BGM</dt><dd>${ch.bgm.map((b) => miniPlayBtn(b)).join(' ')} <a href="#/music/${esc(ch.bgm[0])}" class="note">サウンドトラックで みる ▶</a></dd>` : ''}
</dl></div>` : ''}
${relPub.length || relSp.length ? `<div class="card"><h3 style="margin-top:0">ひととの つながり</h3>
  ${relPub.length ? `<ul>${relPub.map((r) => `<li>${charChip(r.to)} <span class="dim">${esc(r.label)}</span></li>`).join('')}</ul>` : '<p class="dim">（ネタバレを ふくむ つながりは 下に たたんで あります）</p>'}
  ${relSp.length ? `<details class="spoil" style="margin:8px 0 0"><summary>ものがたりの ひみつに かかわる つながり</summary><ul>${relSp.map((r) => `<li>${charChip(r.to)} <span class="dim">${esc(r.label)}</span></li>`).join('')}</ul></details>` : ''}
</div>` : ''}
${trRows.length ? `<div class="card"><h3 style="margin-top:0">しょうぶ する ばめん（${trRows.length}）</h3>${table(['トレーナー', 'ばしょ', 'てもち', '*Lv'], trRows)}</div>` : ''}
${partnerCards.length ? `<div class="card"><h3 style="margin-top:0">タッグの みかた として ならぶ とき</h3>${partnerCards.map((p) => `<p class="dim" style="margin:6px 0 4px">${esc(p.id)}</p>${W.partyHtml(p.party)}`).join('')}</div>` : ''}`;
};

// ==================================================================== ストーリーしょうさい #/story
R.story = (c) => {
  const cur = c === 'trial' || c === 'mihate' ? c : W.camp;
  const S = W.D.content.storyArchive?.[cur];
  if (!S) return '<p>ストーリー データが みつからない</p>';
  const toc = [
    ['st-theme', 'しゅだい'],
    ['st-tl', 'れきし ねんぴょう'],
    ['st-fac', 'そしき・せいりょく'],
    ['st-acts', 'まくごとの ものがたり'],
    ['st-leg', 'でんせつ・じゅうよう アイテム'],
    ['st-br', 'ぶんき・こねた'],
    ...(S.loreGroups ? [['st-lore', 'でんしょう 31 の よみとき']] : []),
  ];
  setTimeout(() => {
    const btn = document.getElementById('ar-spoil-all');
    if (btn) btn.addEventListener('click', () => {
      const ds = [...document.querySelectorAll('#view details.spoil')];
      const openAll = ds.some((d) => !d.open);
      for (const d of ds) d.open = openAll;
      btn.textContent = openAll ? 'ネタバレを ぜんぶ たたむ' : 'ネタバレを ぜんぶ ひらく';
    });
  }, 0);

  return `<h2>ストーリー しょうさい（${campName(cur)}）</h2>
${campSeg('story')}
<div class="card">
  ${paras(S.lead)}
  <p class="dim">もくじ: ${toc.map(([id, n]) => `<a href="#/story/${cur}" data-jump="${id}">${esc(n)}</a>`).join('・')}</p>
  <p style="margin:6px 0 0"><button class="btn" id="ar-spoil-all">ネタバレを ぜんぶ ひらく</button> <a href="#/walk/${cur}" style="margin-left:10px">▶ こうりゃくの ながれ（てじゅん）</a> ・ <a href="#/chars/${cur}">▶ キャラクターいちらん</a></p>
</div>

<h3 id="st-theme">しゅだい と キーワード</h3>
<div class="grid">${S.themes.map((t) => `<div class="card"><h4 style="margin-top:0">${esc(t.title)}</h4><p style="margin:0">${rich(t.text)}</p></div>`).join('')}</div>
${S.song ? `<div class="card"><h4 style="margin-top:0">わらべうた</h4><p>${rich(S.song.intro)}</p>
<div class="ar-song">${S.song.publicLines.map(esc).join('<br>')}</div>
<details class="spoil" style="margin:0"><summary>つづきの 2 ぎょう（でんしょうで みつかる 全文）</summary>
<div class="ar-song">${[...S.song.publicLines, ...S.song.hiddenLines].map(esc).join('<br>')}</div></details></div>` : ''}

<h3 id="st-tl">せかいの れきし ねんぴょう</h3>
<div class="ar-tl">${S.timeline.map((r) => `<div class="ar-tl-item">
  <span class="ar-tl-when">${esc(r.when)}</span>
  ${r.spoiler
    ? `<details class="spoil" style="margin:4px 0 0;border:0;padding:0;background:transparent"><summary style="min-height:32px;padding:4px 0">${esc(r.title)}</summary><p style="margin:6px 0 0">${rich(r.text)}</p></details>`
    : `<h4 style="margin:4px 0">${esc(r.title)}</h4><p style="margin:0">${rich(r.text)}</p>`}
</div>`).join('')}</div>

<h3 id="st-fac">そしき・せいりょく</h3>
<div class="grid">${S.factions.map((f) => {
    const inner = `${f.motto ? `<div class="ar-quote">${esc(f.motto)}</div>` : ''}<p>${rich(f.summary)}</p>${paras(f.details)}<div>${f.members.map(charChip).join('')}</div>`;
    return f.spoiler
      ? `<details class="spoil"><summary>${esc(f.name)}</summary>${inner}</details>`
      : `<div class="card"><h4 style="margin-top:0">${esc(f.name)}</h4>${inner}</div>`;
  }).join('')}</div>

<h3 id="st-acts">まくごとの くわしい ものがたり</h3>
${S.acts.map((act) => `<section class="card" id="act-${esc(act.id)}">
  <h4 style="margin-top:0;font-size:18px;color:var(--hd)">${esc(act.title)}${act.badges ? ` <span class="tag">${esc(act.badges)}</span>` : ''}</h4>
  <p>${rich(act.summary)}</p>
  ${act.legends?.length ? `<p><b>かかわる でんせつ:</b> ${act.legends.map((sp) => mon(sp, 28)).join(' ')}</p>` : ''}
  <details class="spoil" style="margin:0"><summary>くわしい あらすじと めいばめん（${act.events.length} ばめん）</summary>
    ${act.events.map((ev) => `<div class="ar-ev">
      <h4>${esc(ev.title)}${ev.where ? ` <small class="dim">（${mapA(ev.where)}）</small>` : ''} ${ev.bgm ? miniPlayBtn(ev.bgm, 'BGM') : ''}</h4>
      ${paras(ev.text)}
      ${ev.quote ? `<div class="ar-quote">${esc(ev.quote.text)}<small>―― ${esc(ev.quote.who)}</small></div>` : ''}
      ${ev.choices?.length ? `<p><b>えらべる せんたくし:</b> ${ev.choices.map((x) => `<span class="tag gold">${esc(x)}</span>`).join(' ')}</p>` : ''}
      ${ev.chars?.length ? `<div>${ev.chars.map(charChip).join('')}</div>` : ''}
    </div>`).join('')}
  </details>
</section>`).join('')}

<h3 id="st-leg">でんせつの モンスター と ものがたりの かぎ</h3>
<div class="grid">${S.legends.map((lg) => `<div class="card">
  <div style="display:flex;gap:10px;align-items:center;margin-bottom:6px">${sprite(lg.sp, 56)}<div><b>${mon(lg.sp, 0)}</b><br><small class="dim">${esc(lg.epithet)}・${mapA(lg.where)}</small></div></div>
  <p>${rich(lg.summary)}</p>
  ${lg.spoiler ? `<details class="spoil" style="margin:0"><summary>ものがたりでの やくわり</summary>${paras(lg.detail)}</details>` : paras(lg.detail)}
</div>`).join('')}</div>
<h4>ものがたりの じゅうよう アイテム・いしぶみ</h4>
<div class="grid">${S.artifacts.map((ar) => `<div class="card">
  <h4 style="margin-top:0">${esc(ar.name)}${ar.item ? ` <small>${itA(ar.item)}</small>` : ''}</h4>
  <p>${rich(ar.summary)}</p>
  ${ar.spoiler ? `<details class="spoil" style="margin:0"><summary>ほんとうの いみ</summary><p style="margin:0">${rich(ar.detail)}</p></details>` : `<p style="margin:0">${rich(ar.detail)}</p>`}
</div>`).join('')}</div>

<h3 id="st-br">ぶんき・こねた・セーブれんどう</h3>
<div class="grid">${S.branches.map((br) => br.spoiler
    ? `<details class="spoil"><summary>${esc(br.title)}</summary>${paras(br.text)}</details>`
    : `<div class="card"><h4 style="margin-top:0">${esc(br.title)}</h4>${paras(br.text)}</div>`).join('')}</div>

${S.loreGroups ? `<h3 id="st-lore">でんしょう 31 の よみとき</h3>
<p class="note">ゲーム各地の いしぶみ・ふるい地図・日誌 31 個を テーマ別に 並べた ものです（あつめもの ページの <a href="#/collect#c-lore">でんしょう いちらん</a> と 連動）。</p>
${S.loreGroups.map((g) => {
    const rows = g.nums.map((n) => (W.D.lore || []).find((l) => l.n === n)).filter(Boolean)
      .map((l) => [l.n, esc(l.title), `${l.map ? mapA(l.map) : ''} <small class="dim">${esc(l.where)}</small>`, esc(l.phrase)]);
    const body = `<p>${esc(g.note)}</p>${table(['#', 'しゅるい', 'ばしょ', 'ことば'], rows)}`;
    return g.spoiler ? `<details class="spoil"><summary>${esc(g.title)}（${rows.length}）</summary>${body}</details>`
      : `<div class="card"><h4 style="margin-top:0">${esc(g.title)}（${rows.length}）</h4>${body}</div>`;
  }).join('')}` : ''}`;
};

// ==================================================================== ナビ・既存ページ連携（EXT）
const guideIdx = W.NAV.findIndex((n) => n[0] === 'walk');
W.NAV.splice(guideIdx + 1, 0, ['story', 'ストーリー'], ['chars', 'キャラクター']);
W.NAV.push(['music', 'おんがく']);

/** マップページに 流れる BGM・環境音バーを 出す */
W.EXT.mapAudio = (m) => {
  const btns = [];
  if (m.bgm) btns.push(miniPlayBtn(m.bgm, `ひる: ${W.D.music?.tracks?.find((t) => t.id === m.bgm)?.title ?? m.bgm}`));
  if (m.bgmNight) btns.push(miniPlayBtn(m.bgmNight, `よる: ${W.D.music?.tracks?.find((t) => t.id === m.bgmNight)?.title ?? m.bgmNight}`));
  for (const a of m.amb || []) btns.push(miniPlayBtn(a, `かんきょうおん: ${W.D.music?.tracks?.find((t) => t.id === a)?.title ?? a}`));
  if (!btns.length) return '';
  return `<div class="card"><h3 style="margin-top:0">この ばしょの おんがく</h3><div>${btns.join(' ')}</div></div>`;
};

/** トレーナーページに キャラクターページへの リンクと 戦闘曲ボタンを 出す */
W.EXT.trExtra = (t) => {
  const cid = W.D.trainerToChar?.[t.id];
  const bgms = [t.bgm, t.eyeBgm].filter(Boolean);
  const parts = [];
  if (cid) parts.push(`<dt>キャラクター</dt><dd>${charChip(cid)} <a href="#/char/${esc(cid)}" class="note">プロフィール・ひょうじょうを みる ▶</a></dd>`);
  if (bgms.length) parts.push(`<dt>しょうぶの きょく</dt><dd>${bgms.map((b) => miniPlayBtn(b)).join(' ')}</dd>`);
  return parts.join('');
};

if (W.D) W.route();

/**
 * つれあるきを フィールドに つなぐ所（手持ちの先頭が 1 マス うしろを ついて歩く。歩きかたの きまりは follower.ts）:
 * マップに入ったときの 置きかた・毎フレームの 追いかけ・話しかける・タップの 当たり・描きかた（頭の上の しるし・きらきら）。
 * 状態は FieldScene の follow* が もつ。
 */
import { playCry } from '../audio/cry';
import { H, W } from '../engine/screen';
import { displayName, isFainted, maxHp, speciesOf, type Monster } from '../game/monster';
import { spriteOf } from '../data/forms';
import type { FieldScene } from './field';
import { clumpAt, type Drawable, GRASS_FRONT, wobble } from './fieldSprites';
import { followSprite, FOLLOW_FRAMES } from './followArt';
import { arrive, dirTo, type Emote, followerMood, HOVER, moving, placeFollower, trailPos, trailStep, type TrailWorld } from './follower';
import type { Img } from './art';
import { inside, staticBlocked, tileAt } from './map';
import { SURF, T, TILE } from './tiles';
import { battleWeatherOf } from '../game/weather';
import { followerHidden } from './fieldTools';

/** つれあるきの 頭の上の しるし（ドット絵） */
const EMOTE_ICON: Record<Emote, { color: string; rows: string[] }> = {
  note: { color: '#3870d8', rows: ['...##..', '...###.', '...#.##', '...#..#', '...#...', '.###...', '####...', '.##....'] },
  heart: { color: '#e84868', rows: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'] },
  dots: { color: '#404858', rows: ['##..##..##', '##..##..##'] },
  exclaim: { color: '#e84838', rows: ['##', '##', '##', '##', '##', '..', '##'] },
  sweat: { color: '#48a0e0', rows: ['..#..', '..#..', '.###.', '#####', '#####', '.###.'] },
  zzz: { color: '#6070c0', rows: ['....####', '......#.', '.....#..', '########', '..#.....', '.#......', '####....'] },
};

/** つれあるきに 出る 手持ち（せっていが OFF・全員 たおれている なら null） */
export function followerLead(s: FieldScene): Monster | null {
  if (s.game.save.settings.follower === false || s.map?.def.noFollower) return null;
  return s.game.save.party.find((m) => !isFainted(m)) ?? null;
}

/** つれあるきから見た マップ（人は よけるが、当たり判定には 入らない） */
function followWorld(s: FieldScene): TrailWorld {
  const m = s.map;
  const flags = s.game.save.flags;
  return {
    canStand: (x, y) => {
      if (!inside(m, x, y) || staticBlocked(m, x, y, flags)) return false;
      const t = tileAt(m, x, y);
      if (SURF.has(t) || t === T.LEDGE || s.warpAt(x, y)) return false;
      return !s.actors.some((a) => a.visible && a.x === x && a.y === y);
    },
    water: (x, y) => SURF.has(tileAt(m, x, y)),
  };
}

/** マップに入った: 主人公の うしろに 置く（立てなければ 足もとに かくれる） */
export function resetFollower(s: FieldScene): void {
  const p = s.player;
  s.follow = placeFollower(p.x, p.y, p.facing, followWorld(s), followerHidden(s));
  s.followLast = { x: p.x, y: p.y };
  s.followTotal = 0;
  s.followT = 1;
  s.followEmote = null;
  s.followPoof = null;
  s.followPop = 0;
  s.followUid = followerLead(s)?.uid ?? '';
}

/** 毎フレーム: 主人公が 動き出したら ついていく。進み具合は 主人公の 歩きに そろえる */
export function updateFollower(s: FieldScene): void {
  const p = s.player;
  const before = s.follow;
  let f = before;
  const last = s.followLast;
  if (p.x !== last.x || p.y !== last.y) {
    const n = Math.abs(p.x - last.x) + Math.abs(p.y - last.y);
    const straight = p.x === last.x || p.y === last.y;
    if (p.progress > 0 && (n === 1 || (n === 2 && straight))) {
      // ふつうの 1 歩・段差の とびおり
      f = trailStep(f, last, p, followWorld(s), followerHidden(s));
      s.followTotal = p.progress;
      if (moving(f) && tileAt(s.map, f.x, f.y) === T.TALL) s.shaking.set(f.y * s.map.w + f.x, 18);
    } else {
      // イベントで 主人公が 移された: うしろに 置きなおす
      f = placeFollower(p.x, p.y, p.facing, followWorld(s), followerHidden(s));
      s.followTotal = 0;
    }
    s.followLast = { x: p.x, y: p.y };
  }
  s.followT = s.followTotal > 0 ? 1 - p.progress / s.followTotal : 1;
  if (s.followT >= 1) { f = arrive(f); s.followTotal = 0; }
  // 人が つれあるきの マスへ 入ってきたら、いったん 主人公の 足もとに かくれる（次の 1 歩で 出てくる）
  if (!f.hidden && !moving(f) && s.actors.some((a) => a.visible && a.x === f.x && a.y === f.y)) {
    f = { ...f, x: p.x, y: p.y, fromX: p.x, fromY: p.y, hidden: true, jump: false };
  }
  // 先頭が 入れかわった（たおれた・ならべかえた・せってい）
  const lead = followerLead(s);
  const uid = lead?.uid ?? '';
  const shown = !!lead && !f.hidden;
  const wasShown = !!s.followUid && !before.hidden;
  if (shown !== wasShown || (shown && uid !== s.followUid)) {
    const at = shown ? f : before;
    s.followPoof = { x: at.x * TILE, y: at.y * TILE, t: 0 };
    if (shown) s.followPop = 1;
  }
  s.followUid = uid;
  s.follow = f;
  if (s.followPop > 0 && ++s.followPop > 14) s.followPop = 0;
  if (s.followPoof && ++s.followPoof.t > 16) s.followPoof = null;
  const e = s.followEmote;
  if (e && ++e.t > 40 && !e.hold) s.followEmote = null;
}

/** そのマスに 見えている つれあるきが 立っているか */
export function followerAt(s: FieldScene, x: number, y: number): boolean {
  const f = s.follow;
  return !moving(f) && f.x === x && f.y === y && !!followerRect(s);
}

/** つれあるきの絵の 範囲（マップの ドット）。見えていなければ null */
function followerRect(s: FieldScene): { x: number; y: number; w: number; h: number; foot: number } | null {
  const lead = followerLead(s);
  const f = s.follow;
  if (!lead || f.hidden || !s.player.visible) return null;
  const img = followSprite.get(spriteOf(lead));
  if (!img) return null;
  const fw = img.width / FOLLOW_FRAMES;
  const { x, y } = trailPos(f, s.followT, TILE);
  const lift = HOVER.has(lead.species) ? 5 : 0;
  return { x: x + (TILE - fw) / 2, y: y + TILE - 2 - img.height - lift, w: fw, h: img.height, foot: y + TILE - 2 };
}

/**
 * タップした所（マップの ドット）が つれあるきか。主人公と 重なる所は、手前に 描かれているほうを 優先する
 * （主人公の絵は マスの下から 44 ドット・はば 20 ドットくらい）。
 */
export function followerTapped(s: FieldScene, mx: number, my: number): boolean {
  const r = followerRect(s);
  if (!r || moving(s.follow)) return false;
  const pad = 3;
  if (mx < r.x - pad || mx >= r.x + r.w + pad || my < r.y - pad || my >= r.y + r.h + pad) return false;
  const p = s.player;
  const px = p.x * TILE;
  const py = p.y * TILE;
  const onPlayer = mx >= px + 6 && mx < px + TILE - 6 && my >= py + TILE - 46 && my < py + TILE;
  return !onPlayer || r.foot > py + TILE - 2;
}

/** つれあるきに 話しかける（A で むかいあう・タップ） */
export function talkToFollower(s: FieldScene): void {
  const g = s.game;
  const lead = followerLead(s);
  const f = s.follow;
  const p = s.player;
  if (!lead || f.hidden || moving(f) || s.runner.running) return;
  if (f.x !== p.x || f.y !== p.y) {
    p.facing = dirTo(p.x, p.y, f.x, f.y);
    f.facing = dirTo(f.x, f.y, p.x, p.y);
  }
  const sp = speciesOf(lead);
  const def = s.map.def;
  const mood = followerMood({
    name: displayName(lead), player: g.save.name, types: sp.types, friendship: lead.friendship,
    hp: lead.hp, maxHp: maxHp(lead), status: lead.status, weather: battleWeatherOf(s.weather), theme: def.theme,
    indoor: !!def.indoor, dark: !!def.dark, roll: Math.random(),
  });
  const emote = { kind: mood.emote, t: 0, hold: true };
  s.followEmote = emote;
  void s.runner.run(async (sc) => {
    void playCry(g, lead.species).catch(() => undefined);
    await sc.wait(26);
    await sc.say(mood.text);
    emote.hold = false;
    emote.t = Math.max(emote.t, 30);
  });
}

// ------------------------------------------------------------ 描画
/** つれあるきの絵（足もとの y で 人と いっしょに 並べる）と、草むらの中なら 手前の草 */
export function followerDrawables(s: FieldScene, ctx: CanvasRenderingContext2D, list: Drawable[], ox: number, oy: number, frame: number, tall: Img[]): void {
  const r = followerRect(s);
  const lead = followerLead(s);
  const img = lead && followSprite.get(spriteOf(lead));
  if (!r || !lead || !img) return;
  const f = s.follow;
  const m = s.map;
  const { x, y, lift } = trailPos(f, s.followT, TILE);
  const sx = x + ox;
  const sy = y + oy;
  if (sx < -96 || sx > W + 64 || sy < -64 || sy > H + 96) return;
  const fw = r.w;
  const fh = r.h;
  const walking = moving(f);
  const hover = HOVER.has(lead.species);
  const t = s.followT;
  // コマ: 歩きは 前半に 1 ドット はねて、後半は ちぢんだ一歩のコマ。止まっているときは ゆっくり 息をする
  let col = f.facing === 'up' ? 2 : f.facing === 'down' ? 0 : 4;
  let bob = 0;
  if (walking && !f.jump) { if (t < 0.5) bob = 1; else col += 1; }
  else if (!walking && Math.floor(frame / 32) % 2 === 1) col += 1;
  if (hover) bob = 5 + Math.round(Math.sin(frame / 14) * 1.5);
  const pop = s.followPop > 0 ? Math.round(Math.sin((s.followPop / 14) * Math.PI) * 6) : 0;
  const dx = Math.round(sx + (TILE - fw) / 2);
  const dy = sy + TILE - 2 - fh - lift - bob - pop;
  const foot = y + TILE - 2;
  const sw = Math.max(10, Math.min(32, Math.round((fw * 0.55) / 2) * 2)) - (hover ? 4 : 0);
  const cx = sx + (TILE >> 1);
  list.push({ y: foot, draw: () => {
    if (lift === 0) {
      ctx.fillStyle = hover ? 'rgba(8,24,12,0.2)' : 'rgba(8,24,12,0.3)';
      ctx.fillRect(cx - sw / 2, sy + TILE - 4, sw, 3);
      ctx.fillRect(cx - sw / 2 + 2, sy + TILE - 5, sw - 4, 5);
    }
    if (f.facing === 'right') {
      ctx.save();
      ctx.translate(dx + fw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, col * fw, 0, fw, fh, 0, 0, fw, fh);
      ctx.restore();
    } else ctx.drawImage(img, col * fw, 0, fw, fh, dx, dy, fw, fh);
  } });
  // 草むらの中では 足もとを 手前の草で隠す（人と同じ）
  if (!hover && tileAt(m, f.x, f.y) === T.TALL && (!walking || t >= 0.5) && lift === 0) {
    const [gi, jx, jy] = clumpAt(tall, f.x, f.y);
    const gx = f.x * TILE + ox + 16 - (gi.width >> 1) + jx + wobble(s.shaking, f.y * m.w + f.x);
    const top = gi.height - GRASS_FRONT;
    list.push({ y: foot + 0.5, draw: () => ctx.drawImage(gi, 0, top, gi.width, GRASS_FRONT, gx, f.y * TILE + oy + TILE + 2 + jy - GRASS_FRONT, gi.width, GRASS_FRONT) });
  }
}

/** つれあるきの 頭の上の しるしと、出てきた・かくれたときの きらきら */
export function drawFollowerFx(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
  const pf = s.followPoof;
  if (pf) {
    const k = pf.t / 16;
    const cx = pf.x + ox + 16;
    const cy = pf.y + oy + 18;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const d = 4 + k * 14;
      ctx.fillStyle = i % 2 ? `rgba(255,255,255,${1 - k})` : `rgba(255,236,150,${1 - k})`;
      const sz = k < 0.5 ? 2 : 1;
      ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7 - k * 6), sz, sz);
    }
  }
  const e = s.followEmote;
  const r = followerRect(s);
  if (!e || !r) return;
  const icon = EMOTE_ICON[e.kind];
  const bw = 18;
  const bh = 16;
  // 主人公が すぐ上に いるときは、主人公に かからないよう 頭の 右よこに 出す
  const fo = s.follow;
  const side = s.player.x === fo.x && s.player.y < fo.y ? Math.max(14, r.w / 2 + 2) : 0;
  const bx = Math.round(r.x + ox + r.w / 2 - bw / 2 + side);
  const rise = e.t < 6 ? 6 - e.t : 0;
  const by = Math.round(Math.max(r.y + oy, r.foot + oy - 52)) - bh - 6 + rise;
  ctx.fillStyle = '#283048';
  ctx.fillRect(bx + 1, by, bw - 2, bh);
  ctx.fillRect(bx, by + 1, bw, bh - 2);
  ctx.fillRect(bx + 7, by + bh, 4, 2);
  ctx.fillRect(bx + 8, by + bh + 2, 2, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
  ctx.fillRect(bx + 8, by + bh - 1, 2, 2);
  ctx.fillStyle = icon.color;
  const iw = icon.rows[0].length;
  const ih = icon.rows.length;
  const ix = bx + ((bw - iw) >> 1);
  const iy = by + ((bh - ih) >> 1);
  icon.rows.forEach((row, yy) => {
    for (let xx = 0; xx < row.length; xx++) if (row[xx] === '#') ctx.fillRect(ix + xx, iy + yy, 1, 1);
  });
}

/**
 * つれあるき: 手持ちの先頭（たおれていない 1 匹目）が、主人公の 1 マス うしろを ついて歩く。
 *
 * きまり（画面を持たない純粋な処理なので、テストで確かめられる。描画と 毎フレームの つなぎは field.ts）:
 *  - 主人公が 1 歩 動き出すと、つれあるきは 主人公が いた マスへ 動き出す（同じ 速さで 同時に 着く）。
 *    段差を とびおりた あとの 2 マスは、つれあるきも とぶ。
 *  - マップに 入ったとき（ワープ・となりのマップ・空をとぶ など）は 主人公の うしろ（向きの反対）に 立つ。
 *    うしろに 立てなければ 主人公の 足もとに かくれて、次の 1 歩で 出てくる。
 *  - なみのり中は かくれる（陸に 上がって 次の 1 歩で 出てくる）。
 *  - 当たり判定は 持たない: 主人公・人・トレーナーの視線を さえぎらず、出入口・イベント・草むらの出会いも 起こさない。
 *    主人公が つれあるきの マスへ 歩くと、入れかわる。
 */
import type { MajorStatus } from '../data/schema';
import type { Facing } from '../save/save';
import type { Theme } from '../world/types';

const DIR: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const BACK: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export interface FollowState {
  /** いる マス（動いているときは 行き先） */
  x: number;
  y: number;
  facing: Facing;
  /** 主人公の 足もとに かくれている（次の 1 歩で 出てくる） */
  hidden: boolean;
  /** 動き出した マス。動いていなければ x, y と同じ */
  fromX: number;
  fromY: number;
  /** 段差を とんでいる */
  jump: boolean;
}

export interface TrailWorld {
  /** マップに入ったときに つれあるきを 置ける マスか（地形・水・段差・出入口・人を よける） */
  canStand(x: number, y: number): boolean;
  /** 水の マスか（かくれていた つれあるきは 水の上には 出てこない） */
  water(x: number, y: number): boolean;
}

/** (x, y) から (tx, ty) への 向き（となりでなければ 大きいほうの 軸） */
export function dirTo(x: number, y: number, tx: number, ty: number): Facing {
  const dx = tx - x;
  const dy = ty - y;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

function still(x: number, y: number, facing: Facing, hidden: boolean): FollowState {
  return { x, y, facing, hidden, fromX: x, fromY: y, jump: false };
}

/** 主人公の うしろの マス */
export function behindTile(x: number, y: number, facing: Facing): [number, number] {
  const [dx, dy] = DIR[BACK[facing]];
  return [x + dx, y + dy];
}

/**
 * マップに入った（ワープした）ときの 置き場所。うしろに 立てれば そこ（主人公と 同じ向き）、
 * 立てなければ 主人公の 足もとに かくれる。なみのり中は いつも かくれる。
 */
export function placeFollower(px: number, py: number, facing: Facing, world: TrailWorld, surfing = false): FollowState {
  const [bx, by] = behindTile(px, py, facing);
  if (!surfing && world.canStand(bx, by)) return still(bx, by, facing, false);
  return still(px, py, facing, true);
}

/**
 * 主人公が from から to へ 動き出した（1 歩か、段差の 2 マス）。つれあるきの 次の 状態を返す。
 * fromX/fromY が 動き出した マス、x/y が 行き先。
 */
export function trailStep(f: FollowState, from: { x: number; y: number }, to: { x: number; y: number }, world: TrailWorld,
  surfing = false): FollowState {
  const toward = dirTo(from.x, from.y, to.x, to.y);
  // なみのり中は 主人公の 足もとに かくれて ついていく
  if (surfing) return still(to.x, to.y, toward, true);
  if (f.hidden) {
    // かくれていたら、主人公が いた マスに 出てくる（水の上なら まだ かくれたまま）
    if (!world.water(from.x, from.y)) return still(from.x, from.y, toward, false);
    return still(to.x, to.y, toward, true);
  }
  const dx = from.x - f.x;
  const dy = from.y - f.y;
  const n = Math.abs(dx) + Math.abs(dy);
  if (n === 0) return still(f.x, f.y, f.facing, false);
  const facing = dirTo(f.x, f.y, from.x, from.y);
  if (n === 1) return { x: from.x, y: from.y, facing, hidden: false, fromX: f.x, fromY: f.y, jump: false };
  // 段差を とびおりた 主人公の あと（まっすぐ 2 マス）
  if (n === 2 && (dx === 0 || dy === 0)) return { x: from.x, y: from.y, facing, hidden: false, fromX: f.x, fromY: f.y, jump: true };
  // はなれすぎた（イベントで 主人公が うごかされた など）: 主人公の いた マスへ そのまま 移る
  return still(from.x, from.y, toward, false);
}

/** 動いているか */
export function moving(f: FollowState): boolean {
  return f.fromX !== f.x || f.fromY !== f.y;
}

/** 着いた（動きを おえる） */
export function arrive(f: FollowState): FollowState {
  return moving(f) || f.jump ? { ...f, fromX: f.x, fromY: f.y, jump: false } : f;
}

/**
 * 動きの 途中の 位置（マスの 左上の ドット）と、とんでいる 高さ（ドット）。
 * t は 0（動き出し）〜 1（着いた）。主人公の 歩きの 進み具合を そのまま 使う。
 */
export function trailPos(f: FollowState, t: number, tile: number): { x: number; y: number; lift: number } {
  const k = Math.max(0, Math.min(1, t));
  const x = (f.fromX + (f.x - f.fromX) * k) * tile;
  const y = (f.fromY + (f.y - f.fromY) * k) * tile;
  const lift = f.jump ? Math.round(Math.sin(k * Math.PI) * 10) : 0;
  return { x: Math.round(x), y: Math.round(y), lift };
}

/** 主人公の となり（上下左右）にいるか */
export function adjacent(f: FollowState, x: number, y: number): boolean {
  return !f.hidden && Math.abs(f.x - x) + Math.abs(f.y - y) === 1;
}

// ------------------------------------------------------------ 話しかけたときの ようす
export type Emote = 'note' | 'heart' | 'dots' | 'exclaim' | 'sweat' | 'zzz';

export interface MoodInput {
  name: string;
  player: string;
  types: readonly string[];
  friendship: number;
  hp: number;
  maxHp: number;
  status: MajorStatus | null;
  weather: 'rain' | 'snow' | 'sand' | 'sun' | 'fog' | null;
  theme: Theme;
  indoor: boolean;
  dark: boolean;
  /** 0〜1 の でたらめな数（同じ ようすの 中から 1 つを えらぶ） */
  roll: number;
}

type Line = [string, Emote];

const STATUS_LINE: Record<MajorStatus, Line> = {
  slp: ['{name}は うとうと ねむそうに している。', 'zzz'],
  psn: ['{name}は どくで くるしそうだ……', 'sweat'],
  tox: ['{name}は もうどくで とても くるしそうだ……', 'sweat'],
  brn: ['{name}は やけどが ひりひり いたそうだ。', 'sweat'],
  par: ['{name}は からだが しびれて ぎこちなく あるいている。', 'sweat'],
  frz: ['{name}は こおりついて ぶるぶる ふるえている。', 'sweat'],
};

/** なかよし度（0〜255）ごとの ことば */
const TIER_LINES: [number, Line[]][] = [
  [220, [
    ['{name}は {player}に ぴったり くっついて うれしそう！', 'heart'],
    ['{name}は {player}の ことが だいすき みたいだ！', 'heart'],
    ['{name}は {player}の かおを みて にっこり わらった！', 'heart'],
  ]],
  [150, [
    ['{name}は うれしそうに こちらを みている。', 'note'],
    ['{name}は はなうたを うたうように あるいている。', 'note'],
    ['{name}は {player}の となりで ごきげんだ。', 'note'],
  ]],
  [70, [
    ['{name}は のんびり あるいている。', 'note'],
    ['{name}は きょろきょろ あたりを みまわしている。', 'exclaim'],
    ['{name}は {player}の ほうを ちらっと みた。', 'dots'],
  ]],
  [0, [
    ['{name}は そっぽを むいている……', 'dots'],
    ['{name}は まだ すこし よそよそしい。', 'dots'],
  ]],
];

/** 天気・場所の ことば（無ければ null） */
function placeLine(i: MoodInput): Line | null {
  const has = (t: string) => i.types.includes(t);
  if (i.weather === 'rain') {
    if (has('water')) return ['{name}は あめを あびて うれしそう！', 'note'];
    if (has('fire')) return ['{name}は あめが にがてで ちぢこまっている。', 'sweat'];
    return ['{name}は あめつぶを めで おいかけている。', 'exclaim'];
  }
  if (i.weather === 'snow' || i.theme === 'snow') {
    if (has('ice')) return ['{name}は ゆきの なかで はしゃいでいる！', 'note'];
    if (has('fire')) return ['{name}の まわりだけ ゆきが とけている。', 'note'];
    return ['{name}は さむそうに みを ふるわせている。', 'sweat'];
  }
  if (i.weather === 'sand') return ['{name}は すなぼこりに めを ほそめている。', 'dots'];
  if (i.weather === 'sun') return ['{name}は ひざしを あびて ぽかぽか きもちよさそう。', 'note'];
  if (i.weather === 'fog') return ['{name}は きりの なかで はぐれないように よりそっている。', 'dots'];
  if (i.dark) return ['{name}は くらやみの なかで ぴったり よりそっている。', 'dots'];
  if (i.indoor) return ['{name}は へやの なかを きょろきょろ みまわしている。', 'exclaim'];
  switch (i.theme) {
    case 'cave': return ['{name}は どうくつの おくを じっと みつめている。', 'exclaim'];
    case 'beach': case 'sea': return ['{name}は しおかぜの においを くんくん かいでいる。', 'note'];
    case 'fog_sea': return ['{name}は きりの むこうを じっと みつめている。', 'dots'];
    case 'forest': return ['{name}は こかげで きもちよさそうに している。', 'note'];
    case 'volcano':
      return has('fire') ? ['{name}は あつさで げんき いっぱいだ！', 'exclaim'] : ['{name}は あつさで すこし ぐったりしている。', 'sweat'];
    case 'sky': return ['{name}は とおくの くもを ながめている。', 'note'];
    case 'ruins': case 'shrine': return ['{name}は ふしぎそうに あたりを みている。', 'dots'];
    default: return null;
  }
}

/** 話しかけたときの ことばと、頭の上に 出す しるし */
export function followerMood(i: MoodInput): { text: string; emote: Emote } {
  let line: Line;
  const ratio = i.maxHp > 0 ? i.hp / i.maxHp : 1;
  if (i.status) line = STATUS_LINE[i.status];
  else if (ratio <= 0.25) line = ['{name}は つかれて ふらふらしている……\nはやく やすませて あげよう。', 'sweat'];
  else if (ratio <= 0.5) line = ['{name}は すこし つかれている みたいだ。', 'dots'];
  else {
    const place = placeLine(i);
    const lines = TIER_LINES.find(([min]) => i.friendship >= min)![1];
    if (place && i.roll < 0.4) line = place;
    else line = lines[Math.min(lines.length - 1, Math.floor((place ? (i.roll - 0.4) / 0.6 : i.roll) * lines.length))];
  }
  return { text: line[0].replace(/\{name\}/g, i.name).replace(/\{player\}/g, i.player), emote: line[1] };
}

/** ふわふわ うかんで ついてくる 種族（つばさを ひろげた絵・ちょうちん・くも など） */
export const HOVER: ReadonlySet<string> = new Set([
  'chikari', 'hikarimai', 'yakkodako', 'hauchiwa', 'kawahori', 'koumorigasa', 'tonboryu', 'bonbori', 'yomiakari',
  'fuuriri', 'kohakubane', 'tenkuuki', 'sorakko', 'kumotatsu', 'unryu', 'mokumoku', 'raiun', 'kazebukuro', 'kiraboshi',
  'oriko', 'senbazuru', 'houkiboshi', 'kumoei', 'amakakeru',
  // 本編（ミハテ）
  'yuukage', 'hitsujigumo', 'tonboryu_mihate', 'agehibari',
  // 本編 第 2 幕
  'itoboshi', 'chikaboshi', 'bonbori_mihate', 'yomiakari_mihate',
  // 第 1 幕と なかほど（speciesMihateAct1.ts）
  'kazebukuro_mihate', 'taniwatari', 'minawa', 'kenkadako', 'daikyou', 'sunagumo',
  // 第 3 幕と クリア後（speciesMihateAct3.ts）
  'kiriga', 'fuwaishi', 'hakuunseki', 'hakeko', 'nuritsubushi', 'utsushimi', 'hitoyojima',
]);

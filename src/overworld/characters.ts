/**
 * フィールドを歩くキャラクター（24x32）のドット絵。パイロット用の絵で、体験版で本番の絵に差し替える。
 * 正面・背面は左半分だけを書いて左右反転で作る。横向きは左向きを書き、右向きは反転する。
 * 文字はパレットの色（. は透明）。
 */
export type Facing = 'up' | 'down' | 'left' | 'right';
export const CHAR_W = 24;
export const CHAR_H = 32;

export type Palette = Record<string, string>;

export const PLAYER_PALETTE: Palette = {
  k: '#1e1e2e', c: '#e04848', C: '#a42c3a', w: '#f8f8f8', h: '#6a3e2a', H: '#43261a',
  s: '#f8d6b4', S: '#e2a882', r: '#f4a4a0', m: '#b85a50', e: '#1e1e2e',
  j: '#3a7ad8', J: '#2a58a8', l: '#74acf2', p: '#3c4458', P: '#2a3042', b: '#7a4028', g: '#e8b848', G: '#b88828',
};
export const NPC_PALETTE: Palette = {
  ...PLAYER_PALETTE, c: '#58b858', C: '#3a8a40', j: '#f0a040', J: '#c07020', l: '#f8c878', h: '#2e2e2e', H: '#1a1a1a',
  g: '#a0a0a0', G: '#787878',
};

const mirror = (rows: string[]) => rows.map((r) => r + [...r].reverse().join(''));
const flip = (rows: string[]) => rows.map((r) => [...r].reverse().join(''));

const FRONT_TOP = mirror([
  '............', '.......kkkkk', '.....kkccccc', '....kccccccc', '...kcccccccc', '...kccccccww', '..kcccccccww',
  '..kccccccccc', '..kCCCCCCCCC', '.kCCCCCCCCCC', '..khhhhhhhhh', '..khhsshsshh', '..khssssssss', '..khssseesss',
  '..khsssewsss', '..kkssseesss', '...ksrssssss', '....kSsssssm', '.....kkSSSSS', '.......kkkSS', '.....kkjjjww',
  '....kljjjjjw', '...kljjjjjjw', '...kljkjjjjw', '...kljkjjjjw', '...ksskJJJJJ', '....kkkppppp',
]);
const BACK_TOP = mirror([
  '............', '.......kkkkk', '.....kkccccc', '....kccccccc', '...kcccccccc', '...kcccccccc', '..kccccccccc',
  '..kCcccccccc', '..kCCCCCCCCC', '..khhhhhhhhh', '..khhhhhhhhh', '..khhhhhhhhh', '..khhhhhhhhh', '..khhhhhhhhh',
  '..kHhhhhhhhh', '..kkHhhhhhhh', '...kHHhhhhhh', '....kHHHhhhh', '.....kkHHHHH', '.......kkkSS', '.....kkjjjjj',
  '....kljjkggg', '...kljjkgggg', '...kljjkgGgg', '...kljjkgggg', '...ksskkGGGG', '....kkkppppp',
]);
const LEGS_STAND = [
  '......kppppkkppppk......', '......kPppk..kppPk......', '......kbbbk..kbbbk......',
  '.....kbbbbk..kbbbbk.....', '......kkkk....kkkk......',
];
const LEGS_STEP_L = [
  '......kppppkkppppk......', '......kPppk..kbbbk......', '......kbbbk..kkkk.......',
  '.....kbbbbk.............', '......kkkk..............',
];
const LEGS_STEP_R = flip(LEGS_STEP_L);

const SIDE_TOP = [
  '........................', '.........kkkkk..........', '.......kkcccccck........', '......kcccccccccck......',
  '.....kccwwcccccccck.....', '.....kcwwccccccccck.....', '....kccccccccccccck.....', '..kkCCCCCCCcccccccck....',
  '.kCCCCCCCCCCCCCCCCk.....', '...kkhhhhhhhhhhhhhk.....', '....kshhhhhhhhhhhhk.....', '...ksssshhhhhhhhhhk.....',
  '...kseesshhhhhhhhhk.....', '...ksewsssshhhhhhhk.....', '...kseessssshhhhhhk.....', '..ksssssrsssshhhhk......',
  '...ksssssssshhhhk.......', '....kmsssssSShhk........', '.....kkSSSSSkkk.........', '.......kkSSSk...........',
  '......kjjjjjjggk........', '.....kjjjjjjjggGk.......', '.....kjjljjjjggGk.......', '.....kjjljjjjggGk.......',
  '.....kjjljjjjGGGk.......', '......kjsskJJJkk........', '.......kkkpppk..........',
];
const SIDE_STAND = [
  '.......kppppk...........', '.......kpPPpk...........', '.......kbbbbk...........',
  '......kbbbbbk...........', '.......kkkkk............',
];
const SIDE_STEP_A = [
  '......kpppppk...........', '.....kppk.kppk..........', '....kbbbk..kbbk.........',
  '....kbbk...kbbbk........', '.....kk.....kkk.........',
];
const SIDE_STEP_B = [
  '.......kppppk...........', '.......kpkppk...........', '......kbbkbbk...........',
  '......kbbbbbk...........', '.......kkkkk............',
];

/** 向きごとに [立ち, 歩き1, 歩き2] の 3 コマ（文字列の行） */
export const FRAMES: Record<'down' | 'up' | 'left', string[][]> = {
  down: [FRONT_TOP.concat(LEGS_STAND), FRONT_TOP.concat(LEGS_STEP_L), FRONT_TOP.concat(LEGS_STEP_R)],
  up: [BACK_TOP.concat(LEGS_STAND), BACK_TOP.concat(LEGS_STEP_R), BACK_TOP.concat(LEGS_STEP_L)],
  left: [SIDE_TOP.concat(SIDE_STAND), SIDE_TOP.concat(SIDE_STEP_A), SIDE_TOP.concat(SIDE_STEP_B)],
};

/** 12 コマ（下3・上3・左3・右3）を横に並べたシートを作る */
export function buildCharSheet(pal: Palette): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CHAR_W * 12;
  c.height = CHAR_H;
  const g = c.getContext('2d')!;
  const order: [Facing, boolean][] = [['down', false], ['up', false], ['left', false], ['right', true]];
  order.forEach(([dir, flipX], di) => {
    const src = FRAMES[dir === 'right' ? 'left' : (dir as 'down' | 'up' | 'left')];
    src.forEach((rows, fi) => {
      const ox = (di * 3 + fi) * CHAR_W;
      rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          g.fillStyle = pal[ch] ?? '#ff00ff';
          g.fillRect(ox + (flipX ? CHAR_W - 1 - x : x), y, 1, 1);
        });
      });
    });
  });
  return c;
}

export function frameIndex(f: Facing, step: 0 | 1 | 2): number {
  return { down: 0, up: 1, left: 2, right: 3 }[f] * 3 + step;
}

/**
 * フィールドを歩くキャラクター（16x18）のドット絵。パイロット用の仮の絵で、のちに差し替える。
 * 正面・背面は左半分だけを書いて左右反転で作る。横向きは左向きを書き、右向きは反転する。
 */
export type Facing = 'up' | 'down' | 'left' | 'right';
export const CHAR_W = 16;
export const CHAR_H = 18;

export type Palette = Record<string, string>;

export const PLAYER_PALETTE: Palette = {
  k: '#202030', c: '#e04848', C: '#a02828', w: '#f8f8f8', h: '#6a3e2a', s: '#f8d0a8', S: '#e0a078',
  e: '#202030', j: '#3878d8', J: '#2858a8', p: '#404858', b: '#784028', g: '#e8b848',
};
export const NPC_PALETTE: Palette = {
  ...PLAYER_PALETTE, c: '#58b858', C: '#388838', j: '#f0a040', J: '#c07020', h: '#303030', g: '#a0a0a0',
};

const mirror = (rows: string[]) => rows.map((r) => r + [...r].reverse().join(''));

const FRONT_TOP = mirror([
  '........', '.....kkk', '....kccw', '...kcccc', '..kCCCCC', '..khhsss', '..khsses', '..khssss', '...kSsss',
  '....kwjj', '...kjjjj', '..kjjjjw', '..ksjjjw', '...kJJJJ',
]);
const BACK_TOP = mirror([
  '........', '.....kkk', '....kccc', '...kcccc', '..kCCCCC', '..khhhhh', '..khhhhh', '..khhhhh', '...khhhh',
  '....kjjj', '...kjggg', '..kjjggg', '..ksjggg', '...kJJJJ',
]);
const LEGS_STAND = ['...kppppppppk...', '...kppk..kppk...', '...kbbk..kbbk...', '....kk....kk....'];
const LEGS_STEP_L = ['...kppppppppk...', '...kppk..kbbk...', '...kbbk...kk....', '....kk..........'];
const LEGS_STEP_R = ['...kppppppppk...', '...kbbk..kppk...', '....kk...kbbk...', '..........kk....'];

const SIDE_TOP = [
  '................', '......kkkkkk....', '.....kcccwccck..', '....kcccccccck..', '..kCCCCCchhhk...',
  '...ksssshhhhk...', '...ksesshhhhk...', '...kssssshhk....', '....kSsssk......', '.....kwjjk......',
  '....kjjjjgk.....', '....kjjjjggk....', '....kjsjjggk....', '....kJJJJJk.....',
];
const SIDE_STAND = ['....kppppk......', '....kppppk......', '....kbbbbk......', '.....kkkk.......'];
const SIDE_STEP_A = ['....kppppk......', '...kppk.kpk.....', '...kbbk.kbbk....', '....kk...kk.....'];
const SIDE_STEP_B = ['....kppppk......', '....kpkkppk.....', '...kbbk.kbbk....', '....kk...kk.....'];

/** 向きごとに [立ち, 歩き1, 歩き2] の 3 コマ */
const FRAMES: Record<'down' | 'up' | 'left', string[][]> = {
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
  order.forEach(([dir, flip], di) => {
    const src = FRAMES[dir === 'right' ? 'left' : (dir as 'down' | 'up' | 'left')];
    src.forEach((rows, fi) => {
      const ox = (di * 3 + fi) * CHAR_W;
      rows.forEach((row, y) => {
        if (row.length !== CHAR_W) throw new Error(`キャラのドット絵の幅が不正: ${dir} ${fi} 行${y} "${row}"`);
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          g.fillStyle = pal[ch] ?? '#ff00ff';
          g.fillRect(ox + (flip ? CHAR_W - 1 - x : x), y, 1, 1);
        });
      });
    });
  });
  return c;
}

export function frameIndex(f: Facing, step: 0 | 1 | 2): number {
  return { down: 0, up: 1, left: 2, right: 3 }[f] * 3 + step;
}

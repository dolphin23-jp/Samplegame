/**
 * つれあるき（src/overworld/follower.ts）の点検。小さな 文字の地図で、うしろを ついて歩く きまりを 確かめる。
 *   . 道  # かべ  ~ 水  W 出入口  N 人
 */
import { describe, expect, it } from 'vitest';
import {
  adjacent, arrive, behindTile, dirTo, followerMood, type FollowState, HOVER, type MoodInput, moving, placeFollower,
  trailPos, trailStep, type TrailWorld,
} from '../src/overworld/follower';
import { migrate, newSave } from '../src/save/save';
import { ALL_SPECIES_LIST, SPECIES_LIST } from '../src/data/species';
import type { Facing } from '../src/save/save';

/** つれあるきの絵を data URL で読む（ファイル名 → data:image/png;base64,...） */
const files = import.meta.glob('../public/sprites/follow/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const PNG = new Map(Object.entries(files).map(([k, v]) => [k.split('/').pop()!, v]));

/** PNG の 幅・高さ（IHDR） */
function pngSize(name: string): { w: number; h: number } | null {
  const url = PNG.get(name);
  if (!url) return null;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 44));
  const u32 = (o: number) => ((b.charCodeAt(o) << 24) | (b.charCodeAt(o + 1) << 16) | (b.charCodeAt(o + 2) << 8) | b.charCodeAt(o + 3)) >>> 0;
  return { w: u32(16), h: u32(20) };
}

function world(rows: string[]): TrailWorld {
  const at = (x: number, y: number) => rows[y]?.[x] ?? '#';
  return {
    canStand: (x, y) => at(x, y) === '.',
    water: (x, y) => at(x, y) === '~',
  };
}

const DIR: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** 主人公を 歩かせて、そのつど つれあるきを 動かして 着かせる。主人公の 道すじも かえす */
function walk(w: TrailWorld, start: { x: number; y: number; facing: Facing }, dirs: Facing[], f0?: FollowState) {
  let f = f0 ?? placeFollower(start.x, start.y, start.facing, w);
  let p = { x: start.x, y: start.y };
  const trail: { x: number; y: number }[] = [{ ...p }];
  const states: FollowState[] = [];
  for (const d of dirs) {
    const [dx, dy] = DIR[d];
    const to = { x: p.x + dx, y: p.y + dy };
    f = trailStep(f, p, to, w);
    states.push(f);
    f = arrive(f);
    p = to;
    trail.push({ ...p });
  }
  return { f, p, trail, states };
}

describe('置き場所（マップに入ったとき）', () => {
  const w = world([
    '.....',
    '.....',
    '..#..',
    '.....',
  ]);

  it('主人公の うしろ（向きの反対）に 立つ', () => {
    expect(behindTile(2, 1, 'down')).toEqual([2, 0]);
    expect(behindTile(2, 1, 'up')).toEqual([2, 2]);
    expect(behindTile(2, 1, 'left')).toEqual([3, 1]);
    expect(behindTile(2, 1, 'right')).toEqual([1, 1]);
    const f = placeFollower(2, 1, 'down', w);
    expect(f).toMatchObject({ x: 2, y: 0, facing: 'down', hidden: false });
    expect(moving(f)).toBe(false);
  });

  it('うしろが かべ・マップの外なら 主人公の 足もとに かくれる', () => {
    expect(placeFollower(2, 1, 'up', w)).toMatchObject({ x: 2, y: 1, hidden: true });
    expect(placeFollower(2, 0, 'down', w)).toMatchObject({ x: 2, y: 0, hidden: true });
  });

  it('出入口・水・人の いる マスには 置かない', () => {
    const w2 = world(['.W.', '.~.', '.N.', '...']);
    expect(placeFollower(1, 1, 'down', w2).hidden).toBe(true); // うしろが 出入口
    expect(placeFollower(1, 2, 'down', w2).hidden).toBe(true); // うしろが 水
    expect(placeFollower(1, 3, 'down', w2).hidden).toBe(true); // うしろに 人
  });

  it('なみのり中は いつも かくれる', () => {
    expect(placeFollower(2, 1, 'down', w, true).hidden).toBe(true);
  });
});

describe('うしろを ついて歩く', () => {
  const w = world([
    '......',
    '......',
    '......',
    '......',
  ]);

  it('主人公が いた マスへ 1 歩ずつ 動く（いつも 1 マス うしろ）', () => {
    const { f, trail, states } = walk(w, { x: 1, y: 1, facing: 'right' }, ['right', 'right', 'down', 'down', 'left']);
    // 1 歩ごとに、主人公が 動き出した マスへ
    states.forEach((s, i) => {
      expect([s.x, s.y]).toEqual([trail[i].x, trail[i].y]);
      expect(Math.abs(s.x - s.fromX) + Math.abs(s.y - s.fromY)).toBe(1);
      expect(s.jump).toBe(false);
    });
    expect([f.x, f.y]).toEqual([trail[4].x, trail[4].y]);
    expect(f.facing).toBe('down'); // 最後に 動いたのは 主人公の 2 つ前の 歩き（下）
    expect(adjacent(f, trail[5].x, trail[5].y)).toBe(true);
  });

  it('動く 向きを 向く', () => {
    const { states } = walk(w, { x: 0, y: 0, facing: 'right' }, ['down', 'down', 'right']);
    // うしろ（マップの外）に 置けないので かくれていて、最初の 1 歩で 主人公が いた マスに 出てくる
    expect(states[0]).toMatchObject({ x: 0, y: 0, hidden: false, facing: 'down' });
    expect(moving(states[0])).toBe(false);
    expect(states[1]).toMatchObject({ x: 0, y: 1, fromX: 0, fromY: 0, facing: 'down' });
    expect(states[2]).toMatchObject({ x: 0, y: 2, fromX: 0, fromY: 1, facing: 'down' });
  });

  it('かくれていたら、次の 1 歩で 主人公が いた マスに 出てくる（その場に 現れる）', () => {
    const hidden = placeFollower(2, 0, 'down', w);
    expect(hidden.hidden).toBe(true);
    const f = trailStep(hidden, { x: 2, y: 0 }, { x: 2, y: 1 }, w);
    expect(f).toMatchObject({ x: 2, y: 0, hidden: false, facing: 'down' });
    expect(moving(f)).toBe(false);
  });

  it('つれあるきの マスへ 歩くと 入れかわる', () => {
    let f = placeFollower(2, 1, 'right', w); // うしろ = (1, 1)
    expect([f.x, f.y]).toEqual([1, 1]);
    f = trailStep(f, { x: 2, y: 1 }, { x: 1, y: 1 }, w);
    expect(f).toMatchObject({ x: 2, y: 1, fromX: 1, fromY: 1, facing: 'right', hidden: false });
  });

  it('段差を とびおりた 主人公の あと（まっすぐ 2 マス）は とぶ', () => {
    // 主人公 (1,0) → 段差を こえて (1,2)。つれあるきは (1,0) へ。次に 主人公が (1,3) へ歩くと (1,0)→(1,2) を とぶ
    let f = placeFollower(1, 0, 'right', w); // うしろ = (0, 0)
    f = arrive(trailStep(f, { x: 1, y: 0 }, { x: 1, y: 2 }, w));
    expect([f.x, f.y]).toEqual([1, 0]);
    f = trailStep(f, { x: 1, y: 2 }, { x: 1, y: 3 }, w);
    expect(f).toMatchObject({ x: 1, y: 2, fromX: 1, fromY: 0, jump: true, facing: 'down' });
    // とんでいる 高さは まんなかで いちばん高く、着くと 0
    expect(trailPos(f, 0.5, 32).lift).toBe(10);
    expect(trailPos(f, 1, 32)).toEqual({ x: 32, y: 64, lift: 0 });
    expect(trailPos(f, 0, 32)).toEqual({ x: 32, y: 0, lift: 0 });
    expect(arrive(f).jump).toBe(false);
  });

  it('はなれすぎたら（イベントで 移された など）主人公の いた マスへ そのまま 移る', () => {
    let f = placeFollower(0, 0, 'left', w); // うしろ = (1, 0)
    f = trailStep(f, { x: 4, y: 3 }, { x: 5, y: 3 }, w);
    expect(f).toMatchObject({ x: 4, y: 3, hidden: false });
    expect(moving(f)).toBe(false);
  });

  it('途中の 位置は 出発と 行き先の あいだ', () => {
    const f: FollowState = { x: 2, y: 1, fromX: 1, fromY: 1, facing: 'right', hidden: false, jump: false };
    expect(trailPos(f, 0, 32)).toEqual({ x: 32, y: 32, lift: 0 });
    expect(trailPos(f, 0.5, 32)).toEqual({ x: 48, y: 32, lift: 0 });
    expect(trailPos(f, 1, 32)).toEqual({ x: 64, y: 32, lift: 0 });
    expect(trailPos(f, 2, 32)).toEqual({ x: 64, y: 32, lift: 0 }); // はみださない
  });
});

describe('なみのり', () => {
  const w = world([
    '..~~~',
    '..~~~',
  ]);

  it('のると かくれ、陸に 上がって 次の 1 歩で 出てくる（水の上には 出ない）', () => {
    let f = placeFollower(1, 0, 'right', w); // (0, 0) に 立つ
    expect(f.hidden).toBe(false);
    f = trailStep(f, { x: 1, y: 0 }, { x: 2, y: 0 }, w, true); // 水へ
    expect(f).toMatchObject({ x: 2, y: 0, hidden: true });
    f = trailStep(f, { x: 2, y: 0 }, { x: 3, y: 0 }, w, true);
    expect(f.hidden).toBe(true);
    // 陸へ もどる 1 歩: 主人公が いたのは 水の上なので まだ かくれている
    f = trailStep(f, { x: 2, y: 1 }, { x: 1, y: 1 }, w, false);
    expect(f).toMatchObject({ x: 1, y: 1, hidden: true });
    // 次の 1 歩で 陸の マスに 出てくる
    f = trailStep(f, { x: 1, y: 1 }, { x: 0, y: 1 }, w, false);
    expect(f).toMatchObject({ x: 1, y: 1, hidden: false });
  });
});

describe('向き', () => {
  it('dirTo は となり・はなれた マスの 向き', () => {
    expect(dirTo(0, 0, 1, 0)).toBe('right');
    expect(dirTo(0, 0, -1, 0)).toBe('left');
    expect(dirTo(0, 0, 0, 1)).toBe('down');
    expect(dirTo(0, 0, 0, -2)).toBe('up');
    expect(dirTo(0, 0, 3, 1)).toBe('right');
  });
});

describe('話しかけたときの ようす', () => {
  const base: MoodInput = {
    name: 'ポンハ', player: 'ソラ', types: ['grass'], friendship: 70, hp: 20, maxHp: 20, status: null,
    weather: null, theme: 'field', indoor: false, dark: false, roll: 0.9,
  };

  it('なかよし度で ことばと しるしが かわる', () => {
    expect(followerMood({ ...base, friendship: 255 }).emote).toBe('heart');
    expect(followerMood({ ...base, friendship: 160 }).emote).toBe('note');
    expect(followerMood({ ...base, friendship: 10 }).emote).toBe('dots');
    expect(followerMood({ ...base, friendship: 255 }).text).toContain('ポンハ');
  });

  it('{name} と {player} を 名前に おきかえる', () => {
    for (let r = 0; r < 1; r += 0.05) {
      for (const fr of [0, 70, 150, 220]) {
        const m = followerMood({ ...base, friendship: fr, roll: r });
        expect(m.text).not.toMatch(/[{}]/);
        expect(m.text.startsWith('ポンハ')).toBe(true);
      }
    }
  });

  it('HP が すくない・状態異常だと つかれた ことば', () => {
    expect(followerMood({ ...base, hp: 4 }).emote).toBe('sweat');
    expect(followerMood({ ...base, hp: 9 }).text).toContain('つかれて');
    expect(followerMood({ ...base, status: 'slp' }).emote).toBe('zzz');
    expect(followerMood({ ...base, status: 'psn', friendship: 255 }).text).toContain('どく');
  });

  it('天気・場所の ことばも 出る（タイプで かわる）', () => {
    expect(followerMood({ ...base, weather: 'rain', types: ['water'], roll: 0.1 }).text).toContain('あめ');
    expect(followerMood({ ...base, weather: 'rain', types: ['fire'], roll: 0.1 }).emote).toBe('sweat');
    expect(followerMood({ ...base, theme: 'cave', roll: 0.1 }).text).toContain('どうくつ');
    expect(followerMood({ ...base, indoor: true, roll: 0.1 }).text).toContain('へや');
  });
});

describe('つれあるきの絵と せってい', () => {
  it('150 種 ぜんぶに 6 コマの 絵がある（コマの 幅は 偶数、1 マスの 2 倍まで）', () => {
    expect(SPECIES_LIST.length).toBe(150);
    for (const s of SPECIES_LIST) {
      const size = pngSize(`${s.id}.png`);
      expect(size, s.id).not.toBeNull();
      const { w, h } = size!;
      expect(w % 6, s.id).toBe(0);
      const fw = w / 6;
      expect(fw % 2, s.id).toBe(0);
      expect(fw, s.id).toBeLessThanOrEqual(66);
      expect(h, s.id).toBeGreaterThanOrEqual(10);
      expect(h, s.id).toBeLessThanOrEqual(52);
    }
  });

  it('うかぶ 種族は 実在する id', () => {
    const ids = new Set(ALL_SPECIES_LIST.map((s) => s.id));
    for (const id of HOVER) expect(ids.has(id), id).toBe(true);
  });

  it('つれあるきの せっていは 既定で ON。古い セーブも ON で 読み込める', () => {
    expect(newSave().settings.follower).toBe(true);
    const old = { ...newSave(), settings: { bgmVolume: 0.5 } } as unknown;
    expect(migrate(old).settings.follower).toBe(true);
    const off = newSave();
    off.settings.follower = false;
    expect(migrate(JSON.parse(JSON.stringify(off))).settings.follower).toBe(false);
  });
});

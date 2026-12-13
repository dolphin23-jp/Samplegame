/**
 * 地方ごとの 読み込み（docs/v2/FEATURES.md §13）: 土台の きまり・地方の 素材の 一覧の 作りかた・キャッシュの くらべかた。
 * public/ の ファイルの 一覧は import.meta.glob で 見る（中身は 読まない）。大きさの 目安（10MB）は ビルドの 表示で 見る。
 */
import { describe, expect, test } from 'vitest';
import { bgmFallback } from '../src/audio/bgmFallback';
import { STARTERS } from '../src/world/story';
import { getMapDef } from '../src/world/maps/index';
import { buildAllRegionManifests, refPaths, regionRefs, REGIONS } from '../src/world/regions';
import {
  buildRegionManifests, CORE_PATTERNS, coreManifest, formatMB, globToRegExp, isCoreAsset, isRuntimeAsset, REGION_IDS,
  regionProgress, revisionsOf, staleAssetPaths, type AssetFile,
} from '../src/world/regionManifest';

/** public/ の ぜんぶの ファイル（パスだけ。大きさと rev は 仮） */
const PUBLIC = Object.keys(import.meta.glob('../public/**/*')).map((k) => k.replace('../public/', '')).sort();
const FILES: AssetFile[] = PUBLIC.map((path, i) => ({ path, bytes: 100 + i, rev: `r${i}` }));
const has = new Set(PUBLIC);

const f = (path: string, bytes = 10, rev = 'x'): AssetFile => ({ path, bytes, rev });

describe('glob', () => {
  test('* は / を またがない・** は またぐ・{a,b}', () => {
    expect(globToRegExp('fonts/*').test('fonts/a.png')).toBe(true);
    expect(globToRegExp('fonts/*').test('fonts/x/a.png')).toBe(false);
    expect(globToRegExp('sprites/**').test('sprites/a/b/c.png')).toBe(true);
    expect(globToRegExp('sprites/**/*.png').test('sprites/c.png')).toBe(true);
    expect(globToRegExp('sprites/**/*.png').test('sprites/a/b/c.png')).toBe(true);
    const re = globToRegExp('sprites/monsters/{ponha,hokuchi}_{front,back}.png');
    expect(re.test('sprites/monsters/hokuchi_back.png')).toBe(true);
    expect(re.test('sprites/monsters/hokuchi_front_big.png')).toBe(false);
    expect(re.test('sprites/monsters/xponha_front.png')).toBe(false);
    expect(globToRegExp('a.png').test('aXpng')).toBe(false);
    expect(globToRegExp('a?.png').test('ab.png')).toBe(true);
  });

  test('土台と 取りにいく 素材', () => {
    expect(isCoreAsset('fonts/dotgothic16.png')).toBe(true);
    expect(isCoreAsset('audio/bgm/title.m4a')).toBe(true);
    expect(isCoreAsset('audio/bgm/route1.json')).toBe(true);
    expect(isCoreAsset('audio/bgm/route1.m4a')).toBe(false);
    expect(isCoreAsset('sprites/field/tex_grass.png')).toBe(true);
    expect(isCoreAsset('sprites/field/chars/hayate.png')).toBe(false);
    expect(isRuntimeAsset('audio/bgm/route1.m4a')).toBe(true);
    expect(isRuntimeAsset('audio/bgm/title.m4a')).toBe(false);
    expect(isRuntimeAsset('fonts/dotgothic16.png')).toBe(false);
  });

  test('土台の きまりは どれも 本当の ファイルに 当たる（名前の まちがいが ない）', () => {
    for (const p of CORE_PATTERNS) {
      // {a,b} を ひらいて 1 つずつ たしかめる
      const expand = (s: string): string[] => {
        const m = /\{([^{}]*)\}/.exec(s);
        return m ? m[1].split(',').flatMap((x) => expand(s.slice(0, m.index) + x + s.slice(m.index + m[0].length))) : [s];
      };
      for (const one of expand(p)) {
        const re = globToRegExp(one);
        expect(PUBLIC.some((x) => re.test(x)), one).toBe(true);
      }
    }
  });
});

describe('地方の 一覧を 作る', () => {
  const files = [
    f('audio/bgm/title.m4a', 5), f('audio/bgm/route1.m4a', 7, 'a'), f('audio/bgm/sea.m4a', 11), f('audio/bgm/extra.m4a', 13),
    f('sprites/monsters/foo_front.png', 3), f('sprites/monsters/bar_front.png', 2), f('sprites/battle/sea.png', 1),
  ];

  test('データの ものだけ・土台は 入れない・無い ファイルは missing に', () => {
    const [r] = buildRegionManifests(files, [{ id: 'a', name: 'エー', refs: ['audio/bgm/title.m4a', 'audio/bgm/route1.m4a', 'sprites/monsters/foo_front.png', 'sprites/monsters/nai_front.png'] }]);
    expect(r.manifest.files.map((x) => x.path)).toEqual(['audio/bgm/route1.m4a', 'sprites/monsters/foo_front.png']);
    expect(r.manifest.bytes).toBe(10);
    expect(r.manifest.files[0]).toEqual({ path: 'audio/bgm/route1.m4a', bytes: 7, rev: 'a' });
    expect(r.missing).toEqual(['sprites/monsters/nai_front.png']);
    expect(r.fromData).toBe(2);
    expect(r.fromCatchAll).toBe(0);
  });

  test('保険は ほかの 地方の データの ものを よける（共通の ものは どちらにも 入る）', () => {
    const [a, b] = buildRegionManifests(files, [
      { id: 'a', name: 'エー', refs: ['audio/bgm/route1.m4a'], catchAll: ['audio', 'sprites/'] },
      { id: 'b', name: 'ビー', refs: ['audio/bgm/sea.m4a', 'sprites/battle/sea.png', 'audio/bgm/route1.m4a'] },
    ]);
    expect(a.manifest.files.map((x) => x.path)).toEqual([
      'audio/bgm/extra.m4a', 'audio/bgm/route1.m4a', 'sprites/monsters/bar_front.png', 'sprites/monsters/foo_front.png',
    ]);
    expect(a.fromData).toBe(1);
    expect(a.fromCatchAll).toBe(3);
    expect(b.manifest.files.map((x) => x.path)).toEqual(['audio/bgm/route1.m4a', 'audio/bgm/sea.m4a', 'sprites/battle/sea.png']);
  });

  test('土台の 一覧（core.json）', () => {
    const c = coreManifest(files);
    expect(c.id).toBe('core');
    expect(c.files.map((x) => x.path)).toEqual(['audio/bgm/title.m4a']);
    expect(c.bytes).toBe(5);
  });
});

describe('ほぞんの ぐあい・中身の 変わった 素材', () => {
  const m = { id: 'a', name: 'エー', bytes: 30, files: [f('a.png', 10), f('b.png', 20)] };

  test('regionProgress', () => {
    expect(regionProgress(m, new Set())).toEqual({ files: 0, totalFiles: 2, bytes: 0, totalBytes: 30, complete: false });
    expect(regionProgress(m, new Set(['b.png', 'zzz.png']))).toEqual({ files: 1, totalFiles: 2, bytes: 20, totalBytes: 30, complete: false });
    expect(regionProgress(m, new Set(['a.png', 'b.png'])).complete).toBe(true);
    expect(regionProgress({ ...m, files: [], bytes: 0 }, new Set()).complete).toBe(true);
  });

  test('staleAssetPaths: rev が 変わった・無くなった もの。前が 無ければ なし', () => {
    expect(staleAssetPaths(null, { a: '1' })).toEqual([]);
    expect(staleAssetPaths({ a: '1', b: '2', c: '3' }, { a: '1', b: '9', d: '4' })).toEqual(['b', 'c']);
    expect(staleAssetPaths({ a: '1' }, { a: '1' })).toEqual([]);
  });

  test('revisionsOf・formatMB', () => {
    expect(revisionsOf([m, { ...m, files: [f('c.png', 1, 'q')] }])).toEqual({ 'a.png': 'x', 'b.png': 'x', 'c.png': 'q' });
    expect(formatMB(0)).toBe('0.0MB');
    expect(formatMB(1.25 * 1024 * 1024)).toBe('1.3MB');
    expect(formatMB(250 * 1024 * 1024)).toBe('250MB');
  });
});

describe('体験版（ソラツギ）の 素材', () => {
  const results = buildAllRegionManifests(FILES);

  test('地方の id と 定義が そろっている', () => {
    expect(REGIONS.map((r) => r.id)).toEqual([...REGION_IDS]);
    expect(results.map((r) => r.manifest.id)).toEqual([...REGION_IDS]);
  });

  test('土台に 入らない 曲と 絵は ぜんぶ ソラツギの 一覧に ある（ほぞん すれば オフラインで 遊べる）。ミハテの 曲と 環境音は のぞく', () => {
    const sora = new Set(results[0].manifest.files.map((x) => x.path));
    const mihate = new Set(results[1].manifest.files.map((x) => x.path));
    const runtime = PUBLIC.filter(isRuntimeAsset);
    expect(runtime.length).toBeGreaterThan(400);
    expect(runtime.filter((p) => !sora.has(p) && !mihate.has(p))).toEqual([]);
    expect([...sora, ...mihate].filter((p) => isCoreAsset(p))).toEqual([]);
    // ミハテだけの 曲（mh_）と 環境音は、ソラツギの 保険に 入らない（ソラツギを ほぞん しても とりに いかない）
    expect([...sora].filter((p) => p.startsWith('audio/bgm/mh_') || p.startsWith('audio/amb/'))).toEqual([]);
    // ミハテの 曲（public/audio/bgm/mh_*.m4a）は ぜんぶ ミハテの 一覧に 入る（docs/v2/MUSIC.md。いまは 41 曲）
    const mhBgm = PUBLIC.filter((p) => p.startsWith('audio/bgm/mh_') && p.endsWith('.m4a'));
    expect(mhBgm.length).toBeGreaterThanOrEqual(32);
    expect([...mihate].filter((p) => p.startsWith('audio/bgm/mh_')).sort()).toEqual(mhBgm.sort());
  });

  test('ほとんどは データ（マップ・トレーナー・種族）から 拾えている', () => {
    const r = results[0];
    expect(r.fromData).toBeGreaterThan(r.manifest.files.length * 0.95);
  });

  test('データの 名前から 正しい パスに なる（曲は 無ければ 代わりの 曲まで）', () => {
    const refs = regionRefs(REGIONS[0]);
    for (const s of STARTERS) expect(refs.species.has(s)).toBe(true);
    // 進化先も 入る（つかまえた モンスターは 進化する）
    expect(refs.species.has('bakedanu')).toBe(true);
    const paths = new Set(refPaths(refs, (p) => has.has(p)));
    expect(paths.has('sprites/monsters/amakakeru_front_big.png')).toBe(true);
    expect(paths.has('sprites/trainers/mikaze.png')).toBe(true);
    // villain の 曲は 無いので hq を 鳴らす
    expect(has.has('audio/bgm/villain.m4a')).toBe(false);
    expect(bgmFallback('villain')).toBe('hq');
    expect(paths.has('audio/bgm/hq.m4a')).toBe(true);
    // 曲が あれば 代わりの 曲までは 入れない
    const lab = new Set(refPaths({ ...refs, bgm: new Set(['lab']) }, (p) => has.has(p)));
    expect([...lab].filter((p) => p.startsWith('audio/'))).toEqual(['audio/bgm/lab.m4a', 'audio/bgm/lab.json']);
  });
});

describe('土台だけで はじめられる（オフラインで ほぞん していなくても）', () => {
  test('フィールドの 共通の 絵・文字・タイトルの 絵と 曲・ループ位置は 土台', () => {
    const fieldTop = PUBLIC.filter((p) => /^sprites\/field\/[^/]+\.png$/.test(p));
    expect(fieldTop.length).toBeGreaterThan(30);
    for (const p of [...fieldTop, 'sprites/monsters/runemask_field.png', 'fonts/dotgothic16.png', 'fonts/dotgothic16.json',
      'audio/bgm/title.m4a', 'sprites/fx/manifest.json', 'sprites/trainers/player_back.png',
      ...['ponha', 'hokuchi', 'pachahashi', 'amakakeru'].map((id) => `sprites/monsters/${id}_front.png`)]) {
      expect(isCoreAsset(p), p).toBe(true);
    }
    for (const p of PUBLIC.filter((x) => /^audio\/bgm\/.*\.json$/.test(x))) expect(isCoreAsset(p), p).toBe(true);
  });

  test('さいしょの マップ（家・さとやまの むら・研究所）の 曲・人・建物・置き物・戦闘背景は 土台', () => {
    const start = { ...REGIONS[0], maps: ['home_2f', 'home_1f', 'satoyama', 'lab_in'].map(getMapDef), trainers: [], extraBgm: [], extraSpecies: [...STARTERS], extraTrainerSprites: [], extraChars: [] };
    const refs = regionRefs(start);
    // 野生の 戦闘・トレーナー戦の 曲・試練の 背景は いつも 入る 名前なので のぞく（村の そとから）
    refs.bgm.delete('wild_battle');
    refs.bgm.delete('trainer_battle');
    refs.battleBgs.delete('trial');
    // 進化先の 絵は のぞく
    refs.species = new Set(STARTERS);
    const need = refPaths(refs, (p) => has.has(p)).filter((p) => has.has(p) && !p.includes('_front_big'));
    expect(need.filter((p) => !isCoreAsset(p))).toEqual([]);
  });
});

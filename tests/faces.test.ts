/**
 * 顔絵（会話の 窓の 左・トレーナーの カットイン）・せっていの ページ・環境音の えらびかた（docs/v2/FEATURES.md §19、MUSIC.md §6）。
 */
import { describe, expect, test, vi } from 'vitest';

// 戦闘の 画面は 作らない（startTrainerBattle が カットインの あとに 積む ことだけ 見る）
vi.mock('../src/battle/battleScene', () => ({
  BattleScene: class {
    readonly isBattle = true;
    constructor(_g: unknown, readonly setup: unknown, readonly onEnd: (r: string) => void) {}
    update(): void {}
    render(): void {}
    enter(): void {}
  },
}));

import { CAST, castFace, castFaceIds, talk, type CastId } from '../src/world/mihate/cast';
import type { SayOpts, ScriptCtx, TrainerDef } from '../src/world/types';
import { FACE_FRAME, MessageScene, messageLayout, MSG_BOX } from '../src/ui/message';
import { FACE_WAIT_FRAMES, facePath, loadFace } from '../src/ui/faces';
import { CUTIN_FRAMES, CutInScene, hasCutIn, trainerCutIn } from '../src/ui/cutIn';
import { ScriptRunner } from '../src/script/runner';
import { newSave } from '../src/save/save';
import { H, W } from '../src/engine/screen';
import { buildSettingRows, SET_ROW, SET_ROWS_MAX, SETTING_PAGES, settingTabRect, SettingsScene } from '../src/ui/startMenu';
import { defaultSettings } from '../src/save/save';
import { AMBIENCE_IDS, ambienceFor, ambienceIdsOf } from '../src/world/ambience';
import { NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';
import { buildAllRegionManifests, refPaths, regionRefs, REGIONS } from '../src/world/regions';
import type { Game } from '../src/engine/scene';
import type { FieldScene } from '../src/overworld/field';

const PUBLIC = new Set(Object.keys(import.meta.glob('../public/**/*')).map((k) => k.replace('../public/', '')));
const pub = (p: string) => PUBLIC.has(p);
/** 顔絵を data URL で 読む（ファイル名 → data:image/png;base64,...） */
const FACE_PNG = import.meta.glob('../public/sprites/faces/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** PNG の 幅・高さ（IHDR） */
function pngSize(path: string): { w: number; h: number } | null {
  const url = FACE_PNG[`../public/${path}`];
  if (!url) return null;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 44));
  const u32 = (o: number) => ((b.charCodeAt(o) << 24) | (b.charCodeAt(o + 1) << 16) | (b.charCodeAt(o + 2) << 8) | b.charCodeAt(o + 3)) >>> 0;
  return { w: u32(16), h: u32(20) };
}

/** 画面の いらない ゲーム（積んだ 画面を 見る） */
function fakeGame(over: Partial<Record<string, unknown>> = {}) {
  const pushed: { constructor: { name: string } }[] = [];
  const hitIds: { id: string; r: { x: number; y: number; w: number; h: number } }[] = [];
  const input = {
    pointer: { down: false, press: 0, ms: 0 }, gestures: [], tap: null as null | { x: number; y: number },
    claimLong() {}, clear() {}, pressed: () => false, down: () => false, repeat: () => false,
  };
  const game = {
    save: newSave('mihate'),
    font: { wrap: (t: string) => t.split('\n'), measure: (t: string) => t.length * 16, draw() {}, drawRight() {}, drawCenter() {}, drawScaled() {} },
    input,
    audio: { sfx() {}, pushBgm: async () => {}, popBgm: async () => {}, setAmbience() {} },
    hits: { add: (id: string, r: { x: number; y: number; w: number; h: number }) => { hitIds.push({ id, r }); }, dispatch() {} },
    scenes: {
      stack: [] as unknown[],
      push(s: { enter?: () => void; constructor: { name: string } }) { pushed.push(s); this.stack.push(s); s.enter?.(); },
      pop() { return this.stack.pop(); },
      get top() { return this.stack[this.stack.length - 1]; },
    },
    frame: 0,
    onSettingsChanged() {},
    wait: async () => {},
    toast() {},
    ...over,
  };
  return { game: game as unknown as Game, pushed, hitIds, input };
}

describe('顔絵: talk() と CAST', () => {
  test('顔絵の id は <face>_<表情の ファイル名>。表に ない・null は ふだんの 顔（さいしょ）', () => {
    expect(castFace('nagame', 'わくわく')).toBe('mh_nagame_excited');
    expect(castFace('kei', 'がくぜん')).toBe('mh_kei_shocked');
    expect(castFace('player', 'きりっ')).toBe('mh_player_determined');
    expect(castFace('abumi', 'みとめる')).toBe('mh_abumi_determined');
    expect(castFace('nagame', 'ないかお')).toBe('mh_nagame_smile');
    expect(castFace('ito', null)).toBe('mh_ito_smile');
    expect(castFace('fusen', null)).toBe('mh_fusen_normal');
    expect(castFace('tabi', 'にっこり')).toBe('mh_tabi_smile');
    expect(castFace('hishi', null)).toBe('mh_hishi_sleepy');
    // ボカシは 面と 素顔を 同じ 顔絵の id で（素顔は bare_*）。ツヅリは 素顔だけ
    expect(castFace('bokashi', null)).toBe('mh_bokashi_mask');
    expect(castFace('bokashi', 'なみだ')).toBe('mh_bokashi_bare_tears');
    expect(castFace('tsuzuri', null)).toBe('mh_bokashi_bare_sadsmile');
    // 顔絵の ない 人
    expect(castFace('yohaku_m', null)).toBeUndefined();
  });

  test('talk は s.say に 名前と 顔絵を わたす（主人公は 名前なし・顔絵の ない 人は 3 つめなし）', async () => {
    const calls: [string, string | undefined, SayOpts | undefined][] = [];
    const s = { say: async (t: string, n?: string, o?: SayOpts) => { calls.push([t, n, o]); } } as unknown as ScriptCtx;
    await talk(s, 'hakobe', 'きらきら', 'みて！');
    await talk(s, 'player', 'しんぱい', '……');
    await talk(s, 'tabi', null, 'かぜが かわった。');
    await talk(s, 'yohaku_m', null, 'ぬりつぶせ！');
    expect(calls).toEqual([
      ['みて！', 'ハコベ', { face: 'mh_hakobe_sparkle' }],
      ['……', undefined, { face: 'mh_player_worried' }],
      ['かぜが かわった。', 'タビ', { face: 'mh_tabi_smile' }],
      ['ぬりつぶせ！', 'ヨハクだん', undefined],
    ]);
  });

  test('顔絵の ファイルが ぜんぶ ある（96×96 の PNG）', () => {
    const ids = castFaceIds();
    expect(ids.length).toBeGreaterThanOrEqual(50);
    for (const id of ids) expect(pub(facePath(id)), id).toBe(true);
    for (const id of ids) expect(pngSize(facePath(id)), id).toEqual({ w: 96, h: 96 });
  });

  test('CAST の 歩く 絵・戦闘の 絵は 一覧に あって ファイルも ある', () => {
    for (const [id, c] of Object.entries(CAST)) {
      expect(NPC_SPRITES as readonly string[], id).toContain(c.char);
      expect(TRAINER_SPRITES as readonly string[], id).toContain(c.trainer);
      expect(pub(c.char === 'player' ? 'sprites/field/player.png' : `sprites/field/chars/${c.char}.png`), c.char).toBe(true);
      expect(pub(`sprites/trainers/${c.trainer}.png`), c.trainer).toBe(true);
    }
    // 専用の 絵が できた 人は 体験版の 代わりを もう 使わない
    for (const id of ['nagame', 'kei', 'hakobe', 'ito', 'abumi', 'kuga', 'nijimi', 'yohaku_m', 'yohaku_f',
      'hishi', 'hani', 'yasuri', 'zarame', 'yumeji', 'otogi', 'touge', 'bokashi', 'tsuzuri', 'kasure', 'usuzumi', 'tabi', 'koma'] as CastId[]) {
      expect(CAST[id].char.startsWith('mh_'), id).toBe(true);
      expect(CAST[id].trainer.startsWith('mh_'), id).toBe(true);
    }
  });

  test('顔絵と 人物の 絵は ミハテの 地方の 一覧に 入り、ソラツギには 入らない', () => {
    const files = [...castFaceIds().map(facePath), 'sprites/field/chars/mh_kei.png', 'sprites/trainers/mh_kuga.png']
      .map((path, i) => ({ path, bytes: 10, rev: `r${i}` }));
    const [sora, mihate] = buildAllRegionManifests(files);
    const m = new Set(mihate.manifest.files.map((f) => f.path));
    for (const f of files) expect(m.has(f.path), f.path).toBe(true);
    expect(sora.manifest.files).toEqual([]);
    // トレーナーの face も 拾う
    const refs = regionRefs({ ...REGIONS[1], trainers: [{ id: 't', cls: 'しるべもり', name: 'アブミ', sprite: 'mh_abumi', face: 'mh_abumi_laugh', party: [], intro: '', lose: '', after: '' }], extraFaces: [] });
    expect(refPaths(refs)).toContain('sprites/faces/mh_abumi_laugh.png');
  });
});

describe('顔絵: 会話の 窓', () => {
  test('顔絵の ある ときは 左に 96×96 の 枠、窓と 文字は 右へ（画面の 中・窓の 下に そろう）', () => {
    const none = messageLayout(false);
    expect(none.box).toEqual(MSG_BOX);
    expect(none.portrait).toBeNull();
    const l = messageLayout(true);
    expect(l.portrait).toEqual(FACE_FRAME);
    expect(FACE_FRAME.w - 12).toBe(96);
    expect(FACE_FRAME.h - 12).toBe(96);
    expect(FACE_FRAME.y + FACE_FRAME.h).toBe(MSG_BOX.y + MSG_BOX.h);
    expect(FACE_FRAME.y).toBeGreaterThanOrEqual(0);
    expect(l.box.x).toBeGreaterThanOrEqual(FACE_FRAME.x + FACE_FRAME.w);
    expect(l.box.x + l.box.w).toBe(MSG_BOX.x + MSG_BOX.w);
    expect(l.textX).toBeGreaterThan(FACE_FRAME.x + FACE_FRAME.w);
    // 1 行に 全角 26 文字くらいは 入る
    expect(l.wrap).toBeGreaterThanOrEqual(26 * 16);
    expect(l.speakerX).toBeGreaterThan(FACE_FRAME.x + FACE_FRAME.w);
  });

  test('s.say の 3 つめ { face } が 会話の 画面に わたる（無い 顔絵でも 会話は 出る）', async () => {
    const { game, pushed } = fakeGame();
    const runner = new ScriptRunner(game, {} as FieldScene);
    void runner.ctx.say('こんにちは', 'ナガメ', { face: 'mh_nagame_smile' });
    void runner.ctx.say('{player}、いこう', 'ハコベ');
    expect(pushed.map((s) => s.constructor.name)).toEqual(['MessageScene', 'MessageScene']);
    const [a, b] = pushed as unknown as MessageScene[];
    expect(a.face).toBe('mh_nagame_smile');
    expect(b.face).toBeUndefined();
  });

  test('顔絵の 絵が 読めない ときは 顔絵なしで はじまる（エラーに しない）', async () => {
    const { game } = fakeGame();
    const sc = new MessageScene(game, 'テスト', undefined, 'だれか', 'no_such_face');
    await loadFace('no_such_face');
    for (let i = 0; i < FACE_WAIT_FRAMES + 2; i++) sc.update();
    expect(sc.shownFace).toBeNull();
  });
});

describe('トレーナーの カットイン', () => {
  const tr = (face?: string): TrainerDef => ({
    id: 'mh_test', cls: 'ライバル', name: 'ケイ', sprite: 'mh_kei', face,
    party: [{ species: 'ponha', level: 5 }], intro: 'しょうぶだ！', lose: 'くっ', after: '……',
  });

  test('顔絵の ある トレーナーだけ', async () => {
    expect(hasCutIn(tr('mh_kei_determined'))).toBe(true);
    expect(hasCutIn(tr())).toBe(false);
    const { game, pushed } = fakeGame();
    await trainerCutIn(game, tr());
    expect(pushed).toEqual([]);
    void trainerCutIn(game, tr('mh_kei_determined'));
    expect(pushed.map((s) => s.constructor.name)).toEqual(['CutInScene']);
  });

  test('すこしで おわる・タップで とばせる・絵が 無ければ 出さない', async () => {
    const total = CUTIN_FRAMES.in + CUTIN_FRAMES.hold + CUTIN_FRAMES.out;
    expect(total).toBeLessThanOrEqual(80);
    const { game, input } = fakeGame();
    const img = {} as HTMLImageElement;
    const faces = await import('../src/ui/faces');
    const spy = vi.spyOn(faces, 'faceNow').mockReturnValue(img);
    // ふつうは total フレームで おわる
    let done = 0;
    const a = new CutInScene(game, 'x', 'ライバル', 'ケイ', () => { done++; });
    game.scenes.push(a);
    for (let i = 0; i < total + 2; i++) a.update();
    expect(done).toBe(1);
    // タップで すぐ おわる
    const b = new CutInScene(game, 'x', 'ライバル', 'ケイ', () => { done++; });
    game.scenes.push(b);
    b.update();
    input.tap = { x: 10, y: 10 };
    b.update();
    input.tap = null;
    expect(done).toBe(2);
    expect(b.done).toBe(true);
    spy.mockRestore();
    // 絵が 無い（読めない）ときは すぐ おわる
    await loadFace('no_such_cutin');
    const c = new CutInScene(game, 'no_such_cutin', 'ライバル', 'ケイ', () => { done++; });
    game.scenes.push(c);
    c.update();
    expect(done).toBe(3);
  });

  test('startTrainerBattle: 顔絵の ある トレーナーは カットインの あとに 戦闘', async () => {
    const { startTrainerBattle } = await import('../src/battle/launch');
    const { game, pushed } = fakeGame();
    const field = { map: { id: 'x', def: { theme: 'field', area: undefined } }, weather: null, time: { minute: 600 } } as unknown as FieldScene;
    void startTrainerBattle(game, field, tr('mh_kei_determined'));
    await new Promise((r) => setTimeout(r, 0));
    expect(pushed.map((s) => s.constructor.name)).toEqual(['CutInScene']);
    // カットインを とばすと 戦闘
    const cut = pushed[0] as unknown as CutInScene;
    (cut as unknown as { finish(): void }).finish();
    await new Promise((r) => setTimeout(r, 0));
    expect(pushed.map((s) => s.constructor.name)).toEqual(['CutInScene', 'BattleScene']);
    // 顔絵の ない トレーナーは すぐ 戦闘
    const g2 = fakeGame();
    void startTrainerBattle(g2.game, field, tr());
    await new Promise((r) => setTimeout(r, 0));
    expect(g2.pushed.map((s) => s.constructor.name)).toEqual(['BattleScene']);
  });
});

describe('せっていの ページ', () => {
  const OLD = ['BGM', 'こうかおん', 'もじの はやさ', 'そうさボタン', 'たたかいの えんしゅつ', 'むずかしさ', 'しあいの ルール', 'わざの こうか',
    'じどう レポート', 'つれあるき', 'とけい', 'みちしるべ', 'この ちほうを たんまつに ほぞん'];

  test('前の せっていは ぜんぶ どれかの ページに ある（環境音の 行も）・1 ページに 入りきる', () => {
    const rows = buildSettingRows(defaultSettings(), { status: () => '', open: () => {} });
    const labels = rows.map((r) => r.label);
    for (const l of [...OLD, 'かんきょうおん']) expect(labels, l).toContain(l);
    const onPages = SETTING_PAGES.flatMap((p) => p.rows);
    expect([...onPages].sort()).toEqual(rows.map((r) => r.key).sort());
    expect(new Set(onPages).size).toBe(onPages.length);
    for (const p of SETTING_PAGES) expect(p.rows.length).toBeLessThanOrEqual(SET_ROWS_MAX);
  });

  test('札を えらぶと せっていが かわる（えらんだ 札が いまの 値に なる）', () => {
    const s = defaultSettings();
    const rows = buildSettingRows(s, { status: () => '', open: () => {} });
    for (const r of rows) {
      if (r.kind === 'option') {
        for (let i = 0; i < r.options.length; i++) {
          r.set(i);
          // しあいの ルールは むずかしさが ふつうの ときだけ えらべる
          if (r.key !== 'battleStyle') expect(r.get(), `${r.key} ${i}`).toBe(i);
        }
      } else if (r.kind === 'volume') {
        r.set(3);
        expect(r.get()).toBe(3);
      }
    }
    expect(s.ambVolume).toBeCloseTo(0.3);
  });

  test('タブと 行は 押しやすい 大きさ（40 ドット 以上）で、ページを かえると その 行が 押せる', () => {
    expect(SET_ROW).toBeGreaterThanOrEqual(40);
    SETTING_PAGES.forEach((_, k) => {
      const r = settingTabRect(k);
      expect(r.h).toBeGreaterThanOrEqual(40);
      expect(r.x + r.w).toBeLessThanOrEqual(W);
    });
    const { game, hitIds } = fakeGame();
    const sc = new SettingsScene(game, null);
    const seen = new Set<string>();
    for (let k = 0; k < SETTING_PAGES.length; k++) {
      hitIds.length = 0;
      sc.setPage(k);
      sc.update();
      for (const h of hitIds) {
        seen.add(h.id);
        if (h.id === 'set:win') continue;
        expect(h.r.h, h.id).toBeGreaterThanOrEqual(40);
        expect(h.r.y + h.r.h, h.id).toBeLessThanOrEqual(H);
      }
      for (const key of SETTING_PAGES[k].rows) expect(seen.has(`set:${key}`), key).toBe(true);
      for (let j = 0; j < SETTING_PAGES.length; j++) expect(seen.has(`set:tab:${j}`)).toBe(true);
    }
    expect(seen.has('set:textSpeed:2')).toBe(true);
    expect(seen.has('set:amb:bar')).toBe(true);
    expect(seen.has('set:back')).toBe(true);
  });
});

describe('環境音', () => {
  test('1 つ・条件つきの 並び（上から はじめに あう 行）・無い', () => {
    const day = { time: 'day', weather: 'clear' } as const;
    const night = { time: 'night', weather: 'clear' } as const;
    const rain = { time: 'night', weather: 'rain' } as const;
    expect(ambienceFor({}, day)).toBeNull();
    expect(ambienceFor({ ambience: 'waves_shore' }, night)).toEqual({ id: 'waves_shore', volume: 1 });
    const list = { ambience: [
      { id: 'rain_light', weather: ['rain', 'storm'] as const },
      { id: 'night_insects', time: ['night'] as const, volume: 0.6 },
      { id: 'wind_plains', volume: 2 },
    ] } as const;
    expect(ambienceFor(list, rain)?.id).toBe('rain_light');
    expect(ambienceFor(list, night)).toEqual({ id: 'night_insects', volume: 0.6 });
    expect(ambienceFor(list, day)).toEqual({ id: 'wind_plains', volume: 1 });
    expect(ambienceFor({ ambience: [{ id: 'campfire', time: ['night'] }] }, day)).toBeNull();
    expect(ambienceIdsOf(list)).toEqual(['rain_light', 'night_insects', 'wind_plains']);
  });

  test('環境音の ファイルが ある・マップに 書くと 地方の 一覧に 入る', () => {
    for (const id of AMBIENCE_IDS) {
      expect(pub(`audio/amb/${id}.m4a`), id).toBe(true);
      expect(pub(`audio/amb/${id}.json`), id).toBe(true);
    }
    const map = { id: 'm', name: 'm', theme: 'field', bgm: 'mh_plains', rows: ['.'], ambience: [{ id: 'night_insects', time: ['night'] }, { id: 'wind_plains' }] } as const;
    const refs = regionRefs({ ...REGIONS[1], maps: [map as never], extraFiles: [] });
    const paths = refPaths(refs);
    expect(paths).toContain('audio/amb/night_insects.m4a');
    expect(paths).toContain('audio/amb/wind_plains.json');
  });
});

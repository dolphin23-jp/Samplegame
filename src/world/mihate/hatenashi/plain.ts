/**
 * ハテナシの はら（`hatenashi`。96×80。docs/v2/WORLD.md §4.5・STORY.md §11.19〜§11.22）。
 * どこまでも ひらけた 草の 海。地形は コードで 描く（grid.ts）。
 *  - かぜみち A（西 x=14〜15）・B（東 x=82〜83）: 朝・昼は 北へ、夕・夜は 南へ。花の 輪で とまる・よこぎる。
 *  - かぜみち C（ひとつ岩を まわる 輪。霧が 晴れてから）: 朝は 右まわり、夕は 左まわり。
 *  - ひとつ岩の まよい霧（はりばこの はりが 道を さす）と ヨハク団の できごと（events.ts）。
 *  - 見える 群れ（ハネコマ・アシナミ）、北の おかの ぬし（Lv 24・証が ないと 知らせ）、めじるし 7。
 */
import type { MapDef, MapObj, WindDef } from '../../types';
import { CAST } from '../cast';
import { herdMon, item, person, prop, sign } from './common';
import { fogEntryScript, guardScript, nushiNearScript, rockScript, stoneScript, tabiIntroScript, yohakuScript, youngNScript, youngSwScript, shirubeScript, stormTreeScript } from './events';
import { HF, LM } from './flags';
import { Grid, noise, smooth } from './grid';
import { sp } from '../planned';

export const HA_W = 96;
export const HA_H = 80;

/** つなぎ目 */
export const HA_WEST = { x: 0, y: 56 };
export const HA_EAST = { x: 95, y: 28 };
export const HA_SOUTH = { x: 60, y: 79 };

/** かぜみち（朝・昼は 北、夕・夜は 南） */
const UP_DOWN = { morning: 'up', day: 'up', evening: 'down', night: 'down' } as const;
export const WIND_A = { x: 14, y: 8, w: 2, h: 63 };
export const WIND_B = { x: 82, y: 12, w: 2, h: 55 };
/** A の 花の 輪（よこぎる 所・おりる 所） */
export const RINGS_A = [{ x: 14, y: 8, w: 2, h: 3 }, { x: 14, y: 33, w: 2, h: 3 }, { x: 14, y: 55, w: 2, h: 3 }, { x: 14, y: 68, w: 2, h: 3 }];
export const RINGS_B = [{ x: 82, y: 12, w: 2, h: 3 }, { x: 82, y: 27, w: 2, h: 3 }, { x: 82, y: 44, w: 2, h: 3 }, { x: 82, y: 64, w: 2, h: 3 }];

/** ひとつ岩の まわり（霧の 晴れた 所）と 霧 */
export const ROCK_CLEAR = { x: 42, y: 20, w: 13, h: 11 };
export const FOG_RECT = { x: 36, y: 14, w: 25, h: 27 };
export const FOG_START = { x: 48, y: 40 };
/** 霧の 正しい 道（4 マス はなして 折りかえす。まわり 1 マスまで よい） */
export const FOG_ROUTE = 'uuu' + 'lllllll' + 'uuuu' + 'rrrrrrrrrrrrr' + 'uuu';
export const FOG_BACK = { x: 48, y: 42 };

/** いしの わの たていし */
const STONE_RING: [number, number][] = [[7, 59], [10, 60], [12, 62], [10, 68], [7, 69], [4, 68], [2, 66], [2, 62], [4, 60]];

/** 輪の 道 C（ひとつ岩の まわり。朝 右まわり・夕 左まわり。角は 時間で 向きが かわる） */
function ringC(): WindDef[] {
  const L = 43;
  const R = 53;
  const T = 21;
  const B = 29;
  const show = { showIf: HF.inc };
  const stops = [{ x: 48, y: T }, { x: 48, y: B }, { x: L, y: 25 }, { x: R, y: 25 }];
  const w = (x: number, y: number, ww: number, hh: number, m: 'up' | 'down' | 'left' | 'right', e: 'up' | 'down' | 'left' | 'right'): WindDef =>
    ({ x, y, w: ww, h: hh, dir: { morning: m, evening: e }, stops, ...show });
  return [
    w(L + 1, T, R - L - 1, 1, 'right', 'left'),
    w(R, T + 1, 1, B - T - 1, 'down', 'up'),
    w(L + 1, B, R - L - 1, 1, 'left', 'right'),
    w(L, T + 1, 1, B - T - 1, 'up', 'down'),
    // 角
    w(L, T, 1, 1, 'right', 'down'),
    w(R, T, 1, 1, 'down', 'left'),
    w(R, B, 1, 1, 'left', 'up'),
    w(L, B, 1, 1, 'up', 'right'),
  ];
}

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(HA_W, HA_H, '.');
  // 草の いろの むら・背の 高い 草の 群れ・花
  g.paint(',', (x, y) => smooth(x, y, 6, 3) > 0.55);
  g.paint('"', (x, y) => smooth(x, y, 7, 11) > 0.64 || (smooth(x, y, 3, 12) > 0.8 && noise(x, y, 4) > 0.3));
  g.paint('*', (x, y) => noise(x, y, 5) > 0.975, '.,');
  // まわりの 森（ふちの 厚さが ゆれる）
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, HA_W - 1 - x, HA_H - 1 - y);
    return d < 2 || (d < 4 && smooth(x, y, 4, 21) > 0.58);
  });
  // ところどころの 木の かたまりと 岩
  g.paint('T', (x, y) => smooth(x, y, 5, 31) > 0.86 && noise(x, y, 6) > 0.25);
  g.paint('o', (x, y) => noise(x, y, 7) > 0.993, '.,"');

  // 北の おか（y 2〜11 の 台地。南の ふちは 段差 y=12。西と 東の はしから のぼれる）
  g.rect(20, 2, 58, 10, '.');
  g.paint(',', (x, y) => smooth(x, y, 5, 41) > 0.5, '.');
  g.paint('*', (x, y) => noise(x, y, 8) > 0.9, '.,');
  g.paint('"', (x, y) => smooth(x, y, 4, 42) > 0.72, '.,*');
  g.rect(22, 12, 54, 1, 'v');
  g.rect(19, 2, 1, 11, '.');
  g.rect(78, 2, 1, 11, '.');
  // おかの 上の 段（よじのぼりづな）: 岩の かべと のぼり場
  g.rect(58, 2, 7, 3, '.').rect(58, 4, 7, 1, 'o').set(61, 4, 'V');
  // 北東の 草の 奥（群れの 先がしらに ついて 走ると 着く。南の 段差で 出る）
  g.rect(84, 3, 9, 7, 'T').rect(86, 4, 6, 5, '"').rect(87, 5, 3, 2, '.').rect(86, 9, 6, 1, 'v');

  // 道（わだち）: 西の 入口 → ハテナシの まんなか → 東の ワダチ。南の すすきみちへ 分かれる
  g.path([[0, 56], [28, 56], [28, 48], [78, 48], [78, 28], [95, 28]], '=', 1);
  g.path([[48, 48], [48, 41]], '=', 1);
  g.path([[60, 48], [60, 79]], '=', 1);
  g.path([[78, 40], [86, 40]], '=', 1);
  // 入口の ふち（森を あける）
  g.rect(0, 55, 3, 3, '.').rect(0, 56, 3, 1, '=');
  g.rect(92, 27, 4, 3, '.').rect(92, 28, 4, 1, '=');
  g.rect(59, 76, 3, 4, '.').rect(60, 76, 1, 4, '=');
  // 道の すぐ わきの 木は はらう（木の 絵が 道に かぶさらない ように。森の ふちは のこす）
  const road: [number, number][] = [];
  for (let y = 0; y < HA_H; y++) for (let x = 0; x < HA_W; x++) if (g.get(x, y) === '=') road.push([x, y]);
  for (const [x, y] of road) {
    for (let j = y - 1; j <= y + 2; j++) for (let i = x - 1; i <= x + 1; i++) {
      const edge = Math.min(i, j, HA_W - 1 - i, HA_H - 1 - j);
      if (edge >= 2 && g.get(i, j) === 'T') g.set(i, j, ',');
    }
  }

  // おがわ（北東から 南へ。ひとつ岩の 霧の 東を ながれ、南の 池へ）
  const stream: [number, number][] = [[73, 0], [73, 12], [69, 22], [69, 34], [72, 42], [72, 50], [64, 54], [56, 58]];
  g.path(stream, '~', 2);
  g.ellipse(53, 61, 6, 3.5, '~');
  g.ellipse(53, 61, 7.5, 5, 's', '.,"*');
  // 上流の いずみ（うきぐ で 行く。まわりは 木）
  g.rect(72, 0, 4, 1, 'T');
  // 橋（道が おがわを わたる 所）
  g.paint('b', (x, y) => g.get(x, y) === '~' && (y === 48 || x === 60) && (x >= 56 && x <= 76));

  // かぜみち A・B（くさを ならした 道。花の 輪の マスは 花）
  for (const w of [WIND_A, WIND_B]) g.rect(w.x, w.y, w.w, w.h, '.');
  for (const r of [...RINGS_A, ...RINGS_B]) g.rect(r.x, r.y, r.w, r.h, '*');
  // A・B の 両わきは 草を ひくく（風の 流れが 見える）
  g.rect(13, 8, 1, 63, ',', '"T').rect(16, 8, 1, 63, ',', '"T').rect(81, 12, 1, 55, ',', '"T').rect(84, 12, 1, 55, ',', '"T');
  // A・B を 道が よこぎる 所
  g.rect(14, 56, 2, 1, '=').rect(82, 28, 2, 1, '=');

  // 霧の 中（ひとつ岩の まわり）: 木を はらい、道の まわりは ひらく
  g.rect(FOG_RECT.x, FOG_RECT.y, FOG_RECT.w, FOG_RECT.h, '"', 'To');
  g.rect(ROCK_CLEAR.x, ROCK_CLEAR.y, ROCK_CLEAR.w, ROCK_CLEAR.h, '.');
  g.paint(',', (x, y) => noise(x, y, 9) > 0.6, '.');
  g.rect(FOG_START.x, FOG_START.y, 1, 3, '.');

  // 風の門（おかの 上。たていしの あいだに しるべいし、とげの しげみ）
  g.rect(26, 4, 9, 6, '.').set(29, 7, 'B').set(31, 7, 'B').set(29, 8, 'B').set(31, 8, 'B');
  // いしの わ（南西）: 石の 輪の 中は ひらく
  g.ellipse(7, 64, 5, 5, '.', '.,"*To');
  g.rect(12, 63, 2, 3, '.');
  for (const [x, y] of STONE_RING) g.set(x, y, '.');
  // ひとり木（東）
  g.rect(84, 37, 7, 7, '"').rect(85, 40, 5, 2, '.');
  // 砂丘（南東。やわらかい すな ＝ のりくら）
  g.ellipse(76, 64, 5.5, 4, 'd', '.,"*oT');
  g.ellipse(76, 64, 6.5, 5, 's', '.,"*o');
  // 野営地（南西の 夜の たき火・のえいち）
  g.rect(17, 70, 8, 5, '.').rect(17, 72, 1, 1, ',');
  // 西の 入口の 広場
  g.rect(2, 52, 10, 7, '.', '"To,*');
  g.rect(3, 56, 9, 1, '=');
  return g.rows();
}

// ------------------------------------------------------------ もの
const M = 'hatenashi';

function objects(): MapObj[] {
  const o: MapObj[] = [];
  // ---- 立て札・めじるし
  o.push(
    sign(4, 54, 'ハテナシの はら\nかぜの みちが はしる くさの うみ'),
    sign(18, 13, 'この さき きたの おか\nぬしの すみか。 ちかよるべからず'),
    prop('rune_stone', 46, 6, { text: 'おかの うえから はらが みわたせる。\nかぜみちが きらきら ひかって いる。', landmark: LM.kitanooka }),
    sign(70, 47, 'きたひがしから ながれて くる\nすきとおった おがわ。', { landmark: LM.ogawa }),
    sign(76, 63, 'やわらかい すなの おか。\nのりくらで やっと のぼれた。', { landmark: LM.sunaoka, style: 'none' }),
  );

  // ---- 風の門（しるべいし 2・はぐれた 子）
  o.push(
    prop('standing_stone', 28, 6, { text: 'ふたつの たていしの あいだを\nかぜが ごうごうと ぬけていく。', landmark: LM.kazenomon }),
    prop('standing_stone', 32, 6, { text: 'ふたつの たていしの あいだを\nかぜが ごうごうと ぬけていく。', landmark: LM.kazenomon }),
    prop('shirube_stone', 30, 6, { script: shirubeScript('n') }),
    { kind: 'npc', id: 'young_n', x: 30, y: 7, sprite: 'mon:hanekoma', facing: 'down', move: 'look', showIf: HF.asked, hideIf: HF.youngN,
      script: youngNScript },
  );
  // ---- いしの わ（しるべいし 3・いしぶみ・夜の かくし道具）
  STONE_RING.forEach(([x, y], i) => o.push(prop('standing_stone', x, y, {
    script: async (s) => {
      if (i === 3 && s.time() === 'night') { await s.say('いしの すきまで なにかが\nほのかに ひかって いる。'); return; }
      await s.say('まるく ならんだ ふるい たていし。\nかぜが いしの あいだを うたう。');
      await s.landmark(LM.ishinowa);
    },
  })));
  o.push(
    prop('shirube_stone', 6, 64, { script: shirubeScript('sw') }),
    prop('stone_tablet', 7, 61, { script: async (s) => {
      await s.say('いしの わの まんなかの いしぶみ。');
      await s.say('『かぜの とおりみち。\nひとは ふまず、 そらへ かえす』');
    } }),
    { kind: 'npc', id: 'young_sw', x: 7, y: 64, sprite: 'mon:hanekoma', facing: 'right', move: 'still', showIf: HF.asked, hideIf: HF.youngSw,
      script: youngSwScript },
    item(M, 1, 9, 67, 'good_capsule', { hidden: true, when: { time: ['night'] } }),
  );

  // ---- ひとつ岩（霧の できごと）
  o.push(
    prop('big_rock', 47, 24, { w: 3, h: 2, script: rockScript }),
    // ぬかれた しるべいし（ころがっている）→ たてなおす
    prop('boulder', 51, 26, { hideIf: HF.st1, script: stoneScript }),
    prop('shirube_stone', 51, 26, { showIf: HF.st1, text: 'たてなおした しるべいし。\nてっぺんに そくずいんの しるしが ある。' }),
    prop('lantern', 45, 27, { hideIf: HF.gruntsBeaten }),
    { kind: 'npc', id: 'grunt_a', x: 47, y: 27, sprite: CAST.yohaku_m.char, facing: 'down', move: 'still', hideIf: HF.gruntsBeaten },
    { kind: 'npc', id: 'grunt_b', x: 49, y: 27, sprite: CAST.yohaku_f.char, facing: 'down', move: 'still', hideIf: HF.gruntsBeaten },
    { kind: 'npc', id: 'hakobe_fog', x: 54, y: 30, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_ha_never' },
    { kind: 'npc', id: 'abumi_fog', x: 58, y: 26, sprite: CAST.abumi.char, facing: 'left', move: 'still', showIf: 'mh_ha_never' },
    { kind: 'trigger', x: ROCK_CLEAR.x, y: ROCK_CLEAR.y + ROCK_CLEAR.h - 1, w: ROCK_CLEAR.w, h: 1, showIf: HF.asked, hideIf: HF.gruntsBeaten, script: yohakuScript },
    // 霧の 入口
    { kind: 'npc', id: 'fog_guard', x: 48, y: 41, sprite: 'guard', facing: 'down', move: 'still', hideIf: HF.asked, script: guardScript },
    { kind: 'npc', id: 'fog_guard2', x: 47, y: 42, sprite: 'guard', facing: 'right', move: 'still', showIf: HF.asked, script: guardScript },
    { kind: 'trigger', x: FOG_START.x, y: FOG_START.y, w: 1, h: 1, showIf: HF.asked, hideIf: HF.fogSeen, script: fogEntryScript },
  );

  // ---- 北の おかの ぬし
  o.push(
    { kind: 'symbol', x: 40, y: 4, species: 'ashinami', level: 24, flag: HF.nushi, legend: false,
      text: 'グルルル……！\nおおきな アシナミが たちはだかった！',
      warn: { badges: 1, text: '…… おおきな けものの けはい。\nいまは まだ はやい かも しれない。' } },
    { kind: 'trigger', x: 36, y: 2, w: 9, h: 8, hideIf: HF.nushiNear, script: nushiNearScript },
    item(M, 2, 62, 2, 'pp_spring'),
  );

  // ---- ひとり木（雷雨の よるの ぬし。依頼 Q23）
  o.push(
    prop('lone_tree', 86, 40, { w: 3, h: 1, text: 'はらの まんなかに たつ ひとり木。\nかみなりの あとが のこっている。', landmark: LM.hitorigi }),
    { kind: 'trigger', x: 84, y: 41, w: 7, h: 3, when: { time: ['night'], weather: ['storm'] }, hideIf: HF.q23Seen, script: stormTreeScript },
    item(M, 3, 89, 39, 'thunder_stone', { hidden: true, when: { weather: ['storm'] } }),
  );

  // ---- 人（時間で かわる）
  o.push(
    person(21, 44, 'oldman', { id: 'herd_watcher', when: { time: ['morning', 'day'] }, script: async (s) => {
      if (s.has('norikura')) {
        await s.say('のりくらが あるなら むれと\nならんで はしって ごらん。', 'おじさん');
        await s.say('むれの さきがしらが\nおくの くさむらへ つれて いって くれる。', 'おじさん');
        return;
      }
      await s.say('むれは ゆっくり あるいてる\nように みえて、 けっこう はやいぞ。', 'おじさん');
      await s.say('ぶつかると むれの 1ぴきが\nむかって くる。 きを つけな。', 'おじさん');
    } }),
    person(42, 58, 'girl', { when: { time: ['evening'] }, text: 'ゆうがたに なると はなが ひらいて\nはなの いきものが あつまるの。' }),
    person(20, 71, 'hiker', { when: { time: ['night'] }, script: async (s) => {
      await s.say('よるの ハテナシは ほしが すごいぞ。\nそらに おちて いきそうだ。', 'たびびと');
      await s.say('…… ただ、 ひとつ いわの ほうは\nきりで ほしが みえないがね。', 'たびびと');
    } }),
    prop('campfire', 21, 72),
    prop('wagon', 18, 71, { w: 2, h: 1 }),
    person(23, 72, 'man', { id: 'noeichi', facing: 'left', move: 'still', text: 'ワダチの きゃらばんの もんだ。\nのえいちで むれの ばんを してる。' }),
    prop('firewood', 24, 70),
  );

  // ---- 西の 入口（タビ）
  o.push(
    { kind: 'npc', id: 'tabi_intro', x: 12, y: 56, sprite: CAST.tabi.char, facing: 'left', move: 'still', showIf: 'mh_ha_never' },
    { kind: 'trigger', x: 1, y: 55, w: 2, h: 3, hideIf: HF.metTabi, script: tabiIntroScript },
  );

  // ---- 群れ（見える 群れ。ぶつかると 1 匹と 勝負。先がしらは のりくらで いっしょに 走る）
  const young: [number, number] = [10, 14];
  const adult: [number, number] = [15, 17];
  o.push(
    herdMon(28, 28, 'hanekoma', young), herdMon(30, 30, 'hanekoma', young), herdMon(27, 31, 'hanekoma', young), herdMon(31, 27, 'ashinami', adult),
    herdMon(24, 42, 'hanekoma', young), herdMon(26, 44, 'hanekoma', young), herdMon(22, 40, 'hanekoma', young),
    herdMon(63, 38, 'hanekoma', young), herdMon(65, 40, 'hanekoma', young), herdMon(62, 42, 'hanekoma', young),
    herdMon(64, 35, 'ashinami', adult, {
      id: 'herd_lead',
      herd: { species: 'ashinami', level: adult, lead: { x: 88, y: 7, facing: 'down', text: 'むれは ふかい くさの おくで\nあしを とめた。 …… なにか おちてる！' } },
    }),
    herdMon(88, 52, 'hanekoma', young), herdMon(90, 55, 'hanekoma', young), herdMon(86, 56, 'hanekoma', young),
    herdMon(38, 66, 'hanekoma', young), herdMon(41, 68, 'hanekoma', young), herdMon(36, 70, 'hanekoma', young), herdMon(43, 65, 'hanekoma', young),
    herdMon(40, 71, 'ashinami', adult),
  );
  // 群れの 先がしらに ついて 来た 先（北東の 草の 奥）
  o.push(item(M, 4, 89, 5, 'grow_candy'));

  // ---- トレーナー
  o.push(
    { kind: 'trainer', x: 18, y: 34, trainer: 'mh_ha_soyo', sprite: 'mh_rider', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 34, y: 31, trainer: 'mh_ha_nobu', sprite: 'mh_herder', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 26, y: 62, trainer: 'mh_ha_take', sprite: 'boy', facing: 'up', sight: 3 },
    { kind: 'trainer', x: 44, y: 60, trainer: 'mh_ha_yuri', sprite: 'mh_flowergirl', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 56, y: 51, trainer: 'mh_ha_kurumi', sprite: 'mh_apprentice_f', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 7, y: 53, trainer: 'mh_ha_kanematsu', sprite: 'mh_merchant', facing: 'down', sight: 0 },
    { kind: 'trainer', x: 79, y: 20, trainer: 'mh_ha_asa', sprite: 'mh_rider', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 64, y: 28, trainer: 'mh_ha_pair', sprite: 'mh_rider', facing: 'down', sight: 3 },
    { kind: 'trainer', x: 65, y: 28, trainer: 'mh_ha_pair', id: 'mh_ha_pair_2', sprite: 'mh_rider', facing: 'down', sight: 3 },
  );

  // ---- 道具（草むらに 5・ふわふわの け 6・ほか）
  o.push(
    item(M, 5, 24, 22, 'drop_s', { count: 2 }),
    item(M, 6, 58, 66, 'capsule', { count: 3 }),
    item(M, 7, 32, 52, 'repel_s', { hidden: true }),
    item(M, 8, 66, 20, 'good_capsule', { hidden: true }),
    item(M, 9, 12, 40, 'drop_m', { hidden: true }),
    item(M, 10, 88, 66, 'cure_par', { hidden: true }),
    item(M, 11, 50, 72, 'drop_m', { hidden: true }),
    item(M, 12, 30, 40, 'herd_fluff', { hidden: true }),
    item(M, 13, 26, 46, 'herd_fluff', { hidden: true }),
    item(M, 14, 62, 37, 'herd_fluff', { hidden: true }),
    item(M, 15, 44, 69, 'herd_fluff', { hidden: true }),
    item(M, 16, 90, 53, 'herd_fluff', { hidden: true }),
    item(M, 17, 34, 26, 'herd_fluff', { hidden: true }),
    // 砂丘（のりくら）2 つ・上流の いずみ（うきぐ）
    item(M, 18, 74, 62, 'good_capsule', { count: 2 }),
    item(M, 19, 79, 66, 'drop_m'),
    item(M, 20, 74, 1, 'water_stone'),
  );
  return o;
}

const OBJECTS = objects();

/** 人・置き物の 足もとの 木や 岩は 草に する（地形は ゆらぎで 描くので かさなる ことが ある） */
function clearUnder(rows: string[], objs: MapObj[]): string[] {
  const g = rows.map((r) => [...r]);
  for (const o of objs) {
    if (o.kind === 'building' || o.kind === 'trigger' || (o.kind === 'item' && o.hidden)) continue;
    if ('To'.includes(g[o.y]?.[o.x] ?? '')) g[o.y][o.x] = '.';
  }
  return g.map((r) => r.join(''));
}

export const HATENASHI: MapDef = {
  id: 'hatenashi', name: 'ハテナシの はら', theme: 'field', bgm: 'mh_plains', bgmNight: 'mh_plains_night', area: 'prairie', battleBg: 'field',
  // 風の 音（夜は 虫・雨の 日は 雨）
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'wind_plains', volume: 0.8 }],
  rows: clearUnder(terrain(), OBJECTS),
  objects: OBJECTS,
  warps: [
    { x: HA_WEST.x, y: HA_WEST.y, to: 'sokusen4', tx: 38, ty: 6, entry: 'from_hatenashi' },
    { x: HA_EAST.x, y: HA_EAST.y, to: 'wadachi', tx: 1, ty: 20, entry: 'from_hatenashi' },
    { x: HA_SOUTH.x, y: HA_SOUTH.y, to: 'sokusen5', tx: 20, ty: 1, entry: 'from_hatenashi' },
  ],
  entries: {
    from_sokusen4: { x: 1, y: 56, facing: 'right' },
    from_wadachi: { x: 94, y: 28, facing: 'left' },
    from_sokusen5: { x: 60, y: 78, facing: 'up' },
  },
  townMap: { x: 0.72, y: 0.42 },
  winds: [
    { ...WIND_A, dir: UP_DOWN, stops: RINGS_A },
    { ...WIND_B, dir: UP_DOWN, stops: RINGS_B },
    ...ringC(),
  ],
  windText: {
    flag: HF.windRide, ride: ['ビュウウウ……！\n{player}は かぜに はこばれた！'],
    stopFlag: HF.windStop, stop: ['はなの わの ところで\nかぜが ゆるんだ。'],
  },
  fogs: [
    // ワダチで わけを きく まえ: 霧の 中は どこも まよう（みはりも 入口を ふさぐ）
    { ...FOG_RECT, start: FOG_START, route: '', slack: 0, back: { ...FOG_BACK, facing: 'down' }, hideIf: HF.asked,
      lost: ['…… きが つくと きりの\nいりぐちに もどっていた。'] },
    { ...FOG_RECT, start: FOG_START, route: FOG_ROUTE, slack: 1, clear: ROCK_CLEAR, back: { ...FOG_BACK, facing: 'down' }, needle: 'harikobako',
      showIf: HF.asked, hideIf: HF.inc,
      lost: ['…… きが つくと きりの\nいりぐちに もどっていた。'],
      first: { flag: HF.fogLost, text: ['はりの さす ほうへ\nすすんで みよう。'] } },
  ],
  rate: 1 / 12,
  encounters: {
    grass: [
      { species: 'hanekoma', min: 10, max: 13, weight: 25 },
      { species: 'kayane', min: 10, max: 13, weight: 15, time: ['morning', 'day', 'evening'] },
      { species: 'piichiku', min: 10, max: 12, weight: 10, time: ['morning', 'day'] },
      { species: 'itomaki_mihate', min: 10, max: 13, weight: 18, time: ['morning'] },
      { species: 'pettan', min: 10, max: 13, weight: 10 },
      { species: 'hashiriko', min: 10, max: 12, weight: 8, time: ['day'] },
      { species: 'watabo', min: 10, max: 13, weight: 22, time: ['evening'] },
      { species: 'urinbo', min: 11, max: 14, weight: 22, time: ['night'] },
      { species: 'kosodoro', min: 11, max: 13, weight: 12, time: ['night'] },
      { species: 'mokumoku', min: 11, max: 14, weight: 15, weather: ['rain', 'storm'] },
      { species: 'kazaguru', min: 10, max: 13, weight: 6, time: ['morning', 'day'] },
      { species: 'hitsujigumo', min: 12, max: 14, weight: 3 },
    ],
  },
  zones: [
    // まんなか（Lv 12〜16）
    { x: 20, y: 14, w: 60, h: 50, encounters: { grass: [
      { species: 'hanekoma', min: 12, max: 15, weight: 25 },
      { species: 'kayane', min: 12, max: 15, weight: 12, time: ['morning', 'day', 'evening'] },
      { species: 'hozumi', min: 14, max: 16, weight: 4, time: ['day', 'evening'] },
      { species: 'agehibari', min: 14, max: 16, weight: 8, time: ['day'] },
      { species: 'itomaki_mihate', min: 12, max: 15, weight: 15, time: ['morning'] },
      { species: 'pettan', min: 12, max: 15, weight: 10 },
      { species: 'watabo', min: 12, max: 15, weight: 20, time: ['evening'] },
      { species: 'urinbo', min: 12, max: 16, weight: 20, time: ['night'] },
      { species: 'kosodoro', min: 12, max: 15, weight: 12, time: ['night'] },
      { species: 'yakkodako', min: 13, max: 16, weight: 6, time: ['morning', 'day'] },
      { species: 'mokumoku', min: 12, max: 15, weight: 15, weather: ['rain', 'storm'] },
      { species: 'hitsujigumo', min: 13, max: 16, weight: 4 },
    ] } },
    // かぜみちの そば（風に 乗る 子が ふえる）
    { x: 12, y: 8, w: 6, h: 63, encounters: { grass: [
      { species: 'itomaki_mihate', min: 10, max: 14, weight: 30, time: ['morning', 'day'] },
      { species: 'kazaguru', min: 10, max: 14, weight: 25, time: ['morning', 'day'] },
      { species: 'yakkodako', min: 11, max: 14, weight: 10 },
      { species: 'hanekoma', min: 10, max: 13, weight: 15 },
      { species: 'urinbo', min: 11, max: 14, weight: 20, time: ['evening', 'night'] },
    ] } },
    { x: 80, y: 12, w: 6, h: 55, encounters: { grass: [
      { species: 'itomaki_mihate', min: 11, max: 14, weight: 30, time: ['morning', 'day'] },
      { species: 'kazaguru', min: 11, max: 14, weight: 25, time: ['morning', 'day'] },
      { species: 'yakkodako', min: 11, max: 14, weight: 10 },
      { species: 'hanekoma', min: 11, max: 14, weight: 15 },
      { species: 'kosodoro', min: 11, max: 14, weight: 20, time: ['evening', 'night'] },
    ] } },
    // 北の おか（奥。Lv 14〜19）
    { x: 19, y: 2, w: 60, h: 10, encounters: { grass: [
      { species: 'hanekoma', min: 14, max: 17, weight: 20 },
      { species: 'agehibari', min: 15, max: 18, weight: 15, time: ['morning', 'day'] },
      { species: 'kazaguru', min: 15, max: 18, weight: 15, time: ['morning', 'day'] },
      { species: 'yakkodako', min: 15, max: 18, weight: 12 },
      { species: 'hitsujigumo', min: 15, max: 18, weight: 8 },
      { species: 'fuusha', min: 17, max: 19, weight: 4, time: ['day'] },
      { species: 'ashinami', min: 16, max: 19, weight: 5 },
      { species: 'urinbo', min: 15, max: 18, weight: 20, time: ['evening', 'night'] },
    ] } },
    // 北東の 草の 奥（群れと 走った 先）
    { x: 84, y: 3, w: 9, h: 7, encounters: { grass: [
      { species: 'hitsujigumo', min: 15, max: 18, weight: 40 },
      { species: 'ashinami', min: 15, max: 18, weight: 30 },
      { species: 'agehibari', min: 15, max: 18, weight: 30 },
    ] } },
    // 霧の 中（霧の できごとの 間だけ。霧の 中にしか いない 子 ＝ 仮に モクモク）
    { x: FOG_RECT.x, y: FOG_RECT.y, w: FOG_RECT.w, h: FOG_RECT.h, rate: 1 / 8, hideIf: HF.inc, encounters: { grass: [
      { species: sp('hanegai', 'mokumoku'), min: 12, max: 14, weight: 60 },
      { species: 'hanekoma', min: 11, max: 13, weight: 40 },
    ] } },
  ],
};

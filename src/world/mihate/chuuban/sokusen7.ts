/**
 * 7ばん そくせん だんだんざか（`sokusen7`。40×64。docs/v2/WORLD.md §4.7・STORY.md §5.3 M4）。
 * ヒトスジがわの きたぎし（みなみ）から 高原の ヨツツジ（きた）へ。いわの かべで くぎられた 4 だんの だんだん畑の ような 坂を
 * つづら折りに のぼる。だんの ふちの だんさ（v）は とびおりる ちかみち（かえりみち）。
 * ひがしの だんに ほらあな（ソコゾラへの 入口。いまは しらべちゅう）。うえの だんで 院の でんれい（M4）。
 */
import type { MapDef, Script } from '../../types';
import { item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { sp } from '../planned';
import { LMC, MD } from './flags';

const M = 'sokusen7';

/** だんの かべ（y）と、つづら折りの 口（x） */
const WALLS: [number, number][] = [[52, 30], [40, 9], [28, 30], [16, 9]];

function terrain(): string[] {
  const g = new Grid(40, 64, 'g');
  g.paint('.', (x, y) => smooth(x, y, 5, 901) > 0.45);
  g.paint(',', (x, y) => smooth(x, y, 4, 902) > 0.7, '.');
  // ふちの いわやま
  g.paint('o', (x, y) => {
    const d = Math.min(x, 39 - x);
    return d < 2 || (d < 3 && smooth(x, y, 3, 903) > 0.5);
  });
  g.paint('T', (x, y) => (x < 4 || x > 35) && noise(x, y, 904) > 0.55, 'g.,');
  g.rect(0, 62, 40, 2, 'o').rect(0, 0, 40, 2, 'o');
  // だんの かべ（いわ 2 だん）。口は 2 マス。まんなかは とびおりる だんさ（v。うえの だんから したへ）
  for (const [y, gap] of WALLS) {
    g.rect(2, y - 1, 36, 2, 'o');
    g.rect(14, y - 1, 12, 1, 'g').rect(14, y, 12, 1, 'v');
    g.rect(gap, y - 1, 2, 2, '=');
  }
  // くさむら（だんごと）
  g.ellipse(10, 57, 4, 2, '"', 'g.,').ellipse(28, 45, 4, 2, '"', 'g.,').ellipse(12, 33, 4, 2, '"', 'g.,');
  g.ellipse(26, 21, 4, 2, '"', 'g.,').ellipse(14, 9, 3, 2, '"', 'g.,');
  // つづら折りの みち
  g.path([[19, 63], [19, 56], [30, 56], [30, 46], [9, 46], [9, 34], [30, 34], [30, 22], [9, 22], [9, 10], [19, 10], [19, 0]], '=', 2);
  // ほらあなの まえ（ひがしの 3だんめ）
  g.rect(31, 30, 5, 5, 'g');
  // みはらし（うえの だんの にし）
  g.rect(4, 3, 6, 5, '.');
  return g.rows();
}

const miharashi: Script = async (s) => {
  await s.say('だんだんざかの みはらし。\nみなみに ヒトスジがわが ひかって みえる。');
  await s.say('かわの むこうに わたし、\nそして ずっと とおくに モトイ……。');
  await s.landmark(LMC.miharashi);
};

const caveGuard: Script = async (s) => {
  const n = 'しらべやく';
  s.set(MD.caveSeen);
  await s.say('この ほらあなは ちかの まち\nソコゾラへ つづく らしい。', n);
  if (s.flag('mh_hub2_arrived')) {
    await s.say('くずれは かたづいたよ。\nおくは まっくら だから きを つけて。', n);
    await s.say('ちかの まちの ひとは「そこの そら」\nって よぶ てんじょうを みあげて くらす らしい。', n);
    return;
  }
  await s.say('いまは なかが くずれて いて\nしらべちゅう。 まだ はいれないよ。', n);
};

/** 院の でんれい（M4。高原の ふちで 北の 区域の 説明。いちど だけ） */
const courier: Script = async (s) => {
  if (s.flag(MD.courier)) return;
  s.set(MD.courier);
  const n = 'いんの でんれい';
  s.show('courier', 21, 7);
  s.face('courier', 'left');
  s.face('player', 'right');
  await s.say('{player}さん ですね！\nそくずいんの でんれい です！', n);
  await s.say('いんちょうから ことづけ です。\n「ヨツツジの ぶんしょへ よれ」', n);
  await s.say('ヨツツジから よっつの みちが でて\nいます。 にしは すなの イサゴ。', n);
  await s.say('ひがしは ゆきの ネユキの もり。\nみなみの ちかは ソコゾラ。', n);
  await s.say('どこも ヨハクだんの うわさが あって\nいんでも しらべて いる ところ です。', n);
  await s.say('わたしは モトイへ もどります！\nどうか おきを つけて！', n);
  await s.move('courier', 'dddd', { speed: 2 });
  s.hide('courier');
};

export const SOKUSEN7: MapDef = {
  id: M, name: '7ばん そくせん だんだんざか', theme: 'mountain', bgm: 'mh_route_b', area: 'hub2', battleBg: 'mountain',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night'] }, { id: 'wind_plains', volume: 0.6 }],
  rows: terrain(),
  objects: [
    sign(21, 61, '7ばん そくせん だんだんざか\nみなみ ヒトスジがわ ・ きた ヨツツジ'),
    sign(21, 3, 'この さき ヨツツジ\nよっつの みちの まじわる まち'),
    // ソコゾラへの ほらあな（ヨツツジに 着くまでは しらべちゅう。着いたら ソコゾラ いりぐちどうへ。entry from_sokusen7）
    { kind: 'building', x: 32, y: 29, sprite: 'cave_mouth', hideIf: 'mh_hub2_arrived', locked: 'ほらあなの おくは くずれていて\nなわが はってある。 いまは はいれない。' },
    { kind: 'building', x: 32, y: 29, sprite: 'cave_mouth', showIf: 'mh_hub2_arrived', to: 'sokozora_gate', tx: 37, ty: 30 },
    person(31, 32, 'worker', { id: 'cave_worker', facing: 'right', move: 'still', script: caveGuard }),
    prop('bench', 6, 5, { script: miharashi }),
    prop('lone_tree', 8, 4),
    prop('boulder', 24, 37), prop('boulder', 14, 49), prop('big_rock', 27, 13),
    { kind: 'npc', id: 'courier', x: 21, y: 7, sprite: 'ace_m', facing: 'left', move: 'still', showIf: 'mh_md_never' },
    { kind: 'trigger', x: 19, y: 8, w: 2, h: 1, hideIf: MD.courier, script: courier },
    person(13, 58, 'hiker', { script: async (s) => {
      await s.say('だんさは したへ とびおりる だけ。\nのぼりは ぐるっと まわりみち だ。', 'やまのぼり');
    } }),
    person(34, 9, 'oldwoman', { script: async (s) => {
      await s.say('この さかの はたけで とれる まめは\nヨツツジの いちばの めいぶつ だよ。', 'おばあさん');
    } }),
    { kind: 'trainer', x: 24, y: 55, trainer: 'mh_s7_gan', sprite: 'hiker', facing: 'left', sight: 3 },
    { kind: 'trainer', x: 16, y: 44, trainer: 'mh_s7_hibari', sprite: 'ace_f', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 26, y: 36, trainer: 'mh_s7_tsuji', sprite: 'mh_merchant', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 14, y: 20, trainer: 'mh_s7_pair', sprite: 'lass', facing: 'down', sight: 2 },
    { kind: 'trainer', x: 15, y: 20, trainer: 'mh_s7_pair', id: 'mh_s7_pair_2', sprite: 'mh_musician', facing: 'down', sight: 2 },
    item(M, 1, 35, 58, 'good_capsule', { count: 2 }),
    item(M, 2, 5, 44, 'drop_m'),
    item(M, 3, 34, 24, 'cure_all'),
    item(M, 4, 5, 26, 'high_capsule', { hidden: true }),
    item(M, 5, 7, 6, 'pp_drop', { hidden: true }),
    item(M, 6, 33, 50, 'drop_l', { hidden: true }),
  ],
  warps: [
    { x: 19, y: 63, to: 'hitosuji', tx: 19, ty: 1, entry: 'from_sokusen7' },
    { x: 20, y: 63, to: 'hitosuji', tx: 20, ty: 1, entry: 'from_sokusen7' },
    { x: 19, y: 0, to: 'yotsutsuji', tx: 29, ty: 58, entry: 'from_sokusen7' },
    { x: 20, y: 0, to: 'yotsutsuji', tx: 30, ty: 58, entry: 'from_sokusen7' },
  ],
  entries: {
    from_hitosuji: { x: 19, y: 62, facing: 'up' },
    from_yotsutsuji: { x: 19, y: 1, facing: 'down' },
    from_sokozora: { x: 33, y: 32, facing: 'down' },
  },
  townMap: { x: 0.475, y: 0.52 },
  rate: 1 / 10,
  encounters: {
    grass: [
      { species: 'gakeko', min: 27, max: 30, weight: 20 },
      { species: 'jariko', min: 27, max: 30, weight: 10 },
      { species: 'kiraseki', min: 28, max: 31, weight: 8 },
      { species: 'tsuruhashigi', min: 28, max: 31, weight: 15, time: ['morning', 'day'] },
      { species: 'taniwatari', min: 29, max: 32, weight: 12, time: ['evening', 'night'] },
      { species: 'koumorigasa', min: 30, max: 33, weight: 12, time: ['night'] },
      { species: 'chibihebi', min: 27, max: 30, weight: 12 },
      { species: 'kujiko', min: 28, max: 31, weight: 8, time: ['day', 'evening'] },
      { species: sp('takaneko', 'kobuko'), min: 28, max: 31, weight: 6 },
      { species: 'kobuko', min: 28, max: 31, weight: 6, weather: ['clear', 'sun'] },
    ],
  },
};

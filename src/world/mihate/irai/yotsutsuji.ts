/**
 * ワダチ・ヨツツジの 依頼の のこり（docs/v2/STORY.md §7）。
 *  - Q24 むれの ぬし（アブミ。物語の 依頼）: 証 2 と ワダチの 試練の あと、北の おかの ぬし（hatenashi 40,4）に いどむ
 *  - Q34 きゃらばんの たび（ヨツツジに 来た アブミ）: ワダチ → ヨツツジ → ノロシ の 隊商の 人と 1 戦ずつ。
 *    ほうびで ノロシの みなとに 隊商の 店（mh_caravan_noroshi）。トレーナーは IRAI_TRAINERS（ここ）
 *  - Q35 いきものの ちず（ハコベ）: ① 第1幕の 霧の 子 ② 消された 場所で ふえた 子 3 種 ③ 霧の 主の あとの まとめ。
 *    ③ の ほうび いきものちず で 地方の ちずに まだ つかまえて いない 種の 数が 出る（ui/regionMap.ts）
 *  - Q37 よっつの ふしぎ（さがしもの ずき）: ヨツツジの 4 つの 区の なぞなぞ（北西の いど・北東の かね・南西の ぞう・南東の かかし）
 */
import type { QuestDef } from '../../../game/quests';
import type { DecorObj, Script, TrainerDef, TrainerMon } from '../../types';
import { CAST, talk } from '../cast';
import { YO } from '../chuuban/flags';
import { CL } from '../climax/flags';
import { HF } from '../hatenashi/flags';
import { GAME_CLEAR } from '../postgame2/flags';
import type { MapPatch } from '../postgame2/patch';
import { MH_FLAGS as F } from '../story';
import { askTake, npc, QF, QI } from './common';

// ------------------------------------------------------------ Q24 むれの ぬし
const Q24: QuestDef = {
  id: QI.q24, title: 'むれの ぬし', kind: 'battle', story: true,
  giver: { map: 'trial_wadachi', npc: 'abumi_tr', name: 'アブミ' },
  summary: 'ハテナシの きたの おかに いる むれの ぬしに いどむ。 つよいので じゅんびを して いこう。',
  unlock: { all: [{ badges: 2 }, { flag: HF.trialDone }] },
  steps: [{ text: 'ハテナシの きたの おかの ぬしに いどむ', done: { flag: HF.nushi }, where: 'hatenashi' }],
  reward: { items: [['nushi_tategami', 1]] },
};

const abumiWrap = (orig: Script): Script => async (s) => {
  const st = s.quest(QI.q24);
  if (st === 'done') {
    await talk(s, 'abumi', 'わらう', 'ぬしに あいさつ して きたって？\nあっはっは！ やるねえ！');
    await talk(s, 'abumi', 'ふつう', 'これは むかし ぬしが おとした\nたてがみ。 もって おいき。');
    await s.questClaim(QI.q24);
    return;
  }
  if (st === 'available') {
    await talk(s, 'abumi', 'まじめ', 'あかし ふたつ か。\nなら ひとつ たのもうかね。');
    await talk(s, 'abumi', 'まじめ', 'きたの おかに むれの ぬしが いる。\nあんたの ちからを みせて おいで。');
    await talk(s, 'abumi', 'きりっ', 'ただし つよいよ。 おかの てまえで\nよく かんがえて から いきな。');
    if (await askTake(s, 'むれの ぬし')) {
      await s.questStart(QI.q24);
      await talk(s, 'abumi', 'わらう', 'いい かおだ！\nむれの みんなも おうえん してるよ。');
      return;
    }
  } else if (st === 'active') {
    await talk(s, 'abumi', 'ふつう', 'ぬしは きたの おかの うえ。\nげんきの ある ときに いきな。');
    // クリア後の 本気の 勝負は 止めない
    if (!s.flag(GAME_CLEAR)) return;
  }
  await orig(s);
};

// ------------------------------------------------------------ Q34 きゃらばんの たび
const mon = (species: string, level: number): TrainerMon => ({ species, level });
/** 隊商の 人（証の 数で 段。中盤の 道の トレーナーと おなじ くらい） */
function caravanTrainer(id: string, cls: string, name: string, sprite: string, sp: [string, string, string], intro: string): TrainerDef {
  // 証の 数ごとの ふつうの チームより 2〜4 ひくい（docs/v2/BALANCE.md）
  const party = (lv: number): TrainerMon[] => [mon(sp[0], lv), mon(sp[1], lv + 1), mon(sp[2], lv + 2)];
  return {
    id, cls, name, sprite, prize: 40, ai: 2, bgm: 'mh_trainer_battle',
    party: party(30),
    tiers: { 1: party(20), 3: party(30), 4: party(42), 5: party(48), 6: party(55), 7: party(62), 8: party(68) },
    intro, lose: 'まいった！ にもつは\nまかせたよ。', after: 'たびの ぶじを いのってるよ。',
  };
}

export const IRAI_TRAINERS: TrainerDef[] = [
  caravanTrainer('mh_qi_caravan_wd', 'きゃらばんの ごえい', 'ゴロク', 'hiker', ['moguta', 'jariko', 'kuwamogu'],
    'にもつを まもる うでを\nためさせて もらうよ！'),
  caravanTrainer('mh_qi_caravan_yo', 'きゃらばんの あきんど', 'サヨ', 'lass', ['kujiko', 'momoppa', 'daikichi'],
    'ねぎる まえに\nうでくらべと いこうか！'),
  caravanTrainer('mh_qi_caravan_no', 'きゃらばんの ふなのり', 'トキジ', 'sailor', ['tobiko', 'shiomachi', 'namitobi'],
    'きりの みなとに にを おろす。\nその まえに ひと しょうぶ！'),
];

/** 隊商の 3 か所（たどる 順） */
export const Q34_STOPS = [
  { map: 'wadachi', npc: 'qi_caravan_wd', x: 8, y: 22, sprite: 'hiker', trainer: 'mh_qi_caravan_wd', flag: QF.q34s1, name: 'ゴロク', where: 'ワダチむら' },
  { map: 'yotsutsuji', npc: 'qi_caravan_yo', x: 41, y: 24, sprite: 'lass', trainer: 'mh_qi_caravan_yo', flag: QF.q34s2, name: 'サヨ', where: 'ヨツツジ' },
  { map: 'noroshi', npc: 'qi_caravan_no', x: 11, y: 27, sprite: 'sailor', trainer: 'mh_qi_caravan_no', flag: QF.q34s3, name: 'トキジ', where: 'ノロシの みなと' },
] as const;

const caravanScript = (i: number): Script => async (s) => {
  const p = Q34_STOPS[i];
  if (s.quest(QI.q34) === 'active' && s.questStep(QI.q34) === i) {
    await s.say('アブミの きゃらばんの てつだい？\nよし、 まずは うでを みせて くれ！', p.name);
    if (!(await s.battle(p.trainer))) return;
    s.set(p.flag);
    await s.say(i < 2 ? 'いい うでだ！ にもつは つぎの\nまちへ おくるよ。' : 'これで にもつは ぜんぶ とどいた！\nアブミに しらせて おくれ。', p.name);
    return;
  }
  if (s.flag(p.flag)) { await s.say('あの ときは たすかったよ。\nきゃらばんは きょうも ゆく。', p.name); return; }
  await s.say('わたしらは たびの きゃらばん。\nまちから まちへ にを はこぶのさ。', p.name);
};

const Q34: QuestDef = {
  id: QI.q34, title: 'きゃらばんの たび', kind: 'chain',
  giver: { map: 'yotsutsuji', npc: 'qi_abumi_yo', name: 'アブミ' },
  summary: 'アブミの きゃらばんを てつだい、 ワダチ・ヨツツジ・ノロシで きゃらばんの なかまと うでくらべ する。',
  unlock: { all: [{ badges: 1 }, { flag: F.hub2Arrived }, { flag: HF.wadachiReunion }] },
  steps: Q34_STOPS.map((p) => ({ text: `${p.where}で きゃらばんの ${p.name}と しょうぶ する`, done: { flag: p.flag }, where: p.map })),
  reward: { items: [['good_capsule', 5]], money: 3000, flag: QF.caravanShop },
  lines: {
    offer: ['おや、 {player}！ ワダチの\nきゃらばんが ここまで きたんだよ。', 'ノロシまで にを はこぶ。 なかまの\nうでを みて やって くれないかい？'],
    accept: 'たのんだよ！ さいしょは ワダチの\nむらに のこった ゴロクから。',
    decline: 'そうかい。 また きが むいたら おいで。',
    remind: 'ワダチ、 ヨツツジ、 ノロシ の じゅんさ。\nなかまに こえを かけて おくれ。',
    thanks: ['にもつ ぜんぶ ノロシに ついたって！\nありがとね、 {player}！', 'ノロシの みなとで きゃらばんの\nみせを ひらく。 よって おいき！'],
  },
};

const CARAVAN_STOCK = ['repeat_capsule', 'one_band', 'one_glasses', 'one_scarf', 'endure_sash', 'battle_vest', 'kagerou_rock', 'sunadokei_rock', 'yukimuro_rock', 'niwa_stake'];

const caravanShopScript: Script = async (s) => {
  await s.say('きゃらばんの みせだよ！\nとおい まちの しなも あるよ。', 'きゃらばんの みせばん');
  await s.shop(CARAVAN_STOCK);
};

const abumiYoScript: Script = async (s) => {
  await talk(s, 'abumi', 'わらう', 'ヨツツジは にぎやかで いいねえ！\nむれの こらも おおよろこびさ。');
};

// ------------------------------------------------------------ Q35 いきものの ちず
/** ② 消された 場所で ふえた 子 */
export const Q35_SPREAD = ['kiriga', 'minawa', 'ichimatsu'] as const;

const Q35: QuestDef = {
  id: QI.q35, title: 'いきものの ちず', kind: 'chain',
  giver: { map: 'yotsutsuji', npc: 'qi_hakobe_yo', name: 'ハコベ' },
  summary: 'ハコベの いきものの ちずづくりを てつだう。 きりの こ・きえた ばしょで ふえた こ を しらべる。',
  unlock: { flag: F.hub2Arrived },
  steps: [
    {
      text: 'だい1まくの きりの こ ハネガイを つかまえる', done: { caught: 'hanegai' },
      onDone: async (s) => { await s.give('dusk_capsule', 3); },
    },
    {
      text: 'きえた ばしょで ふえた キリガ・ミナワ・イチマツを つかまえる', done: { all: Q35_SPREAD.map((c) => ({ caught: c })) },
      onDone: async (s) => { await s.give('repeat_capsule', 3); },
    },
    { text: 'きりの ぬしを しずめて から ハコベに はなす', done: { flag: CL.kiriCalmed } },
  ],
  reward: { items: [['ikimono_chizu', 1]], flag: QF.q35Done },
  lines: {
    offer: ['ねえ {player}！ あたし ミハテの\nいきものの ちずを つくってるの！', 'きりの まわりの こたちの こと、\nいっしょに しらべて くれない？'],
    accept: 'やったー！ まずは だい1まくの\nきりで あった ハネガイ から！',
    decline: 'ぷくー。 きが むいたら よろしく！',
    remind: 'きりの まわりの こたち、\nずかんに のったら おしえてね！',
    thanks: ['できた！ あたしの いきもの ちず！\nきりの ぬしの ことも かきこんだよ。', 'これ あげる！ ちずに まだ\nつかまえて ない こが でるの！'],
  },
};

const hakobeYoScript: Script = async (s) => {
  await talk(s, 'hakobe', 'にかっ', 'ちずが できたら また たびに でるの。\nつぎは どこへ いこうかな！');
};

// ------------------------------------------------------------ Q37 よっつの ふしぎ
const SAGASHI = 'さがしもの ずき';
/** 4 つの 区の ふしぎ（なぞなぞ と こたえの 置き物） */
export const Q37_SPOTS = [
  { flag: QF.q37nw, x: 13, y: 20, sprite: 'well', riddle: 'きたにし「のぞくと そらが うつる まど」',
    found: 'いどの そこに そらが うつって いる。\nふしぎの ひとつめ だ！', idle: 'ふかい いど。 みずの そこに そらが うつる。' },
  { flag: QF.q37ne, x: 40, y: 5, sprite: 'bell_post', riddle: 'きたひがし「くちが ないのに うたう もの」',
    found: 'かねを ならすと とおくまで ひびいた。\nふしぎの ふたつめ だ！', idle: 'ふるい かね。 かぜで すこし ゆれて いる。' },
  { flag: QF.q37sw, x: 16, y: 44, sprite: 'statue', riddle: 'みなみにし「きたを みつめる たびびと」',
    found: 'ぞうは きたの とうげを みつめて いる。\nふしぎの みっつめ だ！', idle: 'たびびとの ぞう。 きたを みつめて いる。' },
  { flag: QF.q37se, x: 40, y: 55, sprite: 'scarecrow', riddle: 'みなみひがし「いっぽんあしの ばんにん」',
    found: 'かかしの ぼうしに ちいさな めも。\n「よっつめ おめでとう」！', idle: 'はたけの かかし。 ぼうしが かたむいて いる。' },
] as const;

const Q37: QuestDef = {
  id: QI.q37, title: 'よっつの ふしぎ', kind: 'explore',
  giver: { map: 'yotsutsuji', npc: 'qi_sagashi_yo', name: SAGASHI },
  summary: 'ヨツツジの よっつの くに かくれた なぞなぞの こたえを さがす。',
  unlock: { flag: F.hub2Arrived },
  // 段の ことばが なぞなぞ（ようすを きくと 頼んだ 人が いう）。こたえは どの 順に しらべても よい
  steps: Q37_SPOTS.map((p) => ({ text: p.riddle, done: { flag: p.flag }, where: 'yotsutsuji' })),
  reward: { items: [['crit_lens', 1]] },
  lines: {
    offer: ['ヨツツジには よっつの ふしぎが\nある って しってる？', 'なぞなぞを だすから こたえの\nものを しらべて きて！'],
    accept: 'なぞなぞは わたしに はなすと\nなんどでも きけるよ！',
    decline: 'ざんねん。 ふしぎは にげないけどね。',
    thanks: ['よっつ ぜんぶ みつけたの！？\nすごい すごい！', 'これ、 わたしの たからもの。\nよく あたる レンズ だよ！'],
  },
};

const sagashiScript: Script = async (s) => {
  await s.say('モトイから たびして きたの。\nふしぎは まちの すみっこに ある！', SAGASHI);
};

const spotScript = (i: number): Script => async (s) => {
  const p = Q37_SPOTS[i];
  if (s.quest(QI.q37) === 'active' && !s.flag(p.flag)) {
    s.set(p.flag);
    s.sfx('confirm');
    await s.say(p.found);
    return;
  }
  await s.say(p.idle);
};

// ------------------------------------------------------------ まとめ
export const YOTSU_IRAI_QUESTS: QuestDef[] = [Q24, Q34, Q35, Q37];

const decor = (x: number, y: number, sprite: string, script: Script, o: Partial<DecorObj> = {}): DecorObj =>
  ({ kind: 'decor', x, y, sprite, solid: true, script, ...o });

export const YOTSU_IRAI_PATCHES: MapPatch[] = [
  { map: 'trial_wadachi', wrap: { abumi_tr: abumiWrap } },
  {
    map: 'yotsutsuji',
    objects: [
      npc('qi_abumi_yo', 54, 46, CAST.abumi.char, { facing: 'left', move: 'look', showIf: HF.wadachiReunion, script: abumiYoScript }),
      decor(55, 46, 'wagon', async (s) => { await s.say('きゃらばんの にぐるま。\nにもつが たかく つまれて いる。'); }, { w: 2, h: 1, showIf: HF.wadachiReunion }),
      npc('qi_hakobe_yo', 49, 40, CAST.hakobe.char, { move: 'look', showIf: YO.welcome, hideIf: QF.q35Done, script: hakobeYoScript }),
      npc('qi_sagashi_yo', 21, 26, 'lass', { move: 'look', script: sagashiScript }),
      ...Q37_SPOTS.map((p, i) => decor(p.x, p.y, p.sprite, spotScript(i))),
    ],
  },
  ...Q34_STOPS.map((p, i): MapPatch => ({
    map: p.map,
    objects: [npc(p.npc, p.x, p.y, p.sprite, { move: 'look', script: caravanScript(i) })],
  })),
  {
    map: 'noroshi',
    objects: [npc('qi_caravan_shop', 13, 35, 'worker', { showIf: QF.caravanShop, script: caravanShopScript })],
  },
];


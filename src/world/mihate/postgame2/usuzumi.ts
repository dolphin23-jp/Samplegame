/**
 * 霧守（きりもり）に なった ウスズミの 依頼（docs/v2/STORY.md §7 Q59「きりもりの しごと」を 4 つの 小さな 依頼に）。
 *  - クリアの あと、ウスズミは トオミじまの ほんきょを 出て ノロシの ひろばに いる（ほんきょの ウスズミは かくれる）
 *  - 依頼は じゅんばんに ひらく（unlock: まえの 依頼の ごほうびを もらった）
 *    Q59a たたかい: 霧守に ならない と いう ヨハクだんの ひとりと 測線11で しょうぶ
 *    Q59b とどけ: ウスズミの ふみを ニイハリの イト（おばあちゃん）へ
 *    Q59c さがし: 測線12の 霧の はしで なくした ランタンを さがす（かくれた 道具）
 *    Q59d たんけん: 描かない ばしょ 3 つ（トオミじま・きりの ね・うつろいじま）に「よはくの しるべ」を たてる
 */
import type { QuestDef } from '../../../game/quests';
import type { MapObj, Script, ScriptCtx, TrainerDef } from '../../types';
import { CAST, talk } from '../cast';
import { GAME_CLEAR, PG2, QPG } from './flags';
import type { MapPatch } from './patch';
import { strong } from './team';

export const USUZUMI_MAP = 'noroshi';
export const USUZUMI_NPC = 'pg2_usuzumi';
export const USUZUMI_POS = { x: 20, y: 14 };
const GIVER = { map: USUZUMI_MAP, npc: USUZUMI_NPC, name: 'ウスズミ' };

/** 霧守に ならない と いう ひとり（測線11） */
export const HOLDOUT_ID = 'mh_pg2_holdout';
export const HOLDOUT_POS = { map: 'sokusen11', x: 28, y: 33 };
/** なくした ランタン（測線12の 南西の はし。かくれた 道具） */
export const LANTERN_POS = { map: 'sokusen12', x: 6, y: 68 };
/** よはくの しるべを たてる ばしょ */
export const YOHAKU_SPOTS = [
  { map: 'toomi', x: 31, y: 33, flag: 'mh_pg_yohaku_toomi', name: 'トオミじま' },
  { map: 'kiri_no_ne', x: 20, y: 19, flag: 'mh_pg_yohaku_kirinone', name: 'きりの ね' },
  { map: 'utsuroi_isle', x: 15, y: 15, flag: 'mh_pg_yohaku_utsuroi', name: 'うつろいじま' },
] as const;

export const HOLDOUT_TRAINER: TrainerDef = {
  id: HOLDOUT_ID, cls: 'ヨハクだん', name: 'ヌリコメ', sprite: CAST.yohaku_m.trainer, face: undefined, ai: 3, prize: 120, bgm: 'mh_admin_battle',
  items: ['drop_max'],
  party: [strong('nuritsubushi', 74), strong('koumorigasa', 75), strong('shinkirou', 75), strong('utsushimi', 76)],
  intro: 'きりもり だと？ おれは みとめない！\nちずなんか ぜんぶ ぬりつぶして やる！',
  lose: '…… まけた。\nだんちょうに あやまらないと な。',
  after: 'ウスズミさまに つたえて くれ。\nおれも そのうち いく って。',
};

export const USUZUMI_QUESTS: QuestDef[] = [
  {
    id: QPG.grunt, title: 'ぬりての けじめ', kind: 'battle', giver: GIVER,
    summary: 'きりもりを みとめない ヨハクだんの ひとりが そくせん11に いる。 しょうぶして はなしを きかせる。',
    unlock: { flag: GAME_CLEAR },
    steps: [{ text: 'そくせん11の ヨハクだんに かつ', done: { flag: `trainer_${HOLDOUT_ID}` }, where: HOLDOUT_POS.map }],
    reward: { items: [['revive_max', 1]], money: 3000 },
    lines: {
      offer: ['…… {player}。 わたしは いま\n「きりもり」を して いるの。', 'でも だんの なかに まだ\nみとめない こが いて ね。', 'そくせん11で ちずを ぬりつぶして\nいるの。 とめて くれる？'],
      accept: 'ありがとう。 てかげんは いらないわ。\nあの こも それを のぞむ はず。',
      decline: 'そう。 きが むいたら\nまた ここへ きて。',
      remind: 'そくせん11よ。\nきりの うすい あたり。',
      thanks: ['…… つたわった みたいね。\nありがとう、 {player}。', 'これは だんの のこりもの。\nつかって ちょうだい。'],
    },
  },
  {
    id: QPG.letter, title: 'イトへの ふみ', kind: 'deliver', giver: GIVER,
    summary: 'ウスズミの ふみを ニイハリの イトへ とどける。',
    unlock: { quest: QPG.grunt },
    gives: [['kirimori_fumi', 1]],
    steps: [{
      text: 'ニイハリの イトに ふみを わたす',
      talk: {
        map: 'niihari_home_1f', npc: 'ito', name: CAST.ito.name, take: ['kirimori_fumi', 1],
        lines: ['あら、 ウスズミからの ふみ？\n…… まあ、 あの こったら。', '「こんどは ちゃんと あいに いく」\nですって。 ふふ、 50ねん ぶりの へんじ ね。'],
      },
    }],
    reward: { items: [['pp_spring', 1]] },
    lines: {
      offer: ['イトに ふみを かいたの。\n…… じぶんで わたす ゆうきが なくて。', 'ニイハリまで とどけて くれる？'],
      accept: 'たのむわね。\nあの こ、 おこって ないかしら。',
      decline: 'そう よね。\nじぶんで いくべき よね……。',
      remind: 'ニイハリの イトの いえよ。',
      thanks: ['…… わらって いた？\nそう。 よかった。', 'おれいよ。 うけとって。'],
    },
  },
  {
    id: QPG.lantern, title: 'きりの ランタン', kind: 'fetch', giver: GIVER,
    summary: 'そくせん12の きりの はしで なくした きりもりの ランタンを さがす。',
    unlock: { quest: QPG.letter },
    steps: [{ text: 'そくせん12の みなみにしの はしで ランタンを さがす', done: { item: ['kiri_lantern', 1] }, where: LANTERN_POS.map }],
    takes: [['kiri_lantern', 1]],
    reward: { items: [['hidden_drop', 1]] },
    lines: {
      offer: ['よぎりの みまわりで ランタンを\nおとして しまったの。', 'そくせん12の みなみにしの はし。\nくさの かげを しらべて みて。'],
      accept: 'ありがとう。\nすみの あとが ついた ランタンよ。',
      decline: 'いいの。 また こんど。',
      remind: 'そくせん12の みなみにしの はし。\nしらべないと みえないかも。',
      thanks: ['それよ！ …… よかった。', 'きりもりの あかりが ないと\nきりの ばしょを しめせないの。'],
    },
  },
  {
    id: QPG.survey, title: 'よはくの しるべ', kind: 'explore', giver: GIVER,
    summary: 'かかない ときめた 3つの ばしょに よはくの しるべを たてる。',
    unlock: { quest: QPG.lantern },
    steps: [{
      text: 'トオミじま・きりの ね・うつろいじまに しるべを たてる',
      done: { all: YOHAKU_SPOTS.map((p) => ({ flag: p.flag })) },
      where: YOHAKU_SPOTS[0].map,
    }],
    reward: { items: [['grow_candy', 3], ['nature_mint', 1]], flag: 'mh_pg_kirimori_done' },
    lines: {
      offer: ['さいごの おねがい。 ちずに\n「かかない」と きめた ばしょが ある。', 'トオミじま・きりの ね・うつろいじま。\nそこに よはくの しるべを たてて きて。', 'くずれた いしづみを しらべれば\nしるべに なるわ。'],
      accept: 'しるべは「ここは あけて おく」\nと いう やくそく なの。',
      decline: 'いつでも いいわ。',
      remind: 'トオミじま・きりの ね・うつろいじま。\nくずれた いしづみが めじるし。',
      thanks: ['…… これで ちずに やさしい\nよはくが できた。', 'あなたも きょうから\nきりもりの なかま よ。'],
    },
  },
];

/** ふだんの ウスズミ（依頼の 話が ない とき） */
const usuzumiTalk: Script = async (s: ScriptCtx) => {
  s.set(PG2.usuzumiMet);
  if (s.quest(QPG.survey) === 'claimed') {
    await talk(s, 'usuzumi', 'ほほえむ', 'ちずの よはくは、 わすれる ための\nものじゃ ない。 まもる ための もの。');
    return;
  }
  await talk(s, 'usuzumi', 'しずか', 'きりは もう だれも かくさない。\nでも、 ねむって いたい ばしょも ある。');
  await talk(s, 'usuzumi', 'ほほえむ', 'それを きめるのが きりもりの\nしごと なの。');
};

/** よはくの しるべ（くずれた いしづみ → しるべ） */
function yohakuScript(p: (typeof YOHAKU_SPOTS)[number]): Script {
  return async (s) => {
    if (s.flag(p.flag)) { await s.say('よはくの しるべ。\n「ここは あけて おく」'); return; }
    if (s.quest(QPG.survey) !== 'active') { await s.say('くずれた いしづみ。\nうすい きりが まとわりついて いる。'); return; }
    await s.say('くずれた いしづみに\nきりの ランタンの ひかりを かざした。');
    s.sfx('sparkle');
    s.set(p.flag);
    await s.say(`${p.name}に よはくの しるべを たてた！`);
  };
}

const yohakuObjects = (p: (typeof YOHAKU_SPOTS)[number]): MapObj[] => [
  { kind: 'decor', x: p.x, y: p.y, sprite: 'cairn_fallen', solid: true, showIf: GAME_CLEAR, hideIf: p.flag, script: yohakuScript(p) },
  { kind: 'decor', x: p.x, y: p.y, sprite: 'yohaku_shirube', solid: true, showIf: p.flag, script: yohakuScript(p) },
];

export const USUZUMI_PATCHES: MapPatch[] = [
  {
    map: USUZUMI_MAP,
    objects: [{ kind: 'npc', id: USUZUMI_NPC, x: USUZUMI_POS.x, y: USUZUMI_POS.y, sprite: CAST.usuzumi.char, facing: 'right', move: 'still', showIf: GAME_CLEAR, script: usuzumiTalk }],
  },
  // ほんきょの ウスズミは クリアの あと ノロシへ うつる
  { map: 'toomi_base_3f', hideIf: { usuzumi_after: GAME_CLEAR } },
  {
    map: HOLDOUT_POS.map,
    objects: [{ kind: 'trainer', trainer: HOLDOUT_ID, x: HOLDOUT_POS.x, y: HOLDOUT_POS.y, sprite: CAST.yohaku_m.char, facing: 'left', sight: 0, showIf: GAME_CLEAR }],
  },
  {
    map: LANTERN_POS.map,
    objects: [{ kind: 'item', item: 'kiri_lantern', x: LANTERN_POS.x, y: LANTERN_POS.y, flag: PG2.lanternFound, hidden: true, showIf: GAME_CLEAR }],
  },
  ...YOHAKU_SPOTS.map((p): MapPatch => ({ map: p.map, objects: yohakuObjects(p) })),
];

/**
 * 1ばん そくせん しおかぜみち（docs/v2/WORLD.md §4.1、台本は docs/v2/STORY.md §11.11）。
 * ニイハリむら（みなみ）→ モトイ（きた）。にしは うみの がけ、ひがしは あかい いわやま。
 * だんさは みなみへ とびおりる ちかみち（かえりみち）。ひがしの もんの むこうは ベニガラだにの 谷底（わんしょうが いる）。
 */
import type { MapDef, Script, TrainerDef, TrainerMon } from '../types';
import { CAST } from './cast';
import { keiTrainerId, landmark, MH_FLAGS as F, MH_STARTERS } from './story';

const m = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

// ------------------------------------------------------------ トレーナー
/** ケイ 1（ニイハリ。§11.6）。_a: 主人公 くさ → ケイ ほのお、_b: ほのお → みず、_c: みず → くさ */
const KEI1 = {
  cls: 'みならい', name: 'ケイ', sprite: CAST.kei.trainer, prize: 32, ai: 2 as const, bgm: 'mh_rival_battle',
  intro: 'スミナワけの なまえに かけて、\nまける わけには いかない。',
  lose: '…… ふん。 いまのは こいつの\nちょうしを みた だけだ。',
  after: 'これが じつりょくの さだ。\n…… でも、 わるく なかった。',
};

export const PROLOGUE_TRAINERS: TrainerDef[] = [
  { id: keiTrainerId('mh_kei1', 0), ...KEI1, party: [m(MH_STARTERS[1], 5)] },
  { id: keiTrainerId('mh_kei1', 1), ...KEI1, party: [m(MH_STARTERS[2], 5)] },
  { id: keiTrainerId('mh_kei1', 2), ...KEI1, party: [m(MH_STARTERS[0], 5)] },
  {
    id: 'mh_s1_hama', cls: 'しおひがり', name: 'ハマ', sprite: 'mh_clamdigger', prize: 20, ai: 0, bgm: 'mh_trainer_battle',
    party: [m('kayane', 5)],
    intro: 'しおが ひいてる うちに かいを\nとるの！ じゃまするなら しょうぶ！',
    lose: 'あらら…… かいより さきに\nわたしが ほられちゃった。',
    after: 'しおが みちると ここも うみ。\nかえりみちに きを つけてね。',
  },
  {
    id: 'mh_s1_riki', cls: 'げんきっこ', name: 'リキ', sprite: 'boy', prize: 16, ai: 0, bgm: 'mh_trainer_battle',
    party: [m('hashiriko', 5), m('kayane', 6)],
    intro: 'おれ、 モトイまで はしってく\nとちゅう！ しょうぶ だ！',
    lose: 'はやすぎ！\nおまえの モンスター はやすぎ！',
    after: 'がけの だんさは とびおりると\nちかみち なんだぜ！',
  },
  {
    id: 'mh_s1_tomo', cls: 'みならい そくずし', name: 'トモ', sprite: 'mh_apprentice_m', prize: 30, ai: 1, bgm: 'mh_trainer_battle',
    party: [m('piichiku', 6), m('horewan', 7)],
    intro: 'きみも みならい？ どっちの ちずが\nただしいか しょうぶで きめよう！',
    lose: 'ぼくの ちず…… ここの\nまがりかど まちがえてた。',
    after: 'ちずは あるかないと かけない。\nあたりまえ だけど むずかしいね。',
  },
];

// ------------------------------------------------------------ できごと・ひと
/** おかの うえ（1かいだけ。めじるし） */
const hillView: Script = async (s) => {
  s.face('player', 'up');
  await s.wait(20);
  await s.say('おかの うえから おおきな まちが\nみえる。');
  await s.say('ヒトスジがわの かわぐちの まち、\nモトイ だ。');
  await s.say('かわは きたへ、 きたへ……\nちずの しろい ところまで つづいている。');
  s.set(F.sawMotoi);
  await landmark(s, 'sokusen1_hill');
};

const whiteSign: Script = async (s) => {
  await s.say('たてふだが しろく\nぬりつぶされている。');
  await s.say('…… かろうじて 『ベニガラ』と よめる。\nすみに しろい まるの しるし。');
  await landmark(s, 'sokusen1_whitesign');
};

/** いりえの こじまの 古地図①（伝承 #2。STORY §8）を よんだ */
export const COVE_MAP_FLAG = 'mh_lore_cove_map';

/** がけの うえの みはらし。うきぐが あれば いりえの こじまへ おりて 古地図①を よむ（がけで かこまれて いるので スクリプトで はこぶ） */
const coveView: Script = async (s) => {
  if (s.flag(COVE_MAP_FLAG)) {
    await s.say('がけの したの ちいさな いりえ。\nこじまで ふるい ちずを みつけた。');
    await landmark(s, 'sokusen1_cove');
    return;
  }
  await s.say('がけの したに ちいさな いりえ。\nこじまに なにか ひっかかって いる。');
  if (!s.has('ukigu')) {
    await s.say('うきぐが あれば\nわたれそう だけど……。');
    await landmark(s, 'sokusen1_cove');
    return;
  }
  if (!(await s.yesno('うきぐで いりえの こじまへ おりますか？'))) { await landmark(s, 'sokusen1_cove'); return; }
  await s.fadeOut(10);
  await s.fadeIn(10);
  await s.say('こじまの いわに ふるい かみが\nひっかかって いる。');
  await s.say('…… ふるい ちずの きれはし だ。\nいまより しまが ずっと おおい。');
  await s.say('きたの うみに しまの てんが\nたくさん うたれて いる……。');
  s.set(COVE_MAP_FLAG);
  await landmark(s, 'sokusen1_cove');
  await s.fadeOut(10);
  await s.fadeIn(10);
  await s.say('{player}は がけの うえに もどった。');
};

const fisher: Script = async (s) => {
  const n = 'りょうし';
  await s.say('この がけの したの いりえには\nふねか うきぐが ないと いけん。', n);
  await s.say('むかしの ちずの きれはしが\nながれついとる と きいたがのう。', n);
};

const medicineGirl: Script = async (s) => {
  const n = 'たびの むすめ';
  if (s.flag(F.giftSokusen1)) { await s.say('モトイの いこいのいえでは\nただで げんきに なれるよ！', n); return; }
  await s.say('あっ、 はじめて たびに でる ひと？\nかおに かいて あるよ！', n);
  await s.say('これ おすそわけ！ モトイまで\nけっこう あるからね。', n);
  await s.give('drop_s', 2);
  s.set(F.giftSokusen1);
  await s.say('くさむらで けがを したら\nつかって。 むりは しないでね！', n);
};

const nao: Script = async (s) => {
  const n = 'ナオ';
  await s.say('やあ、 しんいり？ ぼくも みならい。\n2ねんめ だけど あかしは まだ 0こ。', n);
  await s.say('しるべもりに ちずを みせても\n「あるきかたが たりない」って いわれて。', n);
  const i = await s.choose('…… ところで きみは、 あしで かせぐ\nタイプ？ あたまで かせぐ タイプ？', ['あし', 'あたま'], false);
  if (i === 0) await s.say('いいね！ ちずは あるいた ぶんだけ\nこたえて くれるって いうし。', n);
  else await s.say('いいね！ でも あるかないと\nあたまも はたらかないんだよなあ。', n);
  await s.say('…… あれ、 ぼくの ものさし\nどこ いった……？', n);
};

const gateGuard: Script = async (s) => {
  if (!s.flag(F.initiated)) await s.say('この さきは ベニガラだに。\nわんしょうの ない ひとは とおせないよ。', 'もんばん');
  else await s.say('わんしょう、 たしかに！\nがけの だんさには きを つけてね。', 'もんばん');
};

const gateStop: Script = async (s) => {
  s.face('player', 'right');
  await gateGuard(s);
  await s.move('player', 'l');
};

export const SOKUSEN1: MapDef = {
  id: 'sokusen1', name: 'しおかぜみち', theme: 'field', bgm: 'mh_route_a', area: 'furusato',
  townMap: { x: 0.31, y: 0.86 },
  rows: [
      'TTTTTTTTTTTTT====TTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTT====TTTTTTTTTTTTTTT',
      'TTTTTTTTT....====...TTTTTTTTTTTT',
      'TTTTTTTTT....====...TTTTTTTTTTTT',
      'TTTTTTTTT.....==.TT........TTTTT',
      'TTTTT.........==...........TTTTT',
      'www~X.........==...........TTTTT',
      'www~X......**.==..**.......TTTTT',
      'www~X"""".....==.....""""".TTTTT',
      'www~X"""".....==.....""""".TTTTT',
      'www~X""""...*.==...*.""""".TTTTT',
      'www~X"""".....==...........TTTTT',
      'www~X.........==.*.........TTTTT',
      'www~X.........==...........TTTTT',
      'www~X.....======...........TTTTT',
      'www~XTTT..======......TTTT.TTTTT',
      'www~XTTT..==..........TTTT.TTTTT',
      'www~XTTT..==..........TTTT.TTTTT',
      'www~X.....==...............TTTTT',
      'www~Xvvvvv==vvvvvvvvvvvvvvvTTTTT',
      'www~X.*...==............oTTTTTTT',
      'www~X..*..==...."""""""".TTTTTTT',
      'www~X.....==....""""""""*TTTTTTT',
      'www~X"""".==...."""""""".TTTTTTT',
      'www~X"""".==...."""""""".TTTTTTT',
      'www~X"""".==."""""""."""oTTTTTTT',
      'www~X"""".==.""""""o"o""...TTTTT',
      'www~X"""".==*""""""........TTTTT',
      'www~X"""".==.*"""""....TTTTTTTTT',
      'www~X.....==.....,.....TTTTTTTTT',
      'www~X.....==...........TTTTTTTTT',
      'www~X.....============.....TTTTT',
      'www~XTTT..============.....TTTTT',
      'www~XTTT............============',
      'www~XTTT............============',
      'www~XTTT....TTTTT...==,....TTTTT',
      'www~X..o....TTTTT...==...*.TTTTT',
      'www~X...............==.....TTTTT',
      'www~Xvvvvvvvvvvvvvvv==vvvvvTTTTT',
      'www~X...............==.....TTTTT',
      'www~X.,.............=="""".TTTTT',
      'www~X......"""""""..=="""".TTTTT',
      'www~XXXX..."""""""..=="""".TTTTT',
      'www~~~~X..."""""""..=="""".TTTTT',
      'www~~~~X..."""""""..==""*".TTTTT',
      'www~~~~X............=="""".TTTTT',
      'www~~~~X............==.....TTTTT',
      'www~~soX==============..o..TTTTT',
      'www~~ssX==============.....TTTTT',
      'www~~~~X==..............TTTTTTTT',
      'www~~~~X==..o...."""""""TTTTTTTT',
      'www~~~~X==......."""""""TTTTTTTT',
      'www~~~~X==.*..,.."""""""TTTTTTTT',
      'www~~~~X==.......""""""oTTTTTTTT',
      'www~XXXX==..............TTTTTTTT',
      'www~Xvvv==vvvvvvvvvvvvvvvvvTTTTT',
      'www~X...==.................TTTTT',
      'www~X.*.==..*..............TTTTT',
      'www~X...==........TTTTTT.*.TTTTT',
      'www~X...========..TTTTTT...TTTTT',
      'www~X...========...........TTTTT',
      'www~XTTT......==....*......TTTTT',
      'www~XTTT..""""==...........TTTTT',
      'www~XTTT..""""==.""""""....TTTTT',
      'www~X.....""""==.""""""....TTTTT',
      'www~X.....""""==.""""""....TTTTT',
      'TTTTT.....""""==.""o"""TTTTTTTTT',
      'TTTTT.........==.""""""TTTTTTTTT',
      'TTTTT.........==.......TTTTTTTTT',
      'TTTTT.........==...........TTTTT',
      'TTTTTTTTTTTTTT==TTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTT==TTTTTTTTTTTTTTTT',
  ],
  objects: [
    { kind: 'sign', x: 16, y: 68, style: 'post', text: '1ばん そくせん しおかぜみち\nきた モトイ ・ みなみ ニイハリむら' },
    { kind: 'sign', x: 17, y: 3, style: 'post', text: 'この さき モトイ\nちずの はじまる かわぐちの まち' },
    { kind: 'sign', x: 23, y: 32, style: 'post', text: 'ベニガラだに ゆき\nみならいの わんしょうを みせること' },
    { kind: 'decor', x: 20, y: 25, sprite: 'sign_board', solid: true, script: whiteSign },
    { kind: 'decor', x: 8, y: 44, sprite: 'sign_board', solid: true, script: coveView },
    { kind: 'decor', x: 17, y: 6, sprite: 'bench', solid: true, text: 'みはらしの ベンチ。\nきたに おおきな まちが みえる。' },
    { kind: 'decor', x: 6, y: 48, sprite: 'boat', solid: true, text: 'こわれた ふねの ほね。' },
    { kind: 'decor', x: 26, y: 32, sprite: 'pickaxe_rack', solid: true },
    { kind: 'decor', x: 21, y: 57, sprite: 'bush', solid: true },
    { kind: 'decor', x: 6, y: 31, sprite: 'bush', solid: true },
    { kind: 'decor', x: 24, y: 13, sprite: 'stump', solid: true },
    // ひと・トレーナー
    { kind: 'npc', x: 25, y: 32, sprite: 'guard', facing: 'down', move: 'still', script: gateGuard },
    { kind: 'npc', x: 9, y: 45, sprite: 'fisher', facing: 'left', move: 'still', script: fisher },
    { kind: 'npc', id: 'kusuri', x: 16, y: 60, sprite: 'lass', facing: 'left', move: 'look', script: medicineGirl },
    { kind: 'npc', id: 'nao_s1', x: 12, y: 49, sprite: 'scientist', facing: 'up', move: 'look', hideIf: F.initiated, script: nao },
    { kind: 'trainer', x: 12, y: 9, trainer: 'mh_s1_tomo', sprite: 'mh_apprentice_m', facing: 'right', sight: 3 },
    { kind: 'trainer', x: 13, y: 22, trainer: 'mh_s1_riki', sprite: 'boy', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 12, y: 68, trainer: 'mh_s1_hama', sprite: 'mh_clamdigger', facing: 'right', sight: 3 },
    // 道具
    { kind: 'item', x: 20, y: 26, item: 'capsule', count: 2, flag: 'item_s1_1', hidden: true },
    { kind: 'item', x: 6, y: 36, item: 'capsule', flag: 'item_s1_2' },
    { kind: 'item', x: 25, y: 41, item: 'drop_s', flag: 'item_s1_3' },
    { kind: 'item', x: 25, y: 57, item: 'repel_s', flag: 'item_s1_4' },
    { kind: 'item', x: 5, y: 64, item: 'drop_s', flag: 'item_s1_5', hidden: true },
    // 依頼 Q05: ナオの ものさし（だんさの した）
    { kind: 'item', x: 6, y: 56, item: 'nao_ruler', flag: 'item_s1_ruler', hidden: true, showIf: F.initiated },
    // できごと
    { kind: 'trigger', x: 5, y: 5, w: 22, h: 1, hideIf: F.sawMotoi, script: hillView },
    { kind: 'trigger', x: 24, y: 33, w: 1, h: 2, hideIf: F.initiated, script: gateStop },
  ],
  edges: { n: { to: 'motoi', offset: 3 }, s: { to: 'niihari', offset: 8 } },
  // ひがしの もん → ベニガラだにの 谷底
  warps: [
    { x: 31, y: 33, to: 'benigara_dani', tx: 1, ty: 66, entry: 'from_sokusen1' },
    { x: 31, y: 34, to: 'benigara_dani', tx: 1, ty: 67, entry: 'from_sokusen1' },
  ],
  entries: {
    from_benigara_dani: { x: 30, y: 33, facing: 'left' },
    from_niihari: { x: 14, y: 70, facing: 'up' },
    from_motoi: { x: 14, y: 1, facing: 'down' },
  },
  encounters: {
    grass: [
      { species: 'piichiku', min: 3, max: 5, weight: 20, time: ['morning', 'day', 'evening'] },
      { species: 'hashiriko', min: 3, max: 5, weight: 20 },
      { species: 'kayane', min: 3, max: 5, weight: 20 },
      { species: 'oriko', min: 3, max: 5, weight: 10 },
      { species: 'horewan', min: 4, max: 6, weight: 10 },
      { species: 'karasuke', min: 4, max: 6, weight: 10, time: ['evening', 'night'] },
      { species: 'kosodoro', min: 4, max: 6, weight: 10, time: ['night'] },
    ],
  },
};


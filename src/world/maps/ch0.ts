/**
 * 旅立ち: 主人公の家 → さとやまの村 → ツクモ博士の研究所（最初の 1 匹）。
 * 北の出口から 1ばんどうろ（ch1.ts）へ続く。
 */
import type { MapDef, Script, ScriptCtx } from '../types';
import { FLAGS, rivalStarterIndex, STARTERS, VAR_STARTER } from '../story';
import { HOUSE_ENTRY, smallHouse } from './common';
import { DIFFICULTIES, DIFFICULTY_HELP, DIFFICULTY_NAME } from '../../game/difficulty';

const PROF = 'ツクモはかせ';
const MAMA = 'おかあさん';

/** たびの むずかしさ（game/difficulty.ts。あとから せっていで かえられる） */
async function chooseDifficulty(s: ScriptCtx): Promise<void> {
  await s.say('ところで…… たびの きびしさは ひとそれぞれ。\nどのくらいの てごたえが いいかな？', PROF);
  for (;;) {
    const i = await s.choose('たびの むずかしさを えらんでね。', DIFFICULTIES.map((d) => DIFFICULTY_NAME[d]));
    const d = DIFFICULTIES[Math.max(0, i)];
    await s.say(`${DIFFICULTY_NAME[d]}…… ${DIFFICULTY_HELP[d]}。`, PROF);
    if (await s.yesno(`${DIFFICULTY_NAME[d]}で いいかな？\n（あとから せっていで かえられるよ）`)) { s.setDifficulty(d); return; }
  }
}

/** はじめの語り（暗い画面のまま、名前を決める） */
const intro: Script = async (s) => {
  if (s.flag(FLAGS.introDone)) return;
  await s.say('……やあ！ はじめまして。\nソラツギちほうへ ようこそ！', PROF);
  await s.say('わたしは ツクモ。 この ちほうで\nモンスターと いせきの けんきゅうを している。', PROF);
  await s.say('この せかいには モンスターと よばれる\nふしぎな いきものが くらしている。', PROF);
  await s.say('ひとは モンスターと いっしょに はたらき、\nあそび、 ときには ちからを あわせて たたかう。', PROF);
  await s.say('そして そらの たかくには うかぶ しま\nアマツシマが ある。', PROF);
  await s.say('むかし あの しまは 「てんの はし」で\nこの だいちと つながっていた と いわれている。', PROF);
  await s.say('……おっと、 はなしが ながく なったね。\nきみの なまえを おしえて くれるかな？', PROF);
  await s.nameInput('player');
  await s.say('{player}！ いい なまえだ。', PROF);
  await s.say('きみには となりの いえに すむ\nおさななじみが いたね。 なまえは……？', PROF);
  await s.nameInput('rival');
  await s.say('そうそう、 {rival}だ！ ふたりとも\nちいさい ころから げんきいっぱいだったなあ。', PROF);
  await chooseDifficulty(s);
  await s.say('{player}！ きみの ぼうけんが いま はじまる！\nモンスターたちと いっしょに そらへ つづく みちを あるこう！', PROF);
  s.set(FLAGS.introDone);
};

const mamaScript: Script = async (s) => {
  if (!s.flag(FLAGS.gotStarter)) {
    await s.say('おはよう {player}。\nツクモはかせが けんきゅうじょで まってるって。', MAMA);
    await s.say('となりの {rival}くんは もう でかけたみたいよ。\nはやく いって らっしゃい！', MAMA);
    return;
  }
  await s.say('おかえり {player}！ すこし やすんで いきなさい。', MAMA);
  await s.heal();
  await s.say('うん、 みんな げんきに なったわね。\nむりは しないでね。 いって らっしゃい！', MAMA);
};

/** 研究所: 博士と話すと最初の 1 匹をえらぶ */
const profScript: Script = async (s) => {
  if (!s.flag(FLAGS.gotStarter)) {
    await s.say('おお {player}、 まっていたよ！', PROF);
    await s.say('きょうは きみと {rival}に わたしの けんきゅうを\nてつだって もらいたくてね。', PROF);
    await s.say('この つくえの 3つの カプセルに\nモンスターが はいっている。', PROF);
    await s.say('くさの {a}、 ほのおの {b}、 みずの {c}。\nさあ、 すきな こを えらんで ごらん！'
      .replace('{a}', speciesName(STARTERS[0])).replace('{b}', speciesName(STARTERS[1])).replace('{c}', speciesName(STARTERS[2])), PROF);
    const pick = await s.starter([...STARTERS]);
    const idx = Math.max(0, STARTERS.indexOf(pick));
    s.setVar(VAR_STARTER, idx);
    await s.giveMon(pick, 5);
    s.set(FLAGS.gotStarter);
    const rivalPick = STARTERS[rivalStarterIndex(idx)];
    s.faceToPlayer('kai');
    await s.say('じゃあ おれは こいつだ！\n{player}の えらんだ やつに つよい からな！', '{rival}');
    await s.say(`{rival}は ${speciesName(rivalPick)}を うけとった！`);
    await s.say('ふたりとも いい めを しているね。\nそれから これも もっていきなさい。', PROF);
    await s.give('dex');
    s.set(FLAGS.gotDex);
    await s.say('それは モンスターずかん。 であった モンスターが\nじどうで きろくされる べんりな どうぐだ。', PROF);
    await s.give('capsule', 5);
    await s.say('くさむらで であった モンスターに カプセルを\nなげれば なかまに できる。 よわらせてから なげるのが コツだよ。', PROF);
    await s.say('この ちほうには 8つの 「しれん」が ある。\nしれんの ぬしに みとめられると あかしが もらえるんだ。', PROF);
    await s.say('あかしを あつめながら ちほうを まわって、\nいせきや そらの しまの ことも しらべて きて ほしい。', PROF);
    await s.say('{player}！ さきに 1ばんどうろで まってるぜ！\nどっちの モンスターが つよいか しょうぶだ！', '{rival}');
    await s.move('kai', 'ldddd');
    s.hide('kai');
    s.set('kai_left_lab');
    return;
  }
  // クリア後: えらばなかった 2 匹を あずける（交換が ないので、ずかんを うめられるように）
  if (s.flag(FLAGS.gameClear) && !s.flag('got_other_starters')) {
    const mine = s.getVar(VAR_STARTER);
    await s.say('{player}、 そらの おうじゃに なったんだって！\nほんとうに おめでとう！', PROF);
    await s.say('じつは あの ときの カプセルの のこり 2ひきが\nずっと きみを まっていたんだ。', PROF);
    await s.say('きみなら きっと だいじに そだてて くれる。\nつれて いって あげて くれないか？', PROF);
    for (let i = 0; i < 3; i++) if (i !== mine) await s.giveMon(STARTERS[i], 5);
    s.set('got_other_starters');
    return;
  }
  const n = s.caughtCount();
  await s.say(`ずかんの ちょうしは どうだい？\nいま ${n}しゅるいの モンスターを つかまえているね。`, PROF);
  if (n >= 150) await s.say('……なんと！ 150しゅるい すべて！？\nきみは ほんとうに すごい トレーナーだ！', PROF);
  else if (n >= 60) await s.say('すばらしい！ この ちほうの モンスターの\nことが どんどん わかって きたよ。', PROF);
  else await s.say('いろいろな ばしょで いろいろな モンスターに\nであって みてね。 たのしみに しているよ！', PROF);
};

function speciesName(id: string): string {
  return id ? `{sp:${id}}` : '？？？';
}

export const MAPS: MapDef[] = [
  {
    id: 'home_2f', name: '{player}の へや', theme: 'indoor', bgm: 'home', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff^',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 1, y: 2, sprite: 'bed', solid: true, text: 'ふかふかの ベッド。 きのうは わくわくして なかなか ねむれなかった。' },
      { kind: 'decor', x: 1, y: 3, sprite: 'bed', solid: true },
      { kind: 'decor', x: 4, y: 2, sprite: 'desk', solid: true, text: 'つくえの うえに ちずが ひろげてある。 そらに うかぶ しまに まるが つけてある。' },
      { kind: 'decor', x: 5, y: 2, sprite: 'pc', solid: true, script: async (s) => { s.sfx('pc'); await s.say('{player}は パソコンの スイッチを いれた！'); await s.pc(); } },
      { kind: 'decor', x: 7, y: 2, sprite: 'bookshelf', solid: true, text: 'モンスターの ずかんや ぼうけんの ほんが ならんでいる。' },
      { kind: 'decor', x: 3, y: 2, sprite: 'window' },
      { kind: 'decor', x: 4, y: 4, sprite: 'rug' },
      { kind: 'decor', x: 7, y: 5, sprite: 'plant', solid: true },
    ],
    warps: [{ x: 9, y: 2, to: 'home_1f', tx: 8, ty: 2, facing: 'left' }],
    onEnter: intro,
  },
  {
    id: 'home_1f', name: '{player}の いえ', theme: 'indoor', bgm: 'home', indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff^',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 1, y: 2, sprite: 'stove', solid: true },
      { kind: 'decor', x: 2, y: 2, sprite: 'fridge', solid: true },
      { kind: 'decor', x: 6, y: 2, sprite: 'tv', solid: true, text: 'テレビで ニュースを やっている。\n「……さいきん いせきの まわりで あやしい ひとかげが……」' },
      { kind: 'decor', x: 3, y: 4, sprite: 'table', solid: true },
      { kind: 'decor', x: 4, y: 4, sprite: 'table', solid: true },
      { kind: 'decor', x: 8, y: 5, sprite: 'plant', solid: true },
      { kind: 'npc', id: 'mama', x: 2, y: 4, sprite: 'mama', facing: 'right', move: 'still', script: mamaScript },
    ],
    warps: [
      { x: 9, y: 2, to: 'home_2f', tx: 8, ty: 2, facing: 'left' },
      { x: 4, y: 6, to: 'satoyama', tx: 7, ty: 8, facing: 'down' },
    ],
  },
  {
    id: 'satoyama', name: 'さとやまの むら', theme: 'village', bgm: 'town', fly: { x: 7, y: 8 }, townMap: { x: 0.18, y: 0.78 },
    rows: [
      'TTTTTTTTTTTTTT====TTTTTTTTTTTTTT',
      'TTTTTTTTTTTTT,====,TTTTTTTTTTTTT',
      'TT............====..*.........TT',
      'TT..*......*..====.........*..TT',
      'TT............====............TT',
      'TT..........,.====.,..........TT',
      'TT............====............TT',
      'TT...........S====............TT',
      'TT.....==================.....TT',
      'TT.....==================.....TT',
      'TT.......==...................TT',
      'TT.......==...................TT',
      'TT..*....==............,..*...TT',
      'TT.......==...................TT',
      'TT.......==..............,....TT',
      'TT.......==............######.TT',
      'TT.*.....==............#****#.TT',
      'TT.......============..#****#.TT',
      'TT.......============S.#****#.TT',
      'TT..~~~~......==.......##..##.TT',
      'TT.~~~~~......==..............TT',
      'TT.~~~~~.vvvvv==vvvvvvv.,.....TT',
      'TT.~~~~....*..==....*.........TT',
      'TT............==..............TT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    ],
    objects: [
      { kind: 'building', x: 5, y: 4, sprite: 'house_red', to: 'home_1f', ...HOUSE_ENTRY },
      { kind: 'building', x: 21, y: 4, sprite: 'house_blue', to: 'kai_house', ...HOUSE_ENTRY },
      { kind: 'building', x: 12, y: 12, sprite: 'lab', to: 'lab_in', tx: 7, ty: 8 },
      { kind: 'sign', x: 13, y: 7, text: 'さとやまの むら\nそらに いちばん ちかい たんぼの むら', style: 'post' },
      { kind: 'sign', x: 21, y: 18, text: 'ツクモ モンスター けんきゅうじょ', style: 'post' },
      { kind: 'decor', x: 4, y: 7, sprite: 'mailbox', solid: true, text: '{player}の いえの ゆうびんうけ。' },
      { kind: 'decor', x: 26, y: 7, sprite: 'mailbox', solid: true, text: '{rival}の いえの ゆうびんうけ。' },
      { kind: 'decor', x: 19, y: 21, sprite: 'bench', solid: true },
      { kind: 'npc', x: 11, y: 20, sprite: 'oldman', facing: 'left', move: 'look', text: 'この いけには むかしから モンスターが すんでおる。\nみずべで しずかに していると、 たまに かおを だすんじゃ。' },
      { kind: 'npc', x: 24, y: 11, sprite: 'girl', move: 'wander', text: 'くさむらに はいると やせいの モンスターが とびだして くるの。\nじぶんの モンスターを もってないと あぶないよ！' },
      { kind: 'npc', x: 18, y: 3, sprite: 'boy', move: 'look', text: 'みて！ そらに しまが うかんでる！\nいつか あそこまで いって みたいなあ！' },
      {
        kind: 'trigger', x: 14, y: 2, w: 4, h: 1, hideIf: FLAGS.gotStarter, script: async (s) => {
          await s.say('……あっ、 まって！ {player}！', PROF);
          await s.say('くさむらは モンスターが でて あぶないよ！\nまずは けんきゅうじょに おいで。 わたす ものが あるんだ。', PROF);
          await s.move('player', 'd');
        },
      },
    ],
    edges: { n: { to: 'route1', offset: 0 } },
    entries: { south: { x: 15, y: 1, facing: 'down' } },
  },
  smallHouse('kai_house', '{rival}の いえ', { to: 'satoyama', x: 23, y: 8 }, [
    { kind: 'npc', x: 3, y: 3, sprite: 'kai_mama', facing: 'down', move: 'look', script: async (s) => {
      if (!s.flag(FLAGS.gotStarter)) await s.say('{rival}なら あさ はやく とびだして いったわ。\nきょうは はかせから モンスターを もらう ひなんですって。', '{rival}の おかあさん');
      else await s.say('{rival}ったら モンスターを もらってから\nずっと そとで とっくんしてるのよ。 {player}ちゃんも がんばってね。', '{rival}の おかあさん');
    } },
  ], 'b'),
  {
    id: 'lab_in', name: 'ツクモ けんきゅうじょ', theme: 'indoor', bgm: 'lab', indoor: true,
    rows: [
      '|||||||||||||',
      '|||||||||||||',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttmtttt|',
      '|||||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 1, y: 2, sprite: 'machine', solid: true, text: 'むずかしそうな きかいが うなっている。' },
      { kind: 'decor', x: 2, y: 2, sprite: 'machine', solid: true },
      { kind: 'decor', x: 4, y: 2, sprite: 'bookshelf', solid: true, text: '「いせきの ルーンと モンスターの かんけい」という ぶあつい ほん。' },
      { kind: 'decor', x: 5, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 9, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 10, y: 2, sprite: 'bookshelf', solid: true },
      { kind: 'decor', x: 11, y: 2, sprite: 'pc', solid: true, script: async (s) => { s.sfx('pc'); await s.say('{player}は パソコンの スイッチを いれた！'); await s.pc(); } },
      { kind: 'decor', x: 7, y: 4, sprite: 'table', solid: true, text: 'カプセルが ならんでいる。' },
      { kind: 'decor', x: 8, y: 4, sprite: 'table', solid: true, text: 'カプセルが ならんでいる。' },
      { kind: 'decor', x: 1, y: 7, sprite: 'plant', solid: true },
      { kind: 'decor', x: 11, y: 7, sprite: 'plant', solid: true },
      { kind: 'npc', id: 'prof', x: 7, y: 3, sprite: 'tsukumo', facing: 'down', move: 'still', script: profScript },
      { kind: 'npc', id: 'kai', x: 5, y: 4, sprite: 'kai', facing: 'right', move: 'still', hideIf: 'kai_left_lab', text: 'おそいぞ {player}！ はかせが まってるぞ！' },
      { kind: 'npc', id: 'lab_aide', x: 3, y: 6, sprite: 'scientist', move: 'wander', text: 'はかせは そらに うかぶ しまの なぞを とこうとしているんだ。\nいせきの いしに かかれた ルーンに ヒントが あるらしい。' },
    ],
    warps: [{ x: 7, y: 8, to: 'satoyama', tx: 15, ty: 17, facing: 'down' }],
  },
];

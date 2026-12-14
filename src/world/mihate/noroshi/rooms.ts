/**
 * ノロシの へや（docs/v2/WORLD.md §4.12）: のろし台 3 かい・院の ぜんせんじょ・てあわせじょ・やどや・いこいのいえ・よろずや・いえ 2。
 *  - のろし台 1 かい: のろしもり（依頼 Q50 のろしの ばん）。証 7 で ひるに くると「よるに また」（C5 の まえぶれ）
 *  - のろし台 2・3 かい: ゆうがた〜よる だけ ヨハク団の ぬりて（Q50）。3 かいの 火（ひかりの みち の もと）
 *  - ぜんせんじょ: はじめて 入ると ナガメ・ハコベが 第3幕の はなし（mh_no_outpost_talk）。ナガメは 依頼 Q53 ずかん 120
 */
import type { MapDef, Script } from '../../types';
import { restScript } from '../../maps/common';
import { CAST, talk } from '../cast';
import { person } from '../hatenashi/common';
import { mhHeal, mhHouse, mhShop } from '../chuuban/common';
import { MH_FLAGS as F } from '../story';
import { CL, fogNow } from '../climax/flags';
import { BEACON3_CLIMAX_OBJECTS, defectReady, defectScene } from '../climax/noroshi';
import { tsuzuriInn } from '../climax/letter';
import { LATER, LMN, NO } from './flags';
import { noroshiDojoLineup } from './trainers';
import { BEACON_1F_SCENERY, BEACON_2F_SCENERY, BEACON_3F_SCENERY, BEACON_GROUND, BEACON_TOP_LOOK } from './look';

const M = 'noroshi';
const NIGHT = { time: ['evening', 'night'] } as const;

// ------------------------------------------------------------ のろし台
/** のろし台 1 かいに 入った とき（C5 の まえぶれ: 証 7 で よる でなければ「よるに また」） */
const beacon1Enter: Script = async (s) => {
  if (s.badges() < 7 || s.flag(LATER.tsuzuriDefect) || s.time() === 'night') return;
  const n = 'のろしもり';
  await s.say('おお、 あんたか。 さっき みなとで\nしろい めんの おんなを みた。', n);
  await s.say('のろしだいを みあげて おった。\nよるに また きて くれんか。', n);
};

const keeper: Script = async (s) => {
  const n = 'のろしもり';
  if (fogNow(s)) {
    await s.say('ひが…… きえて しもうた。\nなんど つけても すぐ きりに けされる。', n);
    await s.say('この まちの なまえも\nのどまで でて おるのに……。', n);
    return;
  }
  if (s.time() === 'evening' || s.time() === 'night') {
    await s.say('ひは うえで もえて おる。\nきりの うみに みちが できて おろう。', n);
    await s.say('あの ひかりの みちを たどれば\nふねは まよわん。', n);
    return;
  }
  await s.say('ひるは まきを はこんで おく。\nゆうがたに なったら ひを いれる。', n);
  await s.say('のろしは この まちの いのち じゃ。', n);
};

/** 3 かい（のろしの 火）。ゆうがた〜よる はじめて 来たら 火の はなし。C5 の フック */
const beacon3Enter: Script = async (s) => {
  const lit = (s.time() === 'evening' || s.time() === 'night') && !fogNow(s);
  if (lit && !s.flag(NO.beaconLit)) {
    s.set(NO.beaconLit);
    await s.say('―― のろしの ひが あかあかと\nもえている。');
    await s.say('ひかりが きりの うみに\nまっすぐ のびて いく。');
  }
  // C5 ツヅリの 寝返り（STORY.md §5.5。よる・証 7。ボカシ 2 → めんを はずし、うら にっしの うつしを わたす。../climax/noroshi.ts）
  if (defectReady(s)) await defectScene(s);
};

const fireView: Script = async (s) => {
  if (fogNow(s)) {
    await s.say('まどの そとは まっしろ。\nのろしの ひも きえて いる。');
    return;
  }
  if (s.time() !== 'evening' && s.time() !== 'night') {
    await s.say('まどの そとは しろい きりの うみ。\nひるの のろしは まだ ともって いない。');
    return;
  }
  await s.say('まどの そと、 きりの うみに\nひかりの みちが のびている。');
  await s.landmark(LMN.lightRoad);
};

const BEACON_1F: MapDef = {
  id: 'noroshi_beacon', name: 'のろしだい', theme: 'indoor', bgm: 'mh_noroshi', indoor: true,
  groundTex: BEACON_GROUND, scenery: BEACON_1F_SCENERY,
  rows: [
    '||||||||||||',
    '||||||||||||',
    '|tttttttttt^',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '|ttttmttttt|',
    '||||||||||||',
  ],
  objects: [
    { kind: 'npc', id: 'noroshimori', x: 5, y: 3, sprite: 'oldman', facing: 'down', move: 'still', script: keeper },
    { kind: 'decor', x: 1, y: 2, sprite: 'firewood', solid: true },
    { kind: 'decor', x: 2, y: 2, sprite: 'firewood', solid: true },
    { kind: 'decor', x: 8, y: 6, sprite: 'barrel', solid: true },
    { kind: 'decor', x: 1, y: 6, sprite: 'bookshelf', solid: true, text: '『のろしもり にっし』\nまいばん ひを いれた ときが かいてある。' },
    person(9, 4, 'lass', { facing: 'left', text: 'うえは かぜが つよいの。\nかいだんで ころばないでね。' }),
  ],
  warps: [
    { x: 5, y: 8, to: M, tx: 20, ty: 13, facing: 'down' },
    { x: 11, y: 2, to: 'noroshi_beacon_2f', tx: 10, ty: 2, facing: 'left' },
  ],
  onEnter: beacon1Enter,
};

const BEACON_2F: MapDef = {
  id: 'noroshi_beacon_2f', name: 'のろしだい 2かい', theme: 'indoor', bgm: 'mh_noroshi', indoor: true,
  groundTex: BEACON_GROUND, scenery: BEACON_2F_SCENERY,
  rows: [
    '||||||||||||',
    '||||||||||||',
    '^tttttttttt^',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '||||||||||||',
  ],
  objects: [
    { kind: 'decor', x: 3, y: 5, sprite: 'crate', solid: true },
    { kind: 'decor', x: 4, y: 5, sprite: 'firewood', solid: true },
    { kind: 'decor', x: 8, y: 5, sprite: 'firewood', solid: true },
    { kind: 'trainer', x: 5, y: 3, trainer: 'mh_grunt_no_a', sprite: 'mh_yohaku_m', facing: 'up', sight: 1, when: NIGHT },
  ],
  warps: [
    { x: 11, y: 2, to: 'noroshi_beacon', tx: 10, ty: 2, facing: 'left' },
    { x: 0, y: 2, to: 'noroshi_beacon_3f', tx: 1, ty: 2, facing: 'right' },
  ],
};

const BEACON_3F: MapDef = {
  id: 'noroshi_beacon_3f', name: 'のろしだい てっぺん', theme: 'indoor', bgm: 'mh_noroshi', indoor: true,
  groundTex: BEACON_GROUND, look: BEACON_TOP_LOOK, scenery: BEACON_3F_SCENERY,
  rows: [
    '||||||||||||',
    '||||||||||||',
    '^tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '|tttttttttt|',
    '||||||||||||',
  ],
  objects: [
    // のろしの 火（C8 の 霧の あいだは きえて、霧の主が しずまると もどる）
    { kind: 'decor', x: 5, y: 4, sprite: 'campfire', solid: true, when: NIGHT, hideIf: CL.noroshiFog, text: 'のろしの ひ。\nあつくて ちかよれない。' },
    { kind: 'decor', x: 5, y: 4, sprite: 'campfire', solid: true, when: NIGHT, showIf: CL.kiriCalmed, text: 'のろしの ひ。\nふたたび あかあかと もえて いる。' },
    { kind: 'decor', x: 5, y: 4, sprite: 'firewood', solid: true, when: NIGHT, showIf: CL.noroshiFog, hideIf: CL.kiriCalmed, text: 'きえた のろしの ろ。\nまきが しめって つめたい。' },
    { kind: 'decor', x: 5, y: 4, sprite: 'firewood', solid: true, when: { time: ['morning', 'day'] }, text: 'のろしの ろ。\nまきが くまれて いる。' },
    { kind: 'decor', x: 5, y: 2, sprite: 'window', solid: true, script: fireView },
    { kind: 'decor', x: 8, y: 2, sprite: 'window', solid: true, script: fireView },
    { kind: 'trainer', x: 8, y: 5, trainer: 'mh_grunt_no_b', sprite: 'mh_yohaku_f', facing: 'left', sight: 3, when: NIGHT },
    ...BEACON3_CLIMAX_OBJECTS,
  ],
  warps: [{ x: 0, y: 2, to: 'noroshi_beacon_2f', tx: 1, ty: 2, facing: 'right' }],
  onEnter: beacon3Enter,
};

// ------------------------------------------------------------ 院の ぜんせんじょ
/** はじめて 入った とき: ナガメ と ハコベが 第3幕の はなし */
const outpostEnter: Script = async (s) => {
  if (s.flag(NO.outpostTalk) || !s.flag(F.hub3Arrived)) return;
  s.set(NO.outpostTalk);
  await s.move('player', 'uu');
  s.face('player', 'right');
  await talk(s, 'nagame', 'にっこり', '{player}！ まってたよ。\nノロシへ ようこそ！');
  await talk(s, 'nagame', 'わくわく', 'ここが いんの ぜんせんじょ。\nきりの うみを しらべる さいぜんせん！');
  await talk(s, 'nagame', 'まじめ', 'にしは ミシラズの うみ。 しまが\nじかんで でたり きえたり するの。');
  await talk(s, 'nagame', 'まじめ', 'ひがしは あまのふち。 かぜに のって\nとぶ たかい たかい がけの くに。');
  await talk(s, 'nagame', 'にっこり', 'どちらにも しるべもりが いるよ。\nすきな ほうから まわってね。');
  s.face('player', 'left');
  await talk(s, 'hakobe', 'きりっ', 'わたしは みなとで きりの なかの\nこを さがす！ ずかんに ない こ！');
  await talk(s, 'hakobe', 'しんぱい', 'きりの ひは したの みなとが\nまよいぎりに なるって。 きを つけてね。');
  s.face('player', 'right');
  await talk(s, 'nagame', 'てれわらい', 'それと…… ずかんが 120しゅ\nうまったら、 みせて ほしいな！');
};

const outpostChief: Script = async (s) => {
  const n = 'ぜんせんじょちょう';
  await s.say('きりの うみは ちずに かけない\nところ ばかり だ。', n);
  await s.say('にしの うみも ひがしの がけも\nきみたちの ちずが たよりだよ。', n);
};

const OUTPOST: MapDef = {
  id: 'noroshi_outpost', name: 'そくずいん ノロシ ぜんせんじょ', theme: 'indoor', bgm: 'mh_institute', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttttttmttttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', id: 'outpost_chief', x: 7, y: 3, sprite: 'scientist', facing: 'down', move: 'still', script: outpostChief },
    { kind: 'decor', x: 6, y: 4, sprite: 'desk', solid: true },
    { kind: 'decor', x: 7, y: 4, sprite: 'desk', solid: true },
    { kind: 'decor', x: 8, y: 4, sprite: 'desk', solid: true },
    { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: '『きりの うみ かんそく にっし』\nまいにち きりの こさが かいてある。' },
    { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 13, y: 2, sprite: 'machine', solid: true, text: 'ミハテの ちほうぎ。 ノロシの\nきたは まだ まっしろだ。' },
    { kind: 'decor', x: 14, y: 8, sprite: 'plant', solid: true },
    { kind: 'npc', id: 'nagame_no', x: 8, y: 7, sprite: 'mh_nagame', facing: 'left', move: 'still', showIf: F.hub3Arrived, script: async (s) => {
      await talk(s, 'nagame', 'にっこり', 'にしも ひがしも、 きりの なかに\nまだ しらない こが いる はず！');
    } },
    { kind: 'npc', id: 'hakobe_no_ob', x: 6, y: 7, sprite: 'mh_hakobe', facing: 'right', move: 'still', showIf: F.hub3Arrived, script: async (s) => {
      await talk(s, 'hakobe', 'にかっ', 'きりの なかの こ、 ぜったい\nみつけて みせるんだから！');
    } },
    person(12, 6, 'ace_f', { facing: 'left', text: 'ここは さいぜんせん。\nみならいも おおいそがし よ。' }),
  ],
  warps: [{ x: 7, y: 9, to: M, tx: 34, ty: 14, facing: 'down' }],
  onEnter: outpostEnter,
};

// ------------------------------------------------------------ てあわせじょ
const DOJO_WEEK = 'mh_no_dojo_week';

const dojoMaster: Script = async (s) => {
  const n = 'みさきの しはん';
  const week = Math.floor(s.clock().day / 7) + 1;
  if (s.getVar(DOJO_WEEK) === week) {
    await s.say('こんしゅうの 5にんは もう ぬいたな。\nらいしゅう また こい。', n);
    return;
  }
  await s.say('ここは みさきの てあわせじょ。\nきりの うみの つわものが あつまる。', n);
  await s.say('まいしゅう ちがう 5にん。\nぬいたら しるしを やろう。', n);
  if (!(await s.yesno('てあわせ しますか？'))) { await s.say('いつでも まって いるぞ。', n); return; }
  const lineup = noroshiDojoLineup(week);
  for (let i = 0; i < lineup.length; i++) {
    await s.say(`${i + 1}にんめ！`, n);
    const won = await s.battle(lineup[i], { canLose: true });
    if (!won) { await s.say('まだまだ！ からだを やすめて\nまた いどめ。', n); return; }
    if (i < lineup.length - 1) await s.heal();
  }
  s.setVar(DOJO_WEEK, week);
  await s.say('みごと！ みさきの 5にん ぬき！\nこれは しるしの しな。', n);
  await s.give('high_capsule', 3);
};

const DOJO: MapDef = {
  id: 'noroshi_dojo', name: 'みさきの てあわせじょ', theme: 'indoor', bgm: 'mh_dojo', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttttttmttttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 7, y: 3, sprite: 'ace_m', facing: 'down', move: 'still', script: dojoMaster },
    { kind: 'sign', x: 7, y: 1, style: 'none', text: 'かけじく。\n『きりの なかでも ひを たやすな』' },
    { kind: 'decor', x: 1, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 14, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 1, y: 11, sprite: 'plant', solid: true },
    { kind: 'decor', x: 14, y: 11, sprite: 'plant', solid: true },
    person(12, 9, 'boy', { facing: 'left', text: 'しはんは むかし ふなのり だったんだって！' }),
  ],
  warps: [{ x: 7, y: 12, to: M, tx: 40, ty: 43, facing: 'down' }],
};

// ------------------------------------------------------------ やどや・いえ・いこいのいえ・よろずや
const innkeeper: Script = async (s) => {
  const n = 'やどの あるじ';
  if (fogNow(s)) await s.say('いらっしゃい。 ここは…… ええと、\nやど です。 まちの なまえが でて こなくて。', n);
  else await s.say('きりの うみの やど へ ようこそ。\nまどから のろしが みえますよ。', n);
  if (!(await s.yesno('やどで やすみますか？'))) { await s.say('また どうぞ。', n); return; }
  await s.fadeOut(16);
  await s.heal();
  await s.fadeIn(16);
  await s.say('よく ねむれましたか？\nモンスターたちも げんきですよ。', n);
  await restScript(s);
};

const INN: MapDef = {
  ...mhHouse('noroshi_inn', 'きりみの やど', { to: M, x: 42, y: 14 }, [
    { kind: 'npc', id: 'innkeeper_no', x: 4, y: 2, sprite: 'man', facing: 'down', move: 'still', script: innkeeper },
    { kind: 'decor', x: 6, y: 2, sprite: 'bed', solid: true },
    { kind: 'decor', x: 8, y: 2, sprite: 'bed', solid: true },
    person(2, 5, 'sailor', { facing: 'right', text: 'きりで ふねが でない ひは\nここで ひと やすみ さ。' }),
    // C5 の あとの ツヅリ（依頼 Q52 ツヅリの てがみ。../climax/letter.ts）
    { kind: 'npc', id: 'tsuzuri_inn', x: 7, y: 4, sprite: CAST.tsuzuri.char, facing: 'left', move: 'still', showIf: CL.tsuzuriDefect, script: tsuzuriInn },
  ], 'b'),
  bgm: 'mh_noroshi',
};

const HOUSE1: MapDef = {
  ...mhHouse('noroshi_house1', 'ノロシの いえ', { to: M, x: 35, y: 21 }, [
    person(3, 3, 'oldwoman', { script: async (s) => {
      await s.say('10ねん まえまでは はれた あさに\nトオミじまの とうが みえたのよ。', 'おばあさん');
      await s.say('きりが こく なって から\nもう いちども みて いないわ。', 'おばあさん');
    } }),
    person(6, 5, 'girl', { move: 'wander', text: 'のろしもりの おじいちゃん、\nまいばん ひとりで ひを いれるの。' }),
  ]),
  bgm: 'mh_noroshi',
};

const HOUSE2: MapDef = {
  ...mhHouse('noroshi_house2', 'ノロシの いえ', { to: M, x: 41, y: 21 }, [
    person(3, 3, 'fisher', { script: async (s) => {
      await s.say('きりの うみの さかなは\nよるに なると うかんで くる。', 'りょうし');
      await s.say('のろしの ひかりに あつまるんだ。\nふしぎな もんだろ？', 'りょうし');
    } }),
    person(6, 4, 'woman', { facing: 'left', text: 'みなとの きりがねが なったら\nふねが かえって くる あいず よ。' }),
  ], 'b'),
  bgm: 'mh_noroshi',
};

const HEAL = mhHeal('noroshi_heal', 'ノロシの いこいのいえ', { to: M, x: 34, y: 33 }, [
  person(9, 6, 'hiker', { facing: 'left', text: 'きりの とうげで なんども もどされた。\nはりばこ、 かって おけば よかった。' }),
]);

const SHOP = mhShop('noroshi_shop', 'ノロシの よろずや', { to: M, x: 41, y: 32 },
  ['high_capsule', 'net_capsule', 'dusk_capsule', 'drop_l', 'drop_max', 'cure_all', 'revive', 'repel_l', 'return_thread'],
  [{ badges: 7, items: ['revive_max', 'pp_drop'] }],
);

export const NOROSHI_ROOMS: MapDef[] = [BEACON_1F, BEACON_2F, BEACON_3F, OUTPOST, DOJO, INN, HOUSE1, HOUSE2, HEAL, SHOP];

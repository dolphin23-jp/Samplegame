/**
 * 天空の塔（アマツシマの北）。1 かいは いこいのいえと みせ。門番は 8 つの証と首領を止めたことを見る。
 * 2 かい ライバル最終戦 → 3〜6 かい 四天（ヒョウカ・ゴウキ・ヤミ・ヒメ）→ 屋上 空の王者ソラネ → エンディング。
 * 四天の部屋は クリア前は 下りの階段が ふさがる（負けたら 1 かいから やりなおし）。クリア後は 再戦（Lv が上がる）。
 */
import type { MapDef, MapObj, Script } from '../types';
import { FLAGS, rivalTrainerId, VAR_STARTER } from '../story';
import { healScript, pcScript } from './common';
import { F3, WHO } from './ch3_util';

const E4_KEYS = ['hyoka', 'gouki', 'yami', 'hime'] as const;
const e4Flag = (k: string): string => `ch3_e4_${k}`;

// ------------------------------------------------------------ 1 かい
const gateGuard: Script = async (s) => {
  if (s.badges() < 8) {
    await s.say('ここは てんくうの とう。\n8つの しれんの あかしを もつ ものしか\nとおす わけには いきません。', 'もんばん');
    await s.say(`いま あなたの あかしは ${s.badges()}つ。\nまた おこしください。`, 'もんばん');
    return;
  }
  if (!s.flag(FLAGS.yunagiDefeated)) {
    await s.say('8つの あかし…… たしかに。\nですが いまは とうを とじて います。', 'もんばん');
    await s.say('ひがしの そらの さいだんで ただならぬ\nけはいが するのです。 そちらを どうか……！', 'もんばん');
    return;
  }
  await s.say('8つの あかし、 そして そらの さわぎを\nしずめた ゆうき。 しかと みとどけました。', 'もんばん');
  await s.say('この さきは そらの おうじゃへの みち。\nいちど のぼれば あともどりは できません。', 'もんばん');
  await s.say('じゅんびが できたら おすすみください！', 'もんばん');
  s.set(F3.towerGate);
  await s.move('guard', s.pos().x === 6 ? 'r' : 'l');
  s.face('guard', 'down');
};

const lobbyShop: Script = async (s) => {
  await s.say('ちょうせんしゃの かたへ。\nさいごの そなえを どうぞ。', 'みせの ひと');
  await s.shop(['high_capsule', 'timer_capsule', 'drop_max', 'drop_all', 'cure_all', 'revive', 'revive_max', 'pp_drop', 'x_atk', 'x_def', 'x_spa', 'x_spd', 'x_spe']);
};

const LOBBY: MapDef = {
  id: 'sky_tower', name: 'てんくうの とう', theme: 'indoor', bgm: 'tower', indoor: true,
  rows: [
    '|||||||||||||||',
    '|||||||||||||||',
    '||ttt||^||ttt||',
    '|ttttttttttttt|',
    '|tKKKtttttKKKt|',
    '|ttttttttttttt|',
    '|ttttttttttttt|',
    '|ttttttttttttt|',
    '|ttttttttttttt|',
    '|ttttttmtttttt|',
    '|||||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 3, y: 3, sprite: 'nurse', facing: 'down', move: 'still', script: healScript },
    { kind: 'decor', x: 2, y: 2, sprite: 'heal_machine', solid: true },
    { kind: 'npc', x: 11, y: 3, sprite: 'clerk', facing: 'down', move: 'still', script: lobbyShop },
    { kind: 'decor', x: 10, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'decor', x: 12, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'decor', x: 1, y: 6, sprite: 'pc_terminal', solid: true, script: pcScript },
    { kind: 'decor', x: 1, y: 8, sprite: 'plant', solid: true },
    { kind: 'decor', x: 13, y: 8, sprite: 'plant', solid: true },
    { kind: 'decor', x: 7, y: 6, sprite: 'rug' },
    { kind: 'decor', x: 4, y: 7, sprite: 'statue', solid: true, text: 'れきだいの そらの おうじゃの なが\nきざまれている。 いちばん うえは 「ソラネ」。' },
    { kind: 'npc', id: 'guard', x: 7, y: 3, sprite: 'guard', facing: 'down', move: 'still', hideIf: F3.towerGate, script: gateGuard },
    { kind: 'npc', x: 6, y: 3, sprite: 'guard', facing: 'right', move: 'still', showIf: F3.towerGate, script: async (s) => {
      if (s.flag(FLAGS.gameClear)) {
        await s.say('おうじゃさま！ してんの かたがたも\nさいせんを たのしみに されて いますよ。', 'もんばん');
      } else {
        await s.say('まけて しまったら ここから\nやりなおしです。 どうか ごぶうんを！', 'もんばん');
      }
    } },
    { kind: 'npc', x: 11, y: 7, sprite: 'ace_m', facing: 'left', move: 'look', text: 'してんは こおり・かくとう・あく・フェアリー。\nおれは さいしょの へやで こおりづけさ……' },
  ],
  warps: [
    { x: 7, y: 9, to: 'amatsushima', tx: 21, ty: 10, facing: 'down' },
    { x: 7, y: 2, to: 'sky_tower_2', tx: 6, ty: 9, facing: 'up' },
  ],
  // 四天は つづけて 勝たないと いけない（1 かいに もどると やりなおし）
  onEnter: async (s) => {
    for (const k of E4_KEYS) s.set(e4Flag(k), false);
  },
};

// ------------------------------------------------------------ 上の階（同じ形の部屋）
interface RoomOpt {
  id: string;
  name: string;
  floor: 'f' | 't';
  battleBg: string;
  dark?: boolean;
  /** 上の階段の封印が解けるフラグ */
  seal: string;
  /** 下の階段を クリアまで ふさぐか */
  oneWay: boolean;
  up: { to: string; tx: number; ty: number };
  down: { to: string; tx: number; ty: number };
  objects: MapObj[];
}

function room(o: RoomOpt): MapDef {
  const f = o.floor.repeat(11);
  return {
    id: o.id, name: o.name, theme: 'indoor', bgm: 'tower', indoor: true, battleBg: o.battleBg, dark: o.dark,
    rows: [
      '|||||||||||||',
      '|||||||||||||',
      '||||||^||||||',
      `|${f}|`, `|${f}|`, `|${f}|`, `|${f}|`, `|${f}|`, `|${f}|`, `|${f}|`,
      '||||||^||||||',
      '|||||||||||||',
    ],
    objects: [
      { kind: 'decor', x: 6, y: 2, sprite: 'rune_stone', solid: true, hideIf: o.seal, text: 'ふしぎな ちからで かいだんが\nとざされている。' },
      ...(o.oneWay ? [{ kind: 'decor', x: 6, y: 10, sprite: 'rune_stone', solid: true, hideIf: FLAGS.gameClear, text: 'もどる かいだんは ふさがれている。\nすすむ しか ない！' } as MapObj] : []),
      ...o.objects,
    ],
    warps: [
      { x: 6, y: 2, ...o.up, facing: 'up' },
      { x: 6, y: 10, ...o.down, facing: 'down' },
    ],
  };
}

// ライバル最終戦
const rival4Event: Script = async (s) => {
  await s.say('{player}！ やっぱり きたな！', WHO.rival);
  s.faceToPlayer('kai');
  await s.say('さとやまの むらを でた ひから\nずっと きみの せなかを おいかけてきた。', WHO.rival);
  await s.say('でも きょうは おいかけるんじゃない。\nならんで、 そして こえて みせる！', WHO.rival);
  await s.say('いくぞ、 {player}！\nこれが おれたちの さいごの しょうぶだ！', WHO.rival);
  if (!(await s.battle(rivalTrainerId('rival4', s.getVar(VAR_STARTER))))) return;
  await s.say('……あーあ。 くやしいけど すっきりした！', WHO.rival);
  await s.say('この うえは してん、 そして おうじゃだ。\nきみなら いける。 おれが ほしょうする！', WHO.rival);
  s.set(F3.rival4);
  s.sfx('shine');
  await s.say('かいだんの ふういんが とけた！');
  await s.move('kai', 'l');
  s.face('kai', 'right');
};

function eliteScript(key: string, who: string, intro: string[], done: string): Script {
  return async (s) => {
    if (s.flag(e4Flag(key))) {
      await s.say(done, who);
      return;
    }
    for (const line of intro) await s.say(line, who);
    const id = s.flag(FLAGS.gameClear) ? `elite_${key}_2` : `elite_${key}`;
    if (!(await s.battle(id))) return;
    s.set(e4Flag(key));
    s.sfx('shine');
    await s.say('かいだんの ふういんが とけた！');
  };
}

const RIVAL_ROOM = room({
  id: 'sky_tower_2', name: 'てんくうの とう 2かい', floor: 't', battleBg: 'tower', seal: F3.rival4, oneWay: false,
  up: { to: 'sky_tower_3', tx: 6, ty: 9 }, down: { to: 'sky_tower', tx: 7, ty: 3 },
  objects: [
    { kind: 'npc', id: 'kai', x: 6, y: 4, sprite: 'kai', facing: 'up', move: 'still', hideIf: F3.rival4, script: rival4Event },
    { kind: 'trigger', x: 1, y: 7, w: 11, h: 1, hideIf: F3.rival4, script: async (s) => {
      await s.exclaim('kai');
      await rival4Event(s);
    } },
    { kind: 'decor', x: 2, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 10, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 6, y: 6, sprite: 'rug' },
  ],
});

const HYOKA_ROOM = room({
  id: 'sky_tower_3', name: 'ひょうけつの へや', floor: 't', battleBg: 'snow', seal: e4Flag('hyoka'), oneWay: true,
  up: { to: 'sky_tower_4', tx: 6, ty: 9 }, down: { to: 'sky_tower_2', tx: 6, ty: 3 },
  objects: [
    { kind: 'npc', x: 6, y: 4, sprite: 'e_hyoka', facing: 'down', move: 'still', script: eliteScript('hyoka', 'ヒョウカ', [
      'ようこそ、 てんくうの とうへ。\nわたしは してんの ヒョウカ。',
      'ここに きた ものは みんな こごえて かえるの。\nあなたは どうかしら？',
    ], 'さあ、 つぎの へやへ。\nこおりの つぎは ねっけつよ。') },
    { kind: 'decor', x: 2, y: 4, sprite: 'snowman', solid: true },
    { kind: 'decor', x: 10, y: 4, sprite: 'snowman', solid: true },
    { kind: 'decor', x: 2, y: 8, sprite: 'vase', solid: true },
    { kind: 'decor', x: 10, y: 8, sprite: 'vase', solid: true },
  ],
});

const GOUKI_ROOM = room({
  id: 'sky_tower_4', name: 'てっけんの へや', floor: 'f', battleBg: 'mountain', seal: e4Flag('gouki'), oneWay: true,
  up: { to: 'sky_tower_5', tx: 6, ty: 9 }, down: { to: 'sky_tower_3', tx: 6, ty: 3 },
  objects: [
    { kind: 'npc', x: 6, y: 4, sprite: 'e_gouki', facing: 'down', move: 'still', script: eliteScript('gouki', 'ゴウキ', [
      'おう！ よくぞ ヒョウカを こえてきた！\nわしは してんの ゴウキ！',
      'ことばは いらん！ こぶしで かたれ！\nいざ、 じんじょうに しょうぶ！',
    ], 'わっはっは！ よい しょうぶであった！\nさきへ すすめい！') },
    { kind: 'decor', x: 2, y: 4, sprite: 'cushion', solid: true },
    { kind: 'decor', x: 10, y: 4, sprite: 'cushion', solid: true },
    { kind: 'decor', x: 6, y: 7, sprite: 'rug' },
    { kind: 'decor', x: 1, y: 3, sprite: 'pickaxe_rack', solid: true, text: 'きたえぬかれた ぼくとうが ならんでいる。' },
  ],
});

const YAMI_ROOM = room({
  id: 'sky_tower_5', name: 'しんやの へや', floor: 't', battleBg: 'night', dark: true, seal: e4Flag('yami'), oneWay: true,
  up: { to: 'sky_tower_6', tx: 6, ty: 9 }, down: { to: 'sky_tower_4', tx: 6, ty: 3 },
  objects: [
    { kind: 'npc', x: 6, y: 4, sprite: 'e_yami', facing: 'down', move: 'still', script: eliteScript('yami', 'ヤミ', [
      '……くらい？ すぐに なれるよ。\nぼくは してんの ヤミ。',
      'くらやみの なかで ほんとうに みえる ものを\nおしえて あげる。',
    ], '……ひかりの ほうへ いきなよ。\nきみには そっちが にあってる。') },
    { kind: 'decor', x: 3, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 9, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 1, y: 9, sprite: 'vase', solid: true },
    { kind: 'decor', x: 11, y: 9, sprite: 'vase', solid: true },
  ],
});

const HIME_ROOM = room({
  id: 'sky_tower_6', name: 'はなぞのの へや', floor: 'f', battleBg: 'shrine', seal: e4Flag('hime'), oneWay: true,
  up: { to: 'sky_tower_top', tx: 8, ty: 11 }, down: { to: 'sky_tower_5', tx: 6, ty: 3 },
  objects: [
    { kind: 'npc', x: 6, y: 4, sprite: 'e_hime', facing: 'down', move: 'still', script: eliteScript('hime', 'ヒメ', [
      'ごきげんよう！ わたくしが してんの ヒメ。\nさいごの へやへ ようこそ ですわ！',
      'かわいい だけだと おもったら おおまちがい。\nほんきで おあいて してさしあげますわ！',
    ], 'この うえで ソラネさまが おまちですわ。\nがんばって くださいまし！') },
    { kind: 'decor', x: 2, y: 3, sprite: 'flowerbed' },
    { kind: 'decor', x: 10, y: 3, sprite: 'flowerbed' },
    { kind: 'decor', x: 2, y: 8, sprite: 'plant', solid: true },
    { kind: 'decor', x: 10, y: 8, sprite: 'plant', solid: true },
    { kind: 'decor', x: 6, y: 7, sprite: 'rug' },
  ],
});

// ------------------------------------------------------------ 屋上（空の王者）とエンディング
const ending: Script = async (s) => {
  await s.say('かぜが やんだわ。 そらも いまは\nあなたの かちを しずかに いわって いる。', WHO.sorane);
  await s.say('{player}ーっ！', WHO.rival);
  s.show('kai', 7, 11);
  s.show('prof', 9, 11);
  await s.move('kai', 'uuuuu', { speed: 2 });
  await s.move('prof', 'uuuuu');
  s.faceToPlayer('kai');
  s.faceToPlayer('prof');
  await s.say('やったな！ ほんとうに やったんだな！\nおれの おさななじみが そらの おうじゃだ！', WHO.rival);
  await s.say('おめでとう、 {player}。\nずっと みまもって いて よかった。', WHO.prof);
  await s.say('さとやまの むらで はじめて あった\nあの ちいさな 1ぴきを おぼえているかい？', WHO.prof);
  await s.say('きみたちが いっしょに あるいた みちが\nこの ちほうを すこし やさしく したんだ。', WHO.prof);
  await s.say('さあ、 でんどうの きろくを のこしましょう。\nあなたと なかまたちの なまえを そらに。', WHO.sorane);
  s.sfx('shine');
  await s.fadeOut(40);
  await s.credits();
  s.set(FLAGS.gameClear);
  if (s.flag('ch3_amaka_judged') && !s.flag('ch3_amaka_caught')) s.set('ch3_amaka_retry');
  await s.warp('home_2f', 2, 3, 'down');
  await s.heal(); // ひとばん やすんで なかまも げんきに（ふっかつ ばしょも いえに）
  await s.say('……あさの ひかりで めが さめた。\nまどの そとに あおい そらが ひろがっている。');
  await s.say('たびは おわらない。\nそらの むこうに まだ みぬ なにかが まっている！');
};

const soraneScript: Script = async (s) => {
  if (s.flag(FLAGS.gameClear)) {
    await s.say('おかえりなさい、 おうじゃさん。\nまた そらを ながめに きたの？', WHO.sorane);
    if (!(await s.yesno('ソラネと しょうぶ しますか？'))) {
      await s.say('そう。 そらは いつでも ここに あるわ。', WHO.sorane);
      return;
    }
    if (!(await s.battle('champion_sorane_2'))) return;
    await s.say('ふふ……やっぱり あなたには かなわないわね。\nまた いつでも いらっしゃい。', WHO.sorane);
    return;
  }
  await s.say('ようこそ、 そらの いただきへ。\nわたしが そらの おうじゃ ソラネ。', WHO.sorane);
  await s.say('ここまで のぼって きた あなたの みちのり、\nかぜが ぜんぶ おしえて くれたわ。', WHO.sorane);
  await s.say('ヨイヤミだんを とめ、 そらの おうの\nいかりを しずめた ちいさな トレーナー……', WHO.sorane);
  await s.say('さいごに あなたと なかまたちの きずなを\nこの そらに しめして ちょうだい！', WHO.sorane);
  if (!(await s.battle('champion_sorane'))) return;
  await ending(s);
};

const TOP: MapDef = {
  id: 'sky_tower_top', name: 'てんくうの とう おくじょう', theme: 'sky', bgm: 'tower', battleBg: 'sky',
  rows: [
    'CCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCC',
    'CCCRpppppppppRCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCpppppppppppCCC',
    'CCCRpppppppppRCCC',
    'CCCCCCCC^CCCCCCCC',
    'CCCCCCCCCCCCCCCCC',
  ],
  objects: [
    { kind: 'npc', x: 8, y: 4, sprite: 'champion', facing: 'down', move: 'still', script: soraneScript },
    { kind: 'npc', id: 'kai', x: 7, y: 11, sprite: 'kai', facing: 'up', move: 'still', showIf: F3.never },
    { kind: 'npc', id: 'prof', x: 9, y: 11, sprite: 'tsukumo', facing: 'up', move: 'still', showIf: F3.never },
    { kind: 'decor', x: 5, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 11, y: 3, sprite: 'lantern', solid: true },
    { kind: 'decor', x: 8, y: 2, sprite: 'statue', solid: true, text: 'そらの おうじゃの いし。\nれきだいの おうじゃの なが きざまれている。' },
    { kind: 'decor', x: 8, y: 12, sprite: 'rune_stone', solid: true, hideIf: FLAGS.gameClear, text: 'もどる かいだんは ふさがれている。' },
  ],
  warps: [
    { x: 8, y: 12, to: 'sky_tower_6', tx: 6, ty: 3, facing: 'down' },
  ],
};

export const TOWER_MAPS: MapDef[] = [LOBBY, RIVAL_ROOM, HYOKA_ROOM, GOUKI_ROOM, YAMI_ROOM, HIME_ROOM, TOP];

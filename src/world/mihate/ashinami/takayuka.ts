/**
 * タカユカむら（`takayuka`。40×40。docs/v2/WORLD.md §4.4・STORY.md §3.9）と 家の 中。
 * 入り江の 上に 高い 床の 家が ならぶ 村。島と 島を 板の 橋で つなぐ。北の 板の 道の 先が くすりの ぬまぞの（試練）。
 *  - 東から はじめて 入る: 村の 人が ヒシの くすりごやへ あんない
 *  - ヒシの くすりごや: 困りごと（mh_takayuka_asked・依頼 Q16 にがい くすり）。薬草が そろえば くすりを つくる
 *  - 北の さく: 試練の 前の しらべ（ヒシが もどった・あらまし図）と 試練の あとの 道具の 届け（delivery.ts）
 */
import { HEAL_ENTRY, healHouse, reliefScript, restScript, SHOP_ENTRY, shopHouse, smallHouse } from '../../maps/common';
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { toolDelivery } from '../delivery';
import { person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { AF, Q } from './flags';

const W = 40;
const H = 40;
export const TY_EAST = { x: 39, y: 20 };
export const TY_GATE = { x: 20, y: 2 };
const VILLAGER = 'むらびと';

/** 建物の 扉（BUILDINGS の door） */
const DOOR = {
  kusuri: { x: 7, y: 9 },
  heal: { x: 30, y: 9 },
  shop: { x: 35, y: 14 },
  house1: { x: 7, y: 31 },
  house2: { x: 30, y: 31 },
};

// ------------------------------------------------------------ 地形
function terrain(): string[] {
  const g = new Grid(W, H, '~');
  // まわりの 木と 岸
  g.paint('T', (x, y) => {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    return d < 1 || (d < 2 && smooth(x, y, 3, 91) > 0.45);
  });
  // 島（高い 床の 家の 足もと）
  const land = (x: number, y: number, w: number, h: number) => g.rect(x, y, w, h, '.');
  land(3, 4, 10, 9); // 北西: ヒシの くすりごや
  land(25, 3, 13, 14); // 北東: いこいのいえ・よろずや
  land(14, 16, 13, 10); // まんなかの ひろば
  land(32, 17, 8, 7); // 東の 入口
  land(3, 26, 10, 9); // 南西: いえ 1
  land(26, 26, 11, 9); // 南東: いえ 2・ふなだいく
  land(18, 0, 5, 6); // 北の 板の 道の ふもと（試練の 入口）
  g.paint(',', (x, y) => g.get(x, y) === '.' && noise(x, y, 92) > 0.62);
  // 板の 道（水の 上は 橋、陸の 上は 道）
  const walk = (pts: [number, number][]) => {
    const p = new Grid(W, H, ' ');
    p.path(pts, '=', 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (p.get(x, y) !== '=') continue;
      g.set(x, y, g.get(x, y) === '~' ? 'b' : '=');
    }
  };
  walk([[39, 20], [20, 20]]);
  walk([[20, 0], [20, 25]]);
  walk([[8, 11], [30, 11]]);
  walk([[20, 24], [20, 30], [8, 30]]);
  walk([[20, 30], [31, 30]]);
  walk([[35, 15], [35, 20]]);
  walk([[30, 10], [30, 11]]);
  walk([[7, 10], [7, 11]]);
  walk([[7, 30], [7, 32]]);
  walk([[30, 30], [30, 32]]);
  // 東の 入口の ふち
  g.rect(38, 19, 2, 3, '.').rect(38, 20, 2, 1, '=');
  return g.rows();
}

// ------------------------------------------------------------ 村の できごと
/** 東から はじめて 入った */
const arriveScript: Script = async (s) => {
  if (s.flag(AF.arrive)) return;
  s.set(AF.arrive);
  await s.say('いりえの うえに たかい ゆかの\nいえが ならんでいる……！');
  await s.say('おや、 そくずいんの わんしょう。\nようこそ タカユカへ。', VILLAGER);
  if (s.flag(AF.asked)) return;
  await s.say('いま むらは たいへん なんだ。\nねつを だす ひとが ふえてね。', VILLAGER);
  await s.say('くわしい ことは きたにしの\nヒシさんの くすりごやで きいとくれ。', VILLAGER);
};

/** 北の さく（試練の 入口）: 入る 前の しらべ と 試練の あとの 道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(AF.trialDone) && !s.flag(AF.delivered)) await deliver(s);
    return;
  }
  if (!s.flag(AF.hishiBack)) {
    s.faceToPlayer('gate_deshi');
    if (!s.flag(AF.asked)) await s.say('この さきは ヒシさまの\nくすりの ぬまぞの だよ。', 'くすりの でし');
    await s.say('ヒシさまは いま ねつの ひとの\nてあてで てが はなせないんだ。', 'くすりの でし');
    await s.move('player', 'd');
    return;
  }
  if (!s.flag(AF.survey)) {
    s.faceToPlayer('gate_deshi');
    await s.say('あらまし図が まだ みたいだね。\nしるべいしは 3つ だよ。', 'くすりの でし');
    await s.say('しおみばしら、 みおの わかれめ、\nあしの めいろ。', 'くすりの でし');
    await s.move('player', 'd');
  }
};

/** 試練の あとの 道具の 届け（証の 数で かわる。delivery.ts） */
async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, {
    flag: AF.delivered, hakobe: 'hakobe_ty', kei: 'kei_ty', from: ['down', 'left', 'right'],
    local: {
      1: async (c) => { await talk(c, 'hakobe', 'しんぱい', '…… ヒシさんの くすり、 わたしも\nのまされたの。 すっごく にがかった！'); },
      2: async (c) => { await talk(c, 'hakobe', 'にかっ', 'しつげんの みおすじも\nうきぐで わたれるね！'); },
      3: async (c) => { await talk(c, 'hakobe', 'ふつう', 'ヒシさんも「いって らっしゃい」\nって。 ねむそうな かおで。'); },
    },
  });
}

/** くすりぐさが そろって いれば くすりを つくる（ヒシ。くすりごやでも ぬまぞのでも） */
export async function medicineScript(s: ScriptCtx): Promise<boolean> {
  if (s.quest(Q.q16) !== 'active' || s.flag(AF.medicine) || s.has('fever_medicine')) return false;
  if (!(s.has('herb_mud') && s.has('reed_flower') && s.has('glow_moss'))) return false;
  await talk(s, 'hishi', null, '…… どろの くさ、 あしの はな、\nひかりごけ。 ぜんぶ そろってる。');
  s.take('herb_mud');
  s.take('reed_flower');
  s.take('glow_moss');
  await s.fadeOut(16);
  await s.wait(30);
  await s.fadeIn(16);
  await talk(s, 'hishi', null, 'できた。 ねつさましの くすり。\nみなみひがしの いえの ひとに おねがい。');
  await s.give('fever_medicine');
  await talk(s, 'hishi', null, '…… においは かがない ほうが いいわ。');
  return true;
}

/** ヒシ（くすりごや。もどる まで） */
const hishiHomeScript: Script = async (s) => {
  if (await medicineScript(s)) return;
  if (s.flag(AF.asked)) {
    if (s.quest(Q.q16) === 'active' && !s.flag(AF.medicine)) {
      await talk(s, 'hishi', null, 'ひきしおの どろの くさ、 みちしおの\nあしの はな、 よるの ひかりごけ。');
      await talk(s, 'hishi', null, 'しおと じかんを よめば\nかならず みつかるわ。');
    }
    if (!s.flag(AF.inc)) await talk(s, 'hishi', null, 'しおみばしらの しるべいし、\nおねがいね。 ひがしの つつみの むこう。');
    else await talk(s, 'hishi', null, '…… ねむい。\nてあてが おわったら ぬまぞのへ いくわ。');
    return;
  }
  await talk(s, 'hishi', null, '…… いらっしゃい。\nくすりごや へ ようこそ。');
  await talk(s, 'hishi', null, 'その わんしょう。\nそくずいんの みならいさん ね。');
  await talk(s, 'hishi', null, 'わたしは ヒシ。 タカユカの くすりしで、\nアシナミの しるべもり。');
  await talk(s, 'hishi', null, 'ごめんなさい、 いまは しれんどころ\nじゃ ないの。');
  await talk(s, 'hishi', null, 'ヨハクだん とかいう ひとたちが\nしおみばしらの しるべいしを ぬいた。');
  await talk(s, 'hishi', null, 'しおの めもりが くるって、\nりょうしが ひがたに とりのこされた。');
  await talk(s, 'hishi', null, 'よどんだ みずで どくの いきものが ふえて\nねつを だす ひとも でてる。');
  await talk(s, 'hishi', null, 'それに なかすの きりに\nりょうしの こが ひとり……。');
  await talk(s, 'hishi', null, '…… きりは こわいの。\nむかし あいぼうを みうしなった ことが ある。');
  await talk(s, 'hishi', null, 'はりの どうぐが あるなら\nあの こを たすけて あげて。');
  await talk(s, 'hishi', null, 'しおみばしらは しつげんの きたひがし。\nつつみの みちから いける。');
  await talk(s, 'hishi', null, 'それと…… ねつさましの くすりぐさを\n3つ あつめて くれると たすかる。');
  s.set(AF.asked);
  await s.questStart(Q.q16);
  await talk(s, 'hishi', null, 'ひきしおの どろの くさ、 みちしおの\nあしの はな、 よるの ひかりごけ。');
  await talk(s, 'hishi', null, '…… あら、 にがかった？\nよく きく しょうこ よ。');
};

/** ねつの ひと（いえ 2。依頼 Q16 の おわり） */
const patientScript: Script = async (s) => {
  const n = 'ねつの ひと';
  if (s.flag(AF.medicine)) { await s.say('くすりが きいたよ。\nにがかった けどね……。', n); return; }
  if (s.has('fever_medicine')) {
    await s.say('{player}は ねつさましの\nくすりを わたした。');
    s.take('fever_medicine');
    await s.say('…… うっ、 にがい！\nでも からだが かるく なって きた。', n);
    await s.say('ありがとう、 みならいさん。\nヒシさんにも よろしく。', n);
    s.set(AF.medicine);
    if (s.quest(Q.q16) === 'done') await s.questClaim(Q.q16);
    return;
  }
  await s.say('うう…… あたまが あつい……。\nヒシさんの くすりを まってるんだ。', n);
};

/** りょうしの おかみ（いえ 1。むすこの おれい・依頼 Q18） */
const okamiScript: Script = async (s) => {
  const n = 'りょうしの おかみ';
  if (s.flag(AF.child) && !s.flag(AF.childThanks)) {
    await s.say('あんたが むすこを つれて\nかえって くれた ひと だね！', n);
    await s.say('これは ほんの おれいさ。\nとっておきの カプセル だよ。', n);
    await s.give('good_capsule', 3);
    s.set(AF.childThanks);
    return;
  }
  await s.say('うちの ひとは しおみばしらで\nしおを よんで りょうに でるのさ。', n);
};

// ------------------------------------------------------------ 村の 人と もの
function objects(): MapObj[] {
  const b = (sprite: string, x: number, y: number, to: string, entry: { tx: number; ty: number }): MapObj =>
    ({ kind: 'building', x, y, sprite, to, ...entry });
  return [
    b('house_green', 5, 6, 'takayuka_kusuri', HOUSE_ENTRY_K),
    b('heal', 27, 5, 'takayuka_heal', HEAL_ENTRY),
    b('shop', 33, 11, 'takayuka_shop', SHOP_ENTRY),
    b('house_blue', 5, 28, 'takayuka_house1', HOUSE_ENTRY_K),
    b('house_yellow', 28, 28, 'takayuka_house2', HOUSE_ENTRY_K),
    sign(34, 18, 'タカユカむら\nたかい ゆかの くすりの むら'),
    sign(22, 4, 'きた くすりの ぬまぞの\nしるべもり ヒシ'),
    sign(10, 11, 'ヒシの くすりごや'),
    prop('shirube_stone', 20, 18, { text: 'むらの しるべいし。\nてっぺんに そくずいんの しるし。' }),
    prop('drying_rack', 10, 5, { w: 2, h: 1 }),
    prop('drying_rack', 3, 10, { w: 2, h: 1 }),
    prop('barrel', 12, 8), prop('crate', 26, 15), prop('boat', 33, 33), prop('boat', 13, 33),
    prop('reeds', 15, 24), prop('reeds2', 25, 24), prop('reeds', 14, 17),
    // 試練の 入口
    { kind: 'npc', id: 'gate_deshi', x: 21, y: 2, sprite: 'lass', facing: 'left', move: 'still', script: async (s) => {
      if (s.flag(AF.trialDone)) { await s.say('ヒシさまの しれん、\nおつかれさま でした！', 'くすりの でし'); return; }
      if (s.flag(AF.hishiBack) && s.flag(AF.survey)) { await s.say('ヒシさまが おんしつで\nまって いるよ。', 'くすりの でし'); return; }
      await s.say('この さきは くすりの ぬまぞの。\nヒシさまの しれんの ば だよ。', 'くすりの でし');
    } },
    { kind: 'trigger', x: TY_GATE.x, y: TY_GATE.y, w: 1, h: 1, script: gateScript },
    // 道具の 届けの 人（ふだんは かくれて いる）
    { kind: 'npc', id: 'hakobe_ty', x: 20, y: 8, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_ty_never' },
    { kind: 'npc', id: 'kei_ty', x: 20, y: 9, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_ty_never' },
    // 東の 入口
    { kind: 'trigger', x: 37, y: 19, w: 1, h: 3, hideIf: AF.arrive, script: arriveScript },
    // 村の 人
    person(17, 19, 'oldman', { id: 'ty_elder', script: async (s) => {
      await s.say('タカユカの いえは みんな\nたかい ゆかの うえ。', 'むらおさ');
      await s.say('しおが みちても あめが ふっても\nゆかの したを みずが とおるだけ じゃ。', 'むらおさ');
    } }),
    person(23, 22, 'woman', { script: async (s) => {
      if (s.flag(AF.medicine)) { await s.say('ねつの ひとが よく なったって！\nヒシさんの くすりは さすがね。', VILLAGER); return; }
      await s.say('ねつの ひとが ふえてるの。\nヒシさん、 ねる ひまも ないって。', VILLAGER);
    } }),
    person(33, 29, 'worker', { id: 'funedaiku', facing: 'left', script: async (s) => {
      await s.say('ふねを つくるにゃ いい あしが いる。\nあしかりの れんちゅうは うでが いい。', 'ふなだいく');
    } }),
    person(24, 17, 'fisher', { id: 'aobi_ban', when: { time: ['evening', 'night'] }, script: async (s) => {
      await s.say('よるの しつげんの あおびは\nどくの こたちの あつまりさ。', 'あおびの ばん');
    } }),
    person(10, 27, 'boy', { id: 'fog_child_home', showIf: AF.child, text: 'きりの なか、 こわかった……。\nはりばこ、 かっこいいね！' }),
    person(31, 18, 'girl', { text: 'しおが ひくと しつげんに\nすなの みちが でるの。 ふしぎでしょ。' }),
  ];
}

const HOUSE_ENTRY_K = { tx: 4, ty: 6 };

export const TAKAYUKA: MapDef = {
  id: 'takayuka', name: 'タカユカむら', theme: 'field', bgm: 'mh_wadachi', // TODO(bgm): mh_takayuka
  area: 'marsh', battleBg: 'field',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'night_insects', time: ['night', 'evening'] }, { id: 'waves_shore', volume: 0.4 }],
  rows: terrain(),
  objects: objects(),
  warps: [
    { x: TY_EAST.x, y: TY_EAST.y, to: 'ashinami', tx: 1, ty: 10, entry: 'from_takayuka' },
    { x: 20, y: 0, to: 'trial_takayuka', tx: 14, ty: 22, entry: 'from_takayuka' },
  ],
  entries: {
    from_ashinami: { x: 38, y: 20, facing: 'left' },
    from_trial: { x: 20, y: 1, facing: 'down' },
  },
  fly: { x: 20, y: 21 },
  townMap: { x: 0.08, y: 0.5 },
};

// ------------------------------------------------------------ 家の 中
function house(id: string, name: string, exit: { to: string; x: number; y: number }, people: MapObj[], style: 'a' | 'b' = 'a'): MapDef {
  return { ...smallHouse(id, name, exit, people, style), bgm: 'mh_home' };
}

const KUSURI = house('takayuka_kusuri', 'ヒシの くすりごや', { to: 'takayuka', x: DOOR.kusuri.x, y: DOOR.kusuri.y + 1 }, [
  { kind: 'npc', id: 'hishi', x: 4, y: 3, sprite: CAST.hishi.char, facing: 'down', move: 'still', hideIf: AF.hishiBack, script: hishiHomeScript },
  { kind: 'npc', id: 'yomogi', x: 6, y: 4, sprite: 'girl', facing: 'left', move: 'look', script: async (s) => {
    await s.say('わたし、 ヒシせんせいの\nでしの ヨモギ！', 'くすりやの こ');
    if (s.flag(AF.hishiBack)) await s.say('せんせいは ぬまぞのの\nおんしつに いるよ。', 'くすりやの こ');
  } },
  prop('drying_rack', 1, 4, { w: 2, h: 1, text: 'くすりぐさが さかさに\nつるして ほして ある。' }),
  prop('shelf_goods', 7, 2, { text: 'くすりびんが ぎっしり。\nにがそうな においが する……。' }),
  { kind: 'decor', x: 2, y: 2, sprite: 'desk', solid: true, script: async (s) => {
    await s.say('つくえの うえに ふるい ちずが\nひろげて ある。');
    await s.say('さんかくすの さきに\n「きりの もん」の しるし。');
    await s.say('…… いまの ちずには\nこんな ところ ない。');
  } },
], 'b');

const HOUSE1 = house('takayuka_house1', 'りょうしの いえ', { to: 'takayuka', x: DOOR.house1.x, y: DOOR.house1.y + 1 }, [
  { kind: 'npc', id: 'okami', x: 4, y: 3, sprite: 'woman', facing: 'down', move: 'still', script: okamiScript },
  { kind: 'npc', x: 7, y: 4, sprite: 'oldman', facing: 'left', move: 'look', script: async (s) => {
    await s.say('しずみ みはりとうは むかしの\nそくずたいの みはりば じゃ。', 'おじいさん');
    await s.say('2かいには つなが ないと\nのぼれん。 わしも いった きりじゃ。', 'おじいさん');
  } },
]);

const HOUSE2 = house('takayuka_house2', 'タカユカの いえ', { to: 'takayuka', x: DOOR.house2.x, y: DOOR.house2.y + 1 }, [
  { kind: 'npc', id: 'fever_patient', x: 2, y: 4, sprite: 'man', facing: 'right', move: 'still', script: patientScript },
  { kind: 'npc', x: 6, y: 3, sprite: 'oldwoman', facing: 'left', move: 'look', script: async (s) => {
    if (s.flag(AF.medicine)) { await s.say('おかげさまで ねつが\nさがったよ。 ありがとうね。', 'おばあさん'); return; }
    await s.say('どくの いきものに さされて\nねつが でちまってね……。', 'おばあさん');
  } },
], 'b');

const HEAL: MapDef = healHouse('takayuka_heal', 'タカユカの いこいのいえ', { to: 'takayuka', x: DOOR.heal.x, y: DOOR.heal.y + 1 }, [
  { kind: 'npc', x: 9, y: 6, sprite: 'fisher', facing: 'left', move: 'look', script: async (s) => {
    await s.say('みちしおの ときは うきあし、\nひきしおの ときは すなの みち。', 'りょうし');
    await s.say('どっちも つかえない ときは\nまてば いい。 しおは うそを つかない。', 'りょうし');
  } },
]);
HEAL.bgm = 'heal';

const SHOP: MapDef = shopHouse('takayuka_shop', 'タカユカの よろずや', { to: 'takayuka', x: DOOR.shop.x, y: DOOR.shop.y + 1 },
  ['capsule', 'drop_s', 'cure_psn', 'cure_par', 'repel_s'],
  [{ badges: 1, items: ['good_capsule', 'drop_m', 'cure_all'] }, { badges: 3, items: ['high_capsule', 'drop_l', 'revive'] }],
  [{ kind: 'npc', x: 2, y: 5, sprite: 'woman', facing: 'right', move: 'look', script: async (s) => {
    await s.say('どくけしそうは たくさん\nもって いきなさい。 しつげんは どくの くに。', 'きゃく');
  } }],
);

/** ひな形の 人の ことばを ミハテの ことばに かえる */
function reword(def: MapDef, id: string, script: Script): void {
  for (const o of def.objects ?? []) if (o.kind === 'npc' && o.id === id) o.script = script;
}
reword(HEAL, 'nurse', async (s) => {
  const n = 'うけつけ';
  await s.say('いこいのいえへ ようこそ。\nモンスターを やすませますか？', n);
  if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', n); return; }
  await s.heal();
  await s.say('はい、 げんきに なりましたよ。\nどくには きを つけてね。', n);
  await reliefScript(s);
  await restScript(s);
});

export const TAKAYUKA_ROOMS: MapDef[] = [KUSURI, HOUSE1, HOUSE2, HEAL, SHOP];

/**
 * ソコゾラ（`sokozora`。60×56。docs/v2/WORLD.md §4.11・STORY.md §3.9 ユメジ）と 家の 中。
 * 大きな 地底の ほらの 町。てんじょうの 結晶（「そこの そら」）は うえの 空の 時間を うつす（ひるは うすく、よるは こく。
 * MapDef.darkness の depth）。いまは くもって いて（霧晶が ほられた）いつも より くらい（dim。大結晶が よみがえると もどる）。
 *  - みなみ: いりぐちどうからの 入口・いこいの いえ・みせ
 *  - まんなか: ひろばの 大結晶・ユメジ（依頼 Q47 ほしの きえた まち）
 *  - きた: ほしよみの まど（試練）。きたにし: ほしぞこの ほらへの とおりみち（ユメジが ゆるすまで でしが まもる）
 *  - ひがし: ちていこへの とおりみち。みなみひがし: ほりば（依頼 Q48）
 *  - 家 4: ねむれない 人の 夢の はなし 3 つ（いえ 1〜3）・ユメジの いえ
 *  - 試練の あと 試練の 前の みちを 下へ 歩くと 道具の 届け（../toolDelivery.ts）
 */
import { pcScript, reliefScript, restScript } from '../../maps/common';
import type { MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach, lines, person, prop, sign } from '../hatenashi/common';
import { Grid, smooth } from '../hatenashi/grid';
import { toolDelivery } from '../toolDelivery';
import { CRYSTAL_GROUND, lampSet } from './common';
import { DREAM, LAMP, LM, Q, SO } from './flags';

const W = 60;
const H = 56;
const M = 'sokozora';

/** 入口・出口・試練の 前 */
export const TOWN_SOUTH = { x: 29, y: 55 };
export const TOWN_TRIAL_DOOR = { x: 30, y: 10 };
/** 試練の 前の みち（上へ 歩くと しらべ、下へ（試練の あと）道具の 届け） */
export const TOWN_TRIAL_GATE = { x: 30, y: 12 };
export const TOWN_DEEP = { x: 8, y: 0 };
export const TOWN_LAKE = { x: 59, y: 29 };
export const TOWN_CRYSTAL = { x: 29, y: 26 };

// ------------------------------------------------------------ 地形
export function townRows(): string[] {
  const g = new Grid(W, H, 'X');
  g.ellipse(30, 28, 27, 24, 'c');
  // ほらの ふちの でこぼこ
  g.paint('X', (x, y) => {
    const dx = (x - 30) / 27;
    const dy = (y - 28) / 24;
    return dx * dx + dy * dy > 0.8 && smooth(x, y, 3, 1101) > 0.6;
  }, 'c');
  // てんじょうまで のびる いわの はしら（てんじょうの ほしが みえる）
  for (const [x, y] of [[13, 18], [47, 15], [20, 47], [34, 49], [52, 38]]) g.ellipse(x, y, 1.2, 1.2, 'X');
  // ひろば（大結晶）と みち
  g.ellipse(30, 28, 7, 4, 'g');
  g.path([[29, 55], [29, 33]], 'g', 2);
  g.path([[29, 25], [29, 13]], 'g', 2);
  g.path([[23, 28], [9, 28]], 'g', 2);
  g.path([[37, 28], [56, 28]], 'g', 2);
  g.path([[29, 40], [12, 40]], 'g', 2);
  g.path([[30, 40], [47, 40]], 'g', 2);
  // みなみの 入口
  g.rect(29, 50, 2, 6, 'g');
  // きたにしの とおりみち（ほしぞこの ほら）
  g.path([[14, 9], [8, 9], [8, 0]], 'c', 2);
  // ひがしの とおりみち（ちていこ）
  g.rect(55, 28, 5, 3, 'g');
  // 試練の 前の みち
  g.rect(30, 11, 1, 2, 'g');
  return g.rows();
}

/** ひろばの ランタン（暗さの 小さな 灯りも ここ） */
const TOWN_LANTERNS: [number, number][] = [[27, 24], [32, 24], [27, 33], [32, 33], [26, 44], [33, 44]];

// ------------------------------------------------------------ できごと
const LAMPS = lampSet([
  { flag: LAMP.town[0], x: 22, y: 21 },
  { flag: LAMP.town[1], x: 38, y: 21 },
  { flag: LAMP.town[2], x: 15, y: 33 },
  { flag: LAMP.town[3], x: 45, y: 33 },
  { flag: LAMP.town[4], x: 24, y: 46 },
], LAMP.town, async (s) => {
  if (s.flag(SO.lampsDone)) return;
  s.set(SO.lampsDone);
  await s.say('まちの 結晶の 灯が 5つ そろった！\nほらの なかが ぼんやり あかるく なった。');
  await s.say('ユメジに しらせよう。');
});

/** はじめて 町に 入った とき（「そこの そら」が くもる・ユメジ） */
const arriveScript: Script = async (s) => {
  if (s.flag(SO.townArrive)) return;
  s.set(SO.townArrive);
  await s.say('ひろい……！\nほらあなの なかに まちが ある！');
  await s.say('てんじょうの 結晶が ほしの ように\nまたたいて いる……。');
  s.sfx('thud');
  await s.shake(30);
  await s.say('ゴゴゴ…… と ふかい ところで\nなにかが ひびいた。');
  await s.say('てんじょうの ひかりが すうっと\nくらく なった……！');
  await s.landmark(LM.sokonosora);
  await s.wait(20);
  await talk(s, 'yumeji', 'ねむそう', 'ふあ……。\nまた そらが くもった。');
  await approach(s, 'yumeji_greet', 4, ['up', 'right', 'left']);
  await talk(s, 'yumeji', 'にやり', 'やあ、 うえからの おきゃくさん。\nようこそ、 そこの そらの まちへ。');
  await talk(s, 'yumeji', 'ねむそう', 'ぼくは ユメジ。 ソコゾラの\nほしよみ で、 しるべもり。');
  await talk(s, 'yumeji', 'まじめ', 'あの てんじょうの 結晶が「そこの そら」。\nうえの そらと おなじ じかんを うつす。');
  await talk(s, 'yumeji', 'かんがえる', '…… はず なんだ けど、 このごろ\nくもって ばかり。');
  await talk(s, 'yumeji', 'まじめ', 'まちの ひとは ひるか よるか\nわからなく なって、 ねむれない。');
  await talk(s, 'yumeji', 'かんがえる', 'ふかい ところで だれかが\nいわを ほる おとも する。');
  await talk(s, 'yumeji', 'にやり', 'ほしは した にも ある。\nみあげ かた しだい さ。');
  await talk(s, 'yumeji', 'ねむそう', 'まずは まちの 結晶の 灯を\nともして まわって くれる？ 5つ ある。');
  await talk(s, 'yumeji', 'ねむそう', 'ぼくは ひろばの 大結晶の まえに\nいる から。 ふあ……。');
  s.set(SO.asked);
  await s.questStart(Q.q47);
  await s.fadeOut(12);
  s.hide('yumeji_greet');
  await s.fadeIn(12);
};

/** 大結晶を よみがえらせる（ほしの たね） */
async function revive(s: ScriptCtx): Promise<void> {
  await talk(s, 'yumeji', 'おどろく', '…… それ、 ほしの たね！？\nどこで みつけたの。');
  await s.say('{player}は ほしぞこの ほらの\nできごとを はなした。');
  await talk(s, 'yumeji', 'まじめ', 'めんの ひとが…… そう。\nルリを たすけて くれたんだね。');
  await talk(s, 'yumeji', 'まじめ', 'よし。 たねを 大結晶の\nねもとに うめよう。');
  s.take('hoshidane');
  s.sfx('confirm');
  await s.say('{player}は ほしの たねを\n大結晶の ねもとに そっと うめた。');
  await s.shake(20);
  s.set(SO.crystalRevived);
  s.sfx('door');
  await s.say('大結晶が あおく ひかりだした！\nひかりが てんじょうへ のぼって いく……！');
  await s.say('てんじょうの 結晶が いっせいに\nまたたいた。 そこの そらが もどった！');
  await s.landmark(LM.daikessho);
  await talk(s, 'yumeji', 'わらう', 'あは、 みえる みえる。\nいまの うえの じかんが よく わかる。');
  await talk(s, 'yumeji', 'にやり', 'これで みんな ねむれる。\n…… ぼくも ね。 ふあ……。');
  await talk(s, 'yumeji', 'まじめ', 'さて。 ほしよみの まど、\nひらいて おく。 しれんだ。');
  if (!s.flag(SO.survey)) await talk(s, 'yumeji', 'ねむそう', 'その まえに ソコゾラの しるべいしを\n3つ さわって おいで。');
  s.set(SO.trialOpen);
  if (s.quest(Q.q47) === 'done') await s.questClaim(Q.q47);
  await talk(s, 'yumeji', 'ねむそう', 'ぼくは まどの いちばん おくで\nまってる よ。 ふあ……。');
  await s.fadeOut(12);
  s.hide('yumeji_town');
  await s.fadeIn(12);
}

const yumejiTownScript: Script = async (s) => {
  if (!s.flag(SO.lampsDone)) {
    const lit = LAMP.town.filter((f) => s.flag(f)).length;
    await talk(s, 'yumeji', 'ねむそう', `まちの 結晶の 灯、\nいま ${lit} つ。 あと ${5 - lit} つ だね。`);
    await talk(s, 'yumeji', 'にやり', 'くらい ところでは、 灯の まわりが\nいちばん よく みえる。');
    return;
  }
  if (!s.flag(SO.dreamsDone)) {
    await talk(s, 'yumeji', 'まじめ', 'ありがとう。 まちが すこし\nあかるく なった。');
    await talk(s, 'yumeji', 'かんがえる', 'つぎは ゆめの はなし。 いえで\nねむれない ひとが 3にん いる。');
    await talk(s, 'yumeji', 'にやり', 'ゆめは ときどき、 ほんとうの\nことを いう ものさ。');
    return;
  }
  if (!s.flag(SO.deepOpen)) {
    await talk(s, 'yumeji', 'かんがえる', 'ひかりが まがる ゆめ。 あおい いずみの\nゆめ。 くるっと まわる かがみの ゆめ……。');
    await talk(s, 'yumeji', 'まじめ', '…… ほしぞこの ほら だ。\nむかしの ほしよみが つくった しかけ。');
    await talk(s, 'yumeji', 'まじめ', 'きたにしの とおりみちを あけて おく。\nおくで ほっている だれかを みて きて。');
    s.set(SO.deepOpen);
    // でしが とおりみちを あける（人の 出し入れは その場で）
    s.hide('so_deep_guard');
    s.show('so_deep_helper', 10, 10);
    return;
  }
  if (!s.flag(SO.childSaved)) {
    await talk(s, 'yumeji', 'ねむそう', 'ほしぞこの ほらは きたにし。\nいずみの ひかりを かがみで みちびくんだ。');
    return;
  }
  if (!s.flag(SO.crystalRevived)) {
    if (s.has('hoshidane')) { await revive(s); return; }
    await talk(s, 'yumeji', 'かんがえる', 'くもった そらを もどす もの……\nなにか ない かなあ。');
  }
};

const yumejiAfterScript: Script = async (s) => {
  await talk(s, 'yumeji', 'ねむそう', 'そこの そら、 きょうも よく みえる。\nゆうべは ひさしぶりに よく ねたよ。');
  await talk(s, 'yumeji', 'にやり', 'うえの そらを みたら、\nどんな だったか おしえてね。');
};

/** 大結晶 */
const crystalScript: Script = async (s) => {
  if (s.flag(SO.crystalRevived)) {
    await s.say('大結晶が あおく ひかっている。\nてんじょうの ほしと つながって いる ようだ。');
    await s.landmark(LM.daikessho);
    return;
  }
  await s.say('おおきな 結晶。 くすんで いて\nひかりが よわい……。');
  if (s.has('hoshidane')) await s.say('ほしの たねが かすかに ふるえた。\nユメジに はなそう。');
};

/** ほしぞこの ほらへの とおりみちの でし */
const deepGuardScript: Script = async (s) => {
  await s.say('この さきは ほしぞこの ほら。\nまっくらで あぶないの。', 'ほしよみの でし');
  await s.say('ユメジさまの ゆるしが ないと\nとおせないよ。', 'ほしよみの でし');
};

/** 試練の 前の みち: 上へ 歩くと しらべ、下へ（試練の あと）道具の 届け */
const gateScript: Script = async (s) => {
  const p = s.pos();
  if (p.facing === 'down') {
    if (s.flag(SO.trialDone) && !s.flag(SO.delivered)) await deliver(s);
    return;
  }
  const n = 'ほしよみの でし';
  if (!s.flag(SO.trialOpen)) {
    s.faceToPlayer('so_trial_deshi');
    await s.say('ほしよみの まどは いま おやすみ。\nそらが くもって いて ほしが よめないの。', n);
    await s.move('player', 'd');
    return;
  }
  if (!s.flag(SO.survey)) {
    s.faceToPlayer('so_trial_deshi');
    await s.say('あらまし図が まだ みたいだね。\nソコゾラの しるべいしは 3つ だよ。', n);
    await s.say('いりぐちどう、 ほしぞこの ほら、\nちていこ に ひとつ ずつ。', n);
    await s.move('player', 'd');
  }
};

async function deliver(s: ScriptCtx): Promise<void> {
  await toolDelivery(s, {
    doneFlag: SO.delivered,
    hakobe: 'hakobe_so',
    kei: 'kei_so',
    from: ['down', 'left', 'right'],
  });
  await talk(s, 'yumeji', 'ねむそう', '…… にぎやか だね。\nうえの ひとは みんな げんき だ。');
}

// ------------------------------------------------------------ ねむれない 人の 夢（いえ 1〜3）
function dreamScript(i: 0 | 1 | 2, who: string, list: string[], after: string): Script {
  return async (s) => {
    if (s.flag(DREAM[i])) {
      await s.say(after, who);
      return;
    }
    await lines(s, who, list);
    s.set(DREAM[i]);
    const k = DREAM.filter((f) => s.flag(f)).length;
    if (k < DREAM.length) {
      await s.say(`ゆめの はなしを きいた。\n（${k} / ${DREAM.length}）`);
      return;
    }
    s.set(SO.dreamsDone);
    await s.say('ねむれない ひとの ゆめを\n3つ ぜんぶ きいた。 ユメジに はなそう。');
  };
}

const kidScript: Script = async (s) => {
  const q = s.quest(Q.q46);
  if (q === 'claimed') {
    await s.say('ゆうべは ゆめで イトボシと\nいっしょに とんだの！', 'ねむれない こ');
    return;
  }
  await s.say('…… ねむれないの。\nゆめの ともだちが こなくて。', 'ねむれない こ');
};

// ------------------------------------------------------------ 物
function objects(): MapObj[] {
  return [
    sign(31, 51, 'ソコゾラ\nそこの そらの まち'),
    { kind: 'trigger', x: 29, y: 52, w: 2, h: 1, hideIf: SO.townArrive, script: arriveScript },
    { kind: 'npc', id: 'yumeji_greet', x: 32, y: 47, sprite: CAST.yumeji.char, facing: 'down', move: 'still', showIf: 'mh_so_never' },
    ...LAMPS.objs,
    // ---- ひろば
    prop('big_crystal_dim', TOWN_CRYSTAL.x, TOWN_CRYSTAL.y, { w: 2, h: 2, hideIf: SO.crystalRevived, script: crystalScript }),
    prop('big_crystal', TOWN_CRYSTAL.x, TOWN_CRYSTAL.y, { w: 2, h: 2, showIf: SO.crystalRevived, script: crystalScript }),
    { kind: 'npc', id: 'yumeji_town', x: 32, y: 28, sprite: CAST.yumeji.char, facing: 'left', move: 'still', hideIf: SO.trialOpen, script: yumejiTownScript },
    { kind: 'npc', id: 'yumeji_after', x: 32, y: 28, sprite: CAST.yumeji.char, facing: 'left', move: 'look', showIf: SO.trialDone, script: yumejiAfterScript },
    prop('bench', 26, 31, { solid: false }), prop('bench', 33, 31, { solid: false }),
    person(25, 25, 'oldwoman', { move: 'look', script: async (s) => {
      if (s.flag(SO.crystalRevived)) {
        await s.say('そこの そらが もどって、\nひさしぶりに ゆうやけを みたよ。', 'おばあさん');
        return;
      }
      await s.say('この ごろ、 しろい めんの むすめさんが\nまちに きてね。', 'おばあさん');
      await s.say('こどもに あめだまを わけて いたよ。\nわるい こ には みえなかった ねえ。', 'おばあさん');
      s.set(SO.rumor);
    } }),
    person(35, 31, 'boy', { move: 'wander', roam: 2, text: 'てんじょうの ほしは ひるは きいろ、\nよるは あおく ひかるんだよ！' }),
    // ルリ（できごとの あと）と おかあさん
    person(36, 35, 'woman', { script: async (s) => {
      if (s.flag(SO.childSaved)) {
        await s.say('ルリを たすけて くれて\nほんとうに ありがとう！', 'ルリの おかあさん');
        await s.say('…… めんの ひとも いっしょ だった って。\nこい あおい かみが ちらっと みえたって。', 'ルリの おかあさん');
        return;
      }
      await s.say('むすめの ルリが みあたらないの。\nほしの いしを みに いく って……。', 'ルリの おかあさん');
    } }),
    person(37, 36, 'girl', { showIf: SO.childSaved, script: async (s) => {
      await s.say('めんの おねえちゃん、 わらうと\nだれかに にてた。 だれだっけ……。', 'ルリ');
    } }),
    // ---- よるだけ: ねむれない こ（依頼 Q46）
    person(22, 30, 'boy', { id: 'so_yume_kid', move: 'still', when: { time: ['night'] }, script: kidScript }),
    // ---- きた: ほしよみの まど（試練）
    { kind: 'building', x: 27, y: 5, sprite: 'star_hall', to: 'trial_sokozora', tx: 14, ty: 26 },
    prop('crystal_cluster', 29, 11), prop('crystal_cluster', 31, 11),
    { kind: 'npc', id: 'so_trial_deshi', x: 29, y: 12, sprite: 'mystic', facing: 'right', move: 'still', script: async (s) => {
      if (!s.flag(SO.trialOpen)) await s.say('ほしよみの まどは いま おやすみ。\nそらが くもって いて ほしが よめないの。', 'ほしよみの でし');
      else if (!s.flag(SO.survey)) await s.say('あらまし図が まだ みたいだね。\nソコゾラの しるべいしは 3つ だよ。', 'ほしよみの でし');
      else await s.say('どうぞ。 ユメジさまが\nいちばん おくで まってるよ。', 'ほしよみの でし');
    } },
    sign(31, 12, 'ほしよみの まど\nしるべもり ユメジ', { style: 'post' }),
    { kind: 'trigger', x: TOWN_TRIAL_GATE.x, y: TOWN_TRIAL_GATE.y, w: 1, h: 1, script: gateScript },
    // 道具の 届けの 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_so', x: 30, y: 14, sprite: CAST.hakobe.char, facing: 'up', move: 'still', showIf: 'mh_so_never' },
    { kind: 'npc', id: 'kei_so', x: 31, y: 14, sprite: CAST.kei.char, facing: 'up', move: 'still', showIf: 'mh_so_never' },
    // ---- いえ
    { kind: 'building', x: 6, y: 23, sprite: 'cave_house_a', to: 'sokozora_house1', tx: 4, ty: 6 },
    { kind: 'building', x: 47, y: 22, sprite: 'cave_house_b', to: 'sokozora_house2', tx: 4, ty: 6 },
    { kind: 'building', x: 16, y: 9, sprite: 'cave_house_a', to: 'sokozora_house3', tx: 4, ty: 6 },
    { kind: 'building', x: 40, y: 8, sprite: 'cave_house_b', to: 'sokozora_yumeji', tx: 4, ty: 6 },
    // ---- みなみ: いこいの いえ・みせ
    { kind: 'building', x: 9, y: 35, sprite: 'heal', to: 'sokozora_heal', tx: 4, ty: 6 },
    { kind: 'building', x: 45, y: 36, sprite: 'shop', to: 'sokozora_shop', tx: 4, ty: 6 },
    person(18, 42, 'worker', { move: 'wander', roam: 2, text: 'うえから きたのかい？\nめが なれるまで ゆっくり あるきな。' }),
    person(27, 37, 'man', { script: async (s) => {
      if (s.flag(SO.crystalRevived)) await s.say('ゆうべは ちゃんと ねむれた！\nあさが あさらしく みえる！', 'まちの ひと');
      else await s.say('いまは ひる？ よる？\nもう なんにちも ねて いない きが する……。', 'まちの ひと');
    } }),
    // ---- きたにし: ほしぞこの ほらへ
    sign(12, 10, 'きたにし ほしぞこの ほら\nまっくら。 ゆるしの ない ものは はいらぬ こと', { style: 'post' }),
    prop('crystal_cluster', 9, 4),
    { kind: 'npc', id: 'so_deep_guard', x: 8, y: 4, sprite: 'mystic', facing: 'down', move: 'still', hideIf: SO.deepOpen, script: deepGuardScript },
    person(10, 10, 'mystic', { id: 'so_deep_helper', showIf: SO.deepOpen, text: 'ユメジさまから きいてる。\nほしぞこの ほらは この おく だよ。' }),
    // ---- ひがし: ちていこへ
    sign(54, 27, 'ひがし ソコゾラ ちていこ', { style: 'post' }),
    // ---- みなみひがし: ほりば（依頼 Q48）
    person(42, 44, 'hiker', { id: 'horibito_kashira', facing: 'down', move: 'still', script: async (s) => {
      if (s.quest(Q.q48) === 'claimed') { await s.say('うでの いい しらべやだ。\nいつでも ほりに こい！', 'ほりびとの かしら'); return; }
      await s.say('ここは ソコゾラの ほりば。\nきりしょうは ほっちゃ いけねえ きまり だ。', 'ほりびとの かしら');
    } }),
    prop('pickaxe_rack', 39, 43), prop('cart', 44, 43), prop('crystal_cluster', 46, 45), prop('crystal_cluster', 36, 47),
    { kind: 'trainer', x: 37, y: 44, trainer: 'mh_so_h_ichi', sprite: 'mh_miner', facing: 'right', sight: 1 },
    { kind: 'trainer', x: 40, y: 46, trainer: 'mh_so_h_ni', sprite: 'mh_miner', facing: 'up', sight: 1 },
    { kind: 'trainer', x: 44, y: 46, trainer: 'mh_so_h_mitsu', sprite: 'mh_miner', facing: 'left', sight: 1 },
    prop('crystal_cluster', 12, 22), prop('crystal_cluster', 50, 31), prop('crystal_cluster', 20, 14), prop('crystal_cluster', 38, 14),
    // ---- まちの かざり: ひろばの ランタン・ひかりごけ・ひかる いし・つみいし
    ...TOWN_LANTERNS.map(([x, y]) => prop('lantern', x, y)),
    ...[[11, 26], [14, 44], [44, 26], [50, 35], [24, 36], [36, 24], [19, 19], [41, 17], [8, 31], [52, 24], [34, 45], [22, 50]]
      .map(([x, y]) => prop('glow_moss', x, y, { solid: false })),
    prop('glow_ore', 25, 13), prop('glow_ore', 51, 37), prop('glow_ore', 7, 27), prop('glow_ore', 18, 46),
    prop('barrel', 43, 39), prop('crate', 44, 39), prop('barrel', 13, 38), prop('firewood', 21, 37),
    prop('big_rock', 49, 20), prop('big_rock', 10, 41),
  ];
}

export const SOKOZORA: MapDef = {
  id: M, name: 'ソコゾラ', theme: 'cave', area: 'undercity', battleBg: 'cave',
  bgm: 'mh_sokozora',
  ambience: [{ id: 'cave_drips', volume: 0.6 }],
  groundTex: CRYSTAL_GROUND,
  rows: townRows(),
  darkness: {
    // てんじょうの 結晶が うえの 空の 時間を うつす（ひるは うすく、よるは こく）。くもって いる あいだは もっと くらい
    radius: 120, grow: 14, max: 200, stars: true,
    depth: { morning: 0.42, day: 0.22, evening: 0.55, night: 0.78 },
    dim: [{ add: 0.16, hideIf: SO.crystalRevived }],
    lamps: [
      ...LAMPS.lamps,
      { x: TOWN_CRYSTAL.x, y: TOWN_CRYSTAL.y, r: 70, color: '#8fa8d8', small: true },
      { x: 12, y: 40, r: 56, color: '#ffd8a0', small: true },
      { x: 47, y: 40, r: 56, color: '#ffd8a0', small: true },
      { x: 30, y: 11, r: 60, color: '#c8d8ff', small: true },
      { x: 30, y: 54, r: 70, color: '#c8d8ff', small: true },
      ...TOWN_LANTERNS.map(([x, y]) => ({ x, y, r: 44, color: '#ffd8a0', small: true })),
    ],
  },
  objects: objects(),
  warps: [
    { x: TOWN_SOUTH.x, y: TOWN_SOUTH.y, to: 'sokozora_gate', tx: 20, ty: 1, entry: 'from_sokozora' },
    { x: TOWN_SOUTH.x + 1, y: TOWN_SOUTH.y, to: 'sokozora_gate', tx: 21, ty: 1, entry: 'from_sokozora' },
    { x: TOWN_DEEP.x, y: 0, to: 'sokozora_deep', tx: 23, ty: 46, entry: 'from_town' },
    { x: TOWN_DEEP.x + 1, y: 0, to: 'sokozora_deep', tx: 24, ty: 46, entry: 'from_town' },
    { x: TOWN_LAKE.x, y: 28, to: 'sokozora_lake', tx: 1, ty: 15, entry: 'from_town' },
    { x: TOWN_LAKE.x, y: 29, to: 'sokozora_lake', tx: 1, ty: 15, entry: 'from_town' },
    { x: TOWN_LAKE.x, y: 30, to: 'sokozora_lake', tx: 1, ty: 16, entry: 'from_town' },
  ],
  entries: {
    from_gate: { x: 29, y: 53, facing: 'up' },
    from_deep: { x: 8, y: 2, facing: 'down' },
    from_lake: { x: 57, y: 29, facing: 'left' },
    from_trial: { x: TOWN_TRIAL_DOOR.x, y: TOWN_TRIAL_DOOR.y + 1, facing: 'down' },
  },
  fly: { x: 30, y: 34 },
  townMap: { x: 0.52, y: 0.61 },
};

// ------------------------------------------------------------ 家の 中
/** 家の 中（10×8。出口の マットは (4, 6)。外は 扉の 1 つ 下） */
function room(id: string, name: string, door: { x: number; y: number }, objs: MapObj[], bgm = 'mh_home'): MapDef {
  return {
    id, name, theme: 'indoor', bgm, indoor: true,
    rows: [
      '||||||||||',
      '||||||||||',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|ffffffff|',
      '|fffmffff|',
      '||||||||||',
    ],
    objects: [prop('rug', 3, 3, { solid: false }), ...objs],
    warps: [{ x: 4, y: 6, to: M, tx: door.x, ty: door.y + 1, facing: 'down' }],
  };
}

/** 建物の 扉（BUILDINGS の door）の マス */
const DOOR = {
  heal: { x: 12, y: 39 },
  shop: { x: 47, y: 39 },
  house1: { x: 8, y: 27 },
  house2: { x: 49, y: 26 },
  house3: { x: 18, y: 13 },
  yumeji: { x: 42, y: 12 },
};

const healScript: Script = async (s) => {
  await s.say('いこいの いえへ ようこそ。\nモンスターを やすませますか？', 'うけつけ');
  if (!(await s.yesno('モンスターを やすませますか？'))) { await s.say('また いつでも どうぞ。', 'うけつけ'); return; }
  await s.heal();
  await s.say('はい、 げんきいっぱい！\nくらい みちに きを つけてね。', 'うけつけ');
  await reliefScript(s);
};

const shopScript: Script = async (s) => {
  await s.say('いらっしゃい！\nちかの みせ だよ！', 'てんいん');
  await s.shop(['good_capsule', 'high_capsule', 'dusk_capsule', 'drop_m', 'drop_l', 'cure_all', 'revive', 'repel_m', 'repel_l', 'return_thread']);
};

export const SOKOZORA_ROOMS: MapDef[] = [
  room('sokozora_heal', 'ソコゾラの いこいの いえ', DOOR.heal, [
    { kind: 'npc', id: 'so_nurse', x: 4, y: 2, sprite: 'nurse', facing: 'down', move: 'still', script: healScript },
    prop('bed', 7, 2, { script: async (s) => {
      await s.say('ひんやり した いしの ベッド。');
      if (await s.yesno('やすみますか？')) await restScript(s);
    } }),
    prop('pc_terminal', 1, 2, { script: pcScript }),
    prop('crystal_cluster', 8, 5),
  ], 'heal'),
  room('sokozora_shop', 'ちかの みせ', DOOR.shop, [
    { kind: 'npc', id: 'so_clerk', x: 2, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: shopScript },
    prop('shelf_goods', 5, 2), prop('shelf_goods', 6, 2), prop('crate', 8, 2), prop('barrel', 8, 4),
  ], 'shop'),
  room('sokozora_house1', 'ソコゾラの いえ', DOOR.house1, [
    prop('bed', 1, 2),
    person(3, 3, 'man', { id: 'so_dreamer1', facing: 'left', script: dreamScript(0, 'ねむれない わかもの', [
      'ねむれない…… けど、 うとうと すると\nいつも おなじ ゆめを みるんだ。',
      'ひかりの いとが ぴんと のびて、\nかがみに あたって まがるの。',
      'まがって まがって…… さいごは\nとびらに すいこまれる。 へんな ゆめ さ。',
    ], 'ひかりの いとの ゆめ、\nまた みられる かな。') }),
    prop('table', 6, 3), prop('crystal_cluster', 8, 2),
  ]),
  room('sokozora_house2', 'ソコゾラの いえ', DOOR.house2, [
    prop('bed', 8, 2),
    person(6, 4, 'oldman', { id: 'so_dreamer2', facing: 'left', script: dreamScript(1, 'ねむれない ほりびと', [
      'ひるも よるも わからん。\nからだが ねむりかたを わすれた。',
      'ゆめの なかで わしは ほしぞこの ほらに\nおった。 あおい いずみが わいて おった。',
      'いずみから ひかりが まっすぐ\nのびて いく。 きれい じゃった……。',
    ], 'あおい いずみの ゆめ……\nむかし ほんとうに みた きも する。') }),
    prop('pickaxe_rack', 1, 2), prop('table', 3, 4),
  ]),
  room('sokozora_house3', 'ソコゾラの いえ', DOOR.house3, [
    prop('bed', 1, 2), prop('bed', 2, 2),
    person(5, 3, 'girl', { id: 'so_dreamer3', facing: 'down', script: dreamScript(2, 'ねむれない こ', [
      'ルリの あね の ミナ です。\n…… ねむれない の。',
      'ゆめで ね、 かがみの いしに さわると\nくるっと まわるの。',
      'まわすと ひかりの みちが かわるの。\n…… ゆめの はなし だよ？',
    ], 'ルリ、 ほしの いしが すき なの。\nひとりで どこか いかないと いいけど。') }),
    prop('plant', 8, 5),
  ]),
  room('sokozora_yumeji', 'ユメジの いえ', DOOR.yumeji, [
    prop('bookshelf', 1, 2), prop('bookshelf', 2, 2), prop('desk', 6, 2, { script: async (s) => {
      await s.say('ほしの ちずが ひろげて ある。\nてんじょうの 結晶の ならびを うつした もの らしい。');
      await s.say('すみに ちいさく「いつか うえの そらも」\nと かいて ある。');
    } }),
    prop('bed', 8, 4, { text: 'ふとんが しきっぱなし。\nねむそうな ひとの ベッドだ。' }),
    person(4, 4, 'mystic', { facing: 'down', text: 'ユメジさまは ほしを みると\nねるのを わすれて しまうの。' }),
  ]),
];

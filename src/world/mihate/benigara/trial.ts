/**
 * がけのぼりの しれん（`trial_benigara`。24×40 の 縦長の がけの 広間。docs/v2/WORLD.md §4.6・STORY.md §3.9）。
 * 謎は「がけのぼり」: のぼり場（V）で 1 段 ずつ 上がり、段差（v）で 下り、内側の 門（M）を 上から ひらいて 近道に する。
 *  T0（入口）→ 西の のぼり場 → T1 西（弟子 1）→ のぼり場 → T2（弟子 2）→ 西の のぼり場 → T3（弟子 3）→ のぼり場 → てっぺん（ハニ）
 *  近道: T2 の 東の 段差で T1 東へ 下りて 門を ひらくと、入口から T1 東 → T2 へ じかに 行ける。
 *        T3 の 東の 門を ひらくと T2 東 ↔ T3。
 *  かえりは てっぺん → T3 → T2 → T1 東（または 西）→ 入口 を 段差で 下りる（どの 段からも 入口へ もどれる）。
 */
import type { MapDef, Script, ScriptCtx } from '../../types';
import { prop, sign } from '../hatenashi/common';
import { CAST } from '../cast';
import { Grid, smooth } from '../hatenashi/grid';
import { BADGE_BENI, BF } from './flags';
import { HANI } from './events';

const TW = 24;
const TH = 40;
export const TRIAL_ENTRY = { x: 11, y: 38 };
export const TRIAL_HANI = { x: 11, y: 2 };
export const TRIAL_GATES = [
  { x: 17, y: 31, inside: 'up' as const },
  { x: 19, y: 13, inside: 'up' as const },
];

function terrain(): string[] {
  const g = new Grid(TW, TH, 'g');
  g.paint('s', (x, y) => smooth(x, y, 3, 601) > 0.68);
  g.frame(0, 0, TW, TH, 'X').rect(0, 0, 2, TH, 'X').rect(TW - 2, 0, 2, TH, 'X');
  for (const b of [4, 13, 22, 31]) g.rect(0, b, TW, 2, 'X');
  // てっぺん → T3: のぼり場（まんなか）・段差（東）
  g.set(11, 4, 'g').set(11, 5, 'V');
  g.rect(17, 4, 3, 1, 'g').rect(17, 5, 3, 1, 'v');
  // T3 → T2: のぼり場（西）・段差（まんなか）・門（東）
  g.set(3, 13, 'g').set(3, 14, 'V');
  g.rect(8, 13, 3, 1, 'g').rect(8, 14, 3, 1, 'v');
  g.set(19, 13, 'M').set(19, 14, 'g');
  // T2 → T1: のぼり場（西・東）・段差（東）
  g.set(6, 22, 'g').set(6, 23, 'V');
  g.set(20, 22, 'g').set(20, 23, 'V');
  g.rect(16, 22, 3, 1, 'g').rect(16, 23, 3, 1, 'v');
  // T1 は まんなかの かべで 東西に わかれる
  g.rect(12, 24, 1, 7, 'X');
  // T1 → T0: のぼり場（西）・段差（西）・門（東）
  g.set(4, 31, 'g').set(4, 32, 'V');
  g.rect(7, 31, 3, 1, 'g').rect(7, 32, 3, 1, 'v');
  g.set(17, 31, 'M').set(17, 32, 'g');
  // いわ（足場の じゃまに ならない 所）
  for (const [x, y] of [[14, 8], [6, 10], [9, 17], [15, 19], [3, 27], [15, 27], [19, 35], [5, 36]]) g.set(x, y, 'o');
  // 入口
  g.set(TRIAL_ENTRY.x, TH - 1, 'g');
  return g.rows();
}

async function hasBadge(s: ScriptCtx, id: string): Promise<boolean> {
  return s.ext(({ game }) => game.save.badges.includes(id));
}

const guideScript: Script = async (s) => {
  if (s.flag(BF.trialGuide)) return;
  s.set(BF.trialGuide);
  await s.say('ようこそ、 がけのぼりの しれんへ！', 'しれんの あんない');
  await s.say('てがかりの ある がけは したから\n1だん ずつ のぼれるよ。', 'しれんの あんない');
  await s.say('だんさは とびおりる だけ。\nもんは うえの だんから だけ ひらく！', 'しれんの あんない');
  await s.say('てっぺんで ハニが まってる。\nいってらっしゃい！', 'しれんの あんない');
};

const haniScript: Script = async (s) => {
  if (s.flag(BF.trialDone)) {
    await s.say('つぎは もっと たかい がけで\nしょうぶ しよ！', HANI);
    return;
  }
  const n = s.badges();
  await s.say('きたね、 {player}！\nここまで のぼって きた！', HANI);
  if (n === 0) {
    await s.say('…… あかし、 まだ ひとつも\nないの？ じゃあ あたしが いちばん！', HANI);
  } else if (n === 1) {
    if (await hasBadge(s, 'mb_wadachi')) await s.say('アブミさんの とこ、 いった？\nあの ひと、 わらいごえ でかいよね！', HANI);
    else if (await hasBadge(s, 'mb_hishi')) await s.say('ヒシの とこ、 いった？\nあの こ、 くすり くさく なかった？', HANI);
    await s.say('ふたつめ でも てかげん なし！', HANI);
  } else {
    await s.say('あかしを ふたつも……！\nあたしが さいご って わけ。', HANI);
    await s.say('いいよ。 さいごの がけが\nいちばん たかいって こと、 おしえて あげる！', HANI);
  }
  await s.say('じいちゃんが あんたを みとめた。\nだから あたしも ほんきで いく。', HANI);
  await s.say('あたしは いつか そらから\nこの たにを みて みたいんだ。', HANI);
  await s.say('だから まずは どんな がけの\nてっぺんにも のぼる！', HANI);
  await s.say('ベニガラの しるべもり ハニ！\nてっぺんまで のぼった もん が かち！', HANI);
  if (!(await s.battle('mh_leader_hani'))) return;
  await s.say('…… まけた！\nくやしいけど、 まけた！', HANI);
  await s.say('…… あんたの {sp:lead}、\nがけの のぼりかた わかってる。', HANI);
  await s.say('ほら、 たにの ちず、 みせて。', HANI);
  await s.say('{player}は そくずちょうを\nハニに みせた。');
  await s.say('つみいしの みち、 たきつぼ、\nがけの まど…… ぜんぶ ある。', HANI);
  await s.say('うん。 これは たにを ほんとに\nのぼって おりた ひとの ちずだ。', HANI);
  await s.say('ベニガラの しるべもりと して、\nこの ちずを みとめる！', HANI);
  await s.badge(BADGE_BENI);
  await s.say('{player}は ハニから\nべにの あかしを もらった！');
  await s.say('それと これ。 じめんの わざの\nまきもの！', HANI);
  await s.give('tm_ground');
  await s.say('じめんを ふみならして\nぶつかる わざ。 のぼりで きたえた あしなら いける！', HANI);
  const now = s.badges();
  if (now <= 1) await s.say('…… そうだ、 そとで だれかが\nあんたを まってたよ。 にもつ かかえて。', HANI);
  else if (now === 2) await s.say('そとで あんたの ともだちが\nまってたよ。 にもつを かかえてね。', HANI);
  else {
    await s.say('みなみの 3くいき、 ぜんぶ\nまわったんだ。 すごいじゃん！', HANI);
    await s.say('そとで あんたの ともだちが\nまってたよ。 いそいでた みたい。', HANI);
  }
  await s.say('また のぼりに おいで！\nつぎは まけないから！', HANI);
  s.set(BF.trialDone);
};

export const TRIAL_BENIGARA: MapDef = {
  id: 'trial_benigara', name: 'がけのぼりの しれん', theme: 'canyon', bgm: 'mh_trial', area: 'canyon', battleBg: 'mountain', noRide: true,
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'wind_plains', volume: 0.6 }],
  rows: terrain(),
  objects: [
    { kind: 'npc', id: 'hani_tr', x: TRIAL_HANI.x, y: TRIAL_HANI.y, sprite: CAST.hani.char, facing: 'down', move: 'still', script: haniScript },
    sign(14, 1, 'しるべもり ハニ\n「てっぺんまで のぼった もん が かち！」', { style: 'none' }),
    prop('cairn', 5, 1), prop('cairn', 18, 1), prop('pigment_jar', 8, 1), prop('dye_cloth', 15, 2),
    // 入口
    { kind: 'npc', x: 14, y: 37, sprite: 'lass', facing: 'left', move: 'still', script: async (s) => {
      await s.say('てがかりは したから うえ。\nだんさは うえから した。', 'しれんの あんない');
      await s.say('もんは うえから しか\nひらかないよ！', 'しれんの あんない');
    } },
    { kind: 'trigger', x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y - 1, w: 1, h: 1, hideIf: BF.trialGuide, script: guideScript },
    // しるべの でし（それぞれの 段の とちゅう）
    // のぼり場から つぎの のぼり場への ちかい 道を 見はる（よけるには 段の はしを まわる）
    { kind: 'trainer', x: 8, y: 26, trainer: 'mh_tr_benigara_1', sprite: 'mh_climber', facing: 'left', sight: 5 },
    { kind: 'trainer', x: 9, y: 18, trainer: 'mh_tr_benigara_2', sprite: 'mh_climber', facing: 'left', sight: 6 },
    { kind: 'trainer', x: 7, y: 12, trainer: 'mh_tr_benigara_3', sprite: 'mh_climber', facing: 'up', sight: 6 },
  ],
  warps: [{ x: TRIAL_ENTRY.x, y: TH - 1, to: 'benigara', tx: 20, ty: 9, entry: 'from_trial' }],
  entries: { from_benigara: { x: TRIAL_ENTRY.x, y: TRIAL_ENTRY.y, facing: 'up' } },
  gates: TRIAL_GATES,
};

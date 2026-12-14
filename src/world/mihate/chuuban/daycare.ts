/**
 * ヨツツジの あずかりや（docs/v2/FEATURES.md §7。しくみは game/daycare.ts）。
 * - あずかりやの じいさん（へやの 中）: あずける（2 匹まで）・ひきとる（100 ＋ 上がった レベル × 100 リン）・ようすを きく・タマゴを わたす。
 *   はじめて 話すと かわらずのおまもりを くれる。
 * - まきばの おばさん（まきばの もんの まえ）: タマゴが できたら しらせて、その場で わたす。
 * - 依頼 Q31「はじめての タマゴ」（STORY §7）: じいさんが たのむ（物語の 依頼。あずかりの 話を さまたげない）。
 *   タマゴを はじめて かえすと（game/daycare.ts の HATCHED_FLAG）おわり、ほうこくで もらいものの タマゴ（クジコ）。
 */
import { ITEMS } from '../../../data/items';
import {
  canBreed, deposit, depositProblem, ensureDaycare, giftEgg, HATCHED_FLAG, levelFromExp, NATURE_CHARM, receiveEgg, withdraw, withdrawFee,
} from '../../../game/daycare';
import type { QuestDef } from '../../../game/quests';
import { displayName } from '../../../game/monster';
import { shinyChance } from '../../../game/chain';
import type { SaveData } from '../../../save/save';
import type { Script, ScriptCtx } from '../../types';
import { YO } from './flags';

const KEEPER = 'あずかりやの じいさん';

/** 依頼 Q31 */
export const Q31 = 'mh_q31';
/** Q31 の おれいの タマゴの 種族 */
export const Q31_EGG = 'kujiko';

export const DAYCARE_QUESTS: QuestDef[] = [
  {
    id: Q31, title: 'はじめての タマゴ', kind: 'show',
    giver: { map: 'yotsutsuji_daycare', npc: 'azukari', name: KEEPER },
    summary: 'あずかりやの じいさんに、 タマゴから かえった こを みせる。 タマゴは あずかりやで みつかる ほか、 もらえる ことも ある。',
    unlock: { flag: YO.daycare },
    steps: [{ text: 'タマゴを かえして、 あずかりやの じいさんに みせる', done: { flag: HATCHED_FLAG }, where: 'yotsutsuji_daycare' }],
    reward: {},
    story: true,
  },
];

/** Q31 の 話（うける・ほうこく） */
async function q31Talk(s: ScriptCtx): Promise<void> {
  const st = s.quest(Q31);
  if (st === 'available') {
    await s.say('ところで {player}。 タマゴから\nこが かえる ところを みた ことは あるかね？', KEEPER);
    await s.say('なかの いい ふたりを あずけて\nタマゴを もらって、 てもちで あたためる。', KEEPER);
    await s.say('かえったら その こを\nわしに みせて おくれ。 たのしみ じゃ。', KEEPER);
    await s.questStart(Q31);
    return;
  }
  if (st === 'active' && s.flag(HATCHED_FLAG)) s.set(HATCHED_FLAG); // 依頼を たしかめなおす（かえった ときは フィールドの 外）
  if (s.quest(Q31) !== 'done') return;
  await s.say('おお、 その こ……！ タマゴから\nかえった こ じゃな。 よい かおを しとる。', KEEPER);
  await s.questClaim(Q31);
  await s.say('おれいに この タマゴを あげよう。\nまきばの はしで みつけた ものじゃ。', KEEPER);
  const save = await saveOf(s);
  const r = giftEgg(save, Q31_EGG, { shinyChance: shinyChance({ bag: save.bag }, '') });
  if (!r) {
    // てもちも ボックスも いっぱい: つぎに 話した ときに わたす
    s.set(Q31_EGG_OWED);
    await s.say('おや、 てもちも ボックスも\nいっぱい じゃな。 あけて から おいで。', KEEPER);
    return;
  }
  await eggGot(s, r);
}

/** てもちが いっぱいで わたせなかった Q31 の タマゴ */
const Q31_EGG_OWED = 'mh_q31_egg_owed';

async function eggGot(s: ScriptCtx, r: { where: 'party' | 'box'; box?: number }): Promise<void> {
  await s.jingle('item');
  await s.say('{player}は タマゴを うけとった！');
  if (r.where === 'box') await s.say(`てもちが いっぱい だったので\nタマゴは ボックス ${(r.box ?? 0) + 1}に おくられた。`);
}

async function owedEgg(s: ScriptCtx): Promise<void> {
  if (!s.flag(Q31_EGG_OWED)) return;
  const save = await saveOf(s);
  const r = giftEgg(save, Q31_EGG, { shinyChance: shinyChance({ bag: save.bag }, '') });
  if (!r) return;
  s.set(Q31_EGG_OWED, false);
  await s.say('おお、 あずかって おいた タマゴ じゃ。\nこんどは うけとれるな。', KEEPER);
  await eggGot(s, r);
}
const RANCH = 'まきばの おばさん';

async function saveOf(s: ScriptCtx): Promise<SaveData> {
  return s.ext(({ game }) => game.save);
}

/** タマゴを わたす（手持ちが いっぱいなら ボックスへ。どちらも いっぱいなら あずかった まま） */
export async function giveEgg(s: ScriptCtx, who: string): Promise<boolean> {
  const save = await saveOf(s);
  // タマゴの 色ちがいも ひかりのおまもりが きく（連鎖は 野生だけ）
  const r = receiveEgg(save, { shinyChance: shinyChance({ bag: save.bag }, '') });
  if (!r) {
    await s.say('おや、 てもちも ボックスも\nいっぱい じゃな。 あけて から おいで。', who);
    return false;
  }
  await s.jingle('item');
  await s.say('{player}は タマゴを うけとった！');
  if (r.where === 'box') await s.say(`てもちが いっぱい だったので\nタマゴは ボックス ${(r.box ?? 0) + 1}に おくられた。`);
  await s.say('てもちに いれて たくさん あるくと\nそのうち うまれるよ。 だいじに してね。', who);
  return true;
}

async function depositFlow(s: ScriptCtx): Promise<void> {
  const save = await saveOf(s);
  const d = ensureDaycare(save);
  if (d.mons.length >= 2) { await s.say('もう 2ひき あずかって おるよ。\nひきとって から また おいで。', KEEPER); return; }
  const i = await s.pickMon('どの モンスターを あずける？');
  if (i < 0) return;
  const err = depositProblem(save, i);
  if (err) { await s.say(err, KEEPER); return; }
  const m = deposit(save, i);
  if (!m) return;
  s.sfx('confirm');
  await s.say(`よし、 ${displayName(m)}を あずかろう。\nまきばで のびのび させて おくよ。`, KEEPER);
  if (d.mons.length === 2) {
    await s.say(canBreed(d.mons[0], d.mons[1])
      ? 'ふたりは なかよく なれそう じゃな。\nなにか いい ことが あるかも しれん。'
      : 'ふたりは あまり いっしょに\nあそばん かも しれんのう。', KEEPER);
  }
}

async function withdrawFlow(s: ScriptCtx): Promise<void> {
  const save = await saveOf(s);
  const d = ensureDaycare(save);
  if (!d.mons.length) { await s.say('いまは だれも あずかって おらんよ。', KEEPER); return; }
  const k = await s.choose('どの こを ひきとる？', [...d.mons.map((m) => `${displayName(m)} Lv${levelFromExp(m)}`), 'やめる'], true);
  if (k < 0 || k >= d.mons.length) return;
  const m = d.mons[k];
  const fee = withdrawFee(m);
  if (!(await s.yesno(`${displayName(m)}を ひきとるには\n${fee}リン いただくよ。 いいかね？`))) return;
  if (s.moneyNow() < fee) { await s.say('おや、 おかねが たりないようじゃ。', KEEPER); return; }
  const r = withdraw(save, k);
  if (!r) { await s.say('てもちも ボックスも いっぱい じゃな。\nあけて から おいで。', KEEPER); return; }
  s.money(-fee);
  s.sfx('confirm');
  await s.say(`{player}は ${fee}リン はらって\n${displayName(m)}を ひきとった。`);
  if (r.levels > 0) await s.say(`${displayName(m)}は あずけて いる あいだに\nレベルが ${r.levels} あがった！`);
  if (r.where === 'box') await s.say(`てもちが いっぱい だったので\nボックス ${(r.box ?? 0) + 1}に おくった。`);
  await s.say('また いつでも おいで。', KEEPER);
}

async function statusFlow(s: ScriptCtx): Promise<void> {
  const save = await saveOf(s);
  const d = ensureDaycare(save);
  if (!d.mons.length) { await s.say('いまは だれも あずかって おらんよ。', KEEPER); return; }
  for (const m of d.mons) {
    const gained = levelFromExp(m) - m.level;
    await s.say(`${displayName(m)}は げんきに しとるよ。${gained > 0 ? `\nレベルが ${gained} あがった みたい じゃ。` : ''}`, KEEPER);
  }
  if (d.mons.length === 2) {
    await s.say(canBreed(d.mons[0], d.mons[1])
      ? 'ふたりは なかよく あそんで おる。'
      : 'ふたりは べつべつに あそんで おるよ。', KEEPER);
  }
}

/** あずかりやの じいさん */
export const daycareKeeper: Script = async (s) => {
  if (!s.flag(YO.daycare)) {
    s.set(YO.daycare);
    await s.say('ここは あずかりや。 たびの あいだ\nモンスターを あずかる ところ じゃ。', KEEPER);
    await s.say('まきばの ていれも すんで\nようやく みせを ひらけたわい。', KEEPER);
    await s.say('2ひきまで あずかるぞ。 あるいた ぶん\nあずけた こも すこし つよく なる。', KEEPER);
    await s.say('なかの いい ふたりを あずけると\nたまに タマゴが みつかる ことも あるよ。', KEEPER);
    await s.say('そうそう、 これを あげよう。\nタマゴの ときに やくに たつ おまもり じゃ。', KEEPER);
    await s.give(NATURE_CHARM);
    await s.say(`${ITEMS[NATURE_CHARM].name}を もたせて あずけると\nおやと おなじ せいかくの タマゴに なる。`, KEEPER);
  }
  await q31Talk(s);
  await owedEgg(s);
  const save = await saveOf(s);
  const d = ensureDaycare(save);
  if (d.egg) {
    await s.say('おお、 {player}！ あずかった こたちが\nタマゴを もって おったよ！', KEEPER);
    if (await s.yesno('タマゴを うけとりますか？')) await giveEgg(s, KEEPER);
  }
  for (let guard = 0; guard < 8; guard++) {
    const k = await s.choose('なにを するかね？', ['あずける', 'ひきとる', 'ようすを きく', 'やめる'], true);
    if (k === 0) await depositFlow(s);
    else if (k === 1) await withdrawFlow(s);
    else if (k === 2) await statusFlow(s);
    else break;
  }
  await s.say('また おいで。', KEEPER);
};

/** まきばの おばさん（まきばの もんの まえ。タマゴの しらせ） */
export const ranchHand: Script = async (s) => {
  const save = await saveOf(s);
  const d = ensureDaycare(save);
  if (d.egg) {
    await s.say('あら、 {player}さん！ まきばで\nタマゴが みつかったの！', RANCH);
    await s.say('あずかりやの こたちが\nだいじそうに あたためてたわ。', RANCH);
    if (await s.yesno('タマゴを うけとりますか？')) await giveEgg(s, RANCH);
    else await s.say('じゃあ じいさんに あずけて おくわね。\nいつでも とりに きて。', RANCH);
    return;
  }
  if (d.mons.length === 2) {
    await s.say(`${displayName(d.mons[0])}と ${displayName(d.mons[1])}、\n${canBreed(d.mons[0], d.mons[1]) ? 'なかよく ならんで ねてるわ。' : 'それぞれ すきに あそんでるわ。'}`, RANCH);
    return;
  }
  if (d.mons.length === 1) {
    await s.say(`${displayName(d.mons[0])}は げんき いっぱい！\nまきばを はしりまわってるわ。`, RANCH);
    return;
  }
  await s.say('ここは あずかりやの まきば。\nあずけた こは ここで のびのび すごすのよ。', RANCH);
};

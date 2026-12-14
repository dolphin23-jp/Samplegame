/**
 * しるべ守の 本気（docs/v2/STORY.md §2.8・§3.9「クリア後は 全員 本気（6 匹、Lv 75〜80）」、WORLD.md §5）。
 * クリアの あと、試練の 場の しるべ守に はなすと 本気の しょうぶを もうしこめる（週に 1 回。週は 手合わせ所と おなじ 日付の きまり）。
 * はじめて 勝つと mh_pg_leader_<id> と おおきな ほうび、その あとの 週は ちいさな ほうび。
 * ことわった とき・この 週に もう 勝った ときは もとの 会話（依頼・寄り道の 話も そのまま）。
 * 絵・顔・曲は 試練の ときと おなじ（mh_leader_battle）。
 */
import type { Script, ScriptCtx, TrainerDef } from '../../types';
import { CAST, talk, type CastId } from '../cast';
import { GAME_CLEAR, leaderFlag, leaderWeekVar, weekNow, wonThisWeek } from './flags';
import type { MapPatch } from './patch';
import { strong } from './team';

export interface LeaderRematch {
  /** しるべ守の id（cast の id と おなじ） */
  id: CastId & ('hishi' | 'abumi' | 'hani' | 'yasuri' | 'zarame' | 'yumeji' | 'otogi' | 'touge');
  /** 試練の 場の マップと 人 */
  map: string;
  npc: string;
  face: string;
  /** クリア後の ひとこと（もうしこむ まえ） */
  greet: string[];
  intro: string;
  lose: string;
  after: string;
  /** 勝った あとの ひとこと */
  won: string;
  party: ReturnType<typeof strong>[];
}

export const LEADER_REMATCHES: LeaderRematch[] = [
  {
    id: 'hishi', map: 'trial_takayuka', npc: 'hishi_tr', face: 'mh_hishi_serious',
    greet: ['…… あら、 {player}。 てんそくの とうの\nうえまで いったんですって？', 'いまの あなたに あわせた くすり、\nちょうごう して あるの。'],
    intro: 'こんどは てかげん なしの\nにがさ よ。 …… のみほして。',
    lose: 'あら。 いちばん にがい くすりも\nあなたには きかない のね。',
    after: 'どくと くすりは つかいかた ひとつ。\nあなたは もう よく わかってる。',
    won: 'また にがい ものが ほしく なったら\nらいしゅう おいで。',
    party: [
      strong('dokumidori', 75), strong('uwabami', 76), strong('bugakuhime', 77), strong('tonboryu_mihate', 78),
      strong('samidare', 78), strong('hanzaki_mihate', 80, { item: 'moss' }),
    ],
  },
  {
    id: 'abumi', map: 'trial_wadachi', npc: 'abumi_tr', face: 'mh_abumi_determined',
    greet: ['おお、 {player}！ うわさは きいたよ！\nくもの うえまで いったんだって？', 'むれも あたしも、 あれから\nまいにち きたえて きたんだ！'],
    intro: 'まいにちの ちからが いちばん つよい！\nほんきの むれで いくよ！',
    lose: 'あっはっは！ まいった まいった！\nむれごと もって いかれたよ！',
    after: 'コマも あんたみたいに\nなりたいって さ。',
    won: 'らいしゅうも おいで！\nむれは まいしゅう つよく なる！',
    party: [
      strong('hitsujigumo', 75), strong('hozumi', 76), strong('horafuki', 77), strong('kaitou', 77),
      strong('moushishi', 78), strong('ashinami', 80, { item: 'power_band' }),
    ],
  },
  {
    id: 'hani', map: 'trial_benigara', npc: 'hani_tr', face: 'mh_hani_fierce',
    greet: ['あっ、 {player}！ そらから たにを\nみたって ほんと！？ ずるい！', 'あたしも まいにち がけを のぼって\nもっと たかく なったんだから！'],
    intro: 'てっぺんまで のぼった もんが かち！\nこんどは まけない！',
    lose: '…… くやしい！\nでも、 たのしかった！',
    after: 'つぎは あたしが そらの\nてっぺんまで いって やる！',
    won: 'らいしゅう また きてよ。\nもっと たかい がけで まってる！',
    party: [
      strong('raiseki', 75), strong('kazebukuro_mihate', 76), strong('kamakuran_mihate', 77), strong('uwabami', 77),
      strong('kuwamogu', 78), strong('chisouryuu', 80, { item: 'endure_sash' }),
    ],
  },
  {
    id: 'yasuri', map: 'trial_fuigo_2f', npc: 'yasuri_tr', face: 'mh_yasuri_glint',
    greet: ['…… {player}さん。 ようこそ。\nおおばりは あれから くるいません。', 'それで…… わたしも はりを\nもう いちど みがきなおしました。'],
    intro: '…… いまの あなたに あわせて\nめもりを きざみました。 いきます。',
    lose: '…… ずれて いたのは\nやはり わたしの ほう でした。',
    after: 'はりは うそを つかない。\nあなたの ちずも そう です。',
    won: 'また らいしゅう。\nもっと せいかくに して おきます。',
    party: [
      strong('fuusha', 75), strong('torokkon', 76), strong('sakigake', 77), strong('tsuraragi', 77),
      strong('kagehakari', 78), strong('kanatokage', 80, { item: 'battle_vest' }),
    ],
  },
  {
    id: 'zarame', map: 'trial_shirakaba', npc: 'zarame_tr', face: 'mh_zarame_determined',
    greet: ['…… {player}。 おかえり。', '…… わたし、 もう ふあんじゃ ない。\nほんきで やれる。'],
    intro: '…… さむいの、 へいき。\nほんきの こおり、 いく。',
    lose: '…… まけた。 でも、\nむねは あったかい。',
    after: '…… おじいちゃんも、\nあなたの はなし してた。',
    won: '…… らいしゅうも、 くる？\nあまいもの、 よういして おく。',
    party: [
      strong('furappe', 75), strong('kyokkou', 76), strong('ginyoku', 77), strong('yomiakari_mihate', 77),
      strong('fubukimashira', 78), strong('matsuryu_mihate', 80, { item: 'long_clay' }),
    ],
  },
  {
    id: 'yumeji', map: 'trial_sokozora', npc: 'yumeji_tr', face: 'mh_yumeji_serious',
    greet: ['やあ、 {player}。 そらの うえの\nほしは どう みえた？', 'こっちの ほしも ずいぶん\nあかるく なったよ。'],
    intro: 'ほしは したにも ある。\nこんどは ぜんぶの ほしで いこう。',
    lose: 'はは…… ほしの よみが\nぜんぶ はずれた。 みごとだ。',
    after: 'みあげかた しだいさ。\nきみは もう よく しってる。',
    won: 'らいしゅうの ほしも\nよんで おくよ。 また おいで。',
    party: [
      strong('dokugasa_mihate', 75), strong('chikaboshi', 76), strong('kagiwake', 77), strong('meiseki', 77),
      strong('fuuriri', 78), strong('kiraboshi', 80, { item: 'wise_glasses' }),
    ],
  },
  {
    id: 'otogi', map: 'trial_mitsuke', npc: 'otogi_tr', face: 'mh_otogi_stare',
    greet: ['おやおや、 {player}。 くもの うえの\nおはなしを きかせて おくれ。', 'かわりに わたしも とっておきの\nおはなしを してあげよう。'],
    intro: 'むかし むかし…… と いっても、\nいまから はじまる はなし だよ。',
    lose: 'おやおや。 また おはなしの\nおわりかたを かえられちゃった。',
    after: 'ちずの そとの はなしも、\nいつか きかせて おくれ。',
    won: 'らいしゅうは べつの おはなし。\nまた おいで。',
    party: [
      strong('kagamimori', 75), strong('sangohime', 76), strong('minawa', 77), strong('watahime', 77),
      strong('hakuunseki', 78), strong('ichimatsu', 80, { item: 'future_shard' }),
    ],
  },
  {
    id: 'touge', map: 'trial_itadaki', npc: 'touge_tr', face: 'mh_touge_fired',
    greet: ['{player}！ くもの みちを はしって\nきたんだって！？ すごいじゃん！', 'あたしも まけて られない！\nほんきの とびかた、 みせて あげる！'],
    intro: 'はしって、 とんで、 なぐる！\nそれで ぜんぶ！ ほんきで いくよ！',
    lose: 'あっはっは！ まけた！\nきもちいい まけっぷり だ！',
    after: 'また いっしょに とぼうね！',
    won: 'らいしゅうも かぜは ふく！\nまた とびに おいで！',
    party: [
      strong('sorautai', 75), strong('zeppeki', 76), strong('kanabou_mihate', 77), strong('tsurugiuo', 77),
      strong('kenkadako', 78), strong('mineoroshi', 80, { item: 'one_band' }),
    ],
  },
];

/** 本気の トレーナーの id */
export const leaderTrainerId = (id: string): string => `mh_pg2_leader_${id}`;

export const LEADER_REMATCH_TRAINERS: TrainerDef[] = LEADER_REMATCHES.map((l) => ({
  id: leaderTrainerId(l.id), cls: 'しるべもり', name: CAST[l.id].name, sprite: CAST[l.id].trainer, face: l.face,
  ai: 3, prize: 150, bgm: 'mh_leader_battle', items: ['drop_max', 'drop_max'],
  party: l.party, intro: l.intro, lose: l.lose, after: l.after,
}));

/** はじめての 勝ち・その あとの 週の 勝ちの ほうび */
export const LEADER_FIRST_REWARD: [string, number] = ['grow_candy', 3];
export const LEADER_WEEKLY_REWARD: [string, number] = ['grow_candy', 1];

/** 本気の しょうぶ（勝ったら true）。クリアの まえ・この 週に もう 勝った・ことわった ときは false */
export async function leaderRematch(s: ScriptCtx, l: LeaderRematch): Promise<boolean> {
  if (!s.flag(GAME_CLEAR)) return false;
  if (wonThisWeek(s, leaderWeekVar(l.id))) return false;
  for (const t of l.greet) await talk(s, l.id, null, t);
  if (!(await s.yesno('ほんきの しょうぶを しますか？'))) return false;
  const won = await s.battle(leaderTrainerId(l.id), { canLose: true });
  if (!won) {
    await talk(s, l.id, null, 'まだまだ！ からだを やすめて\nまた おいで。');
    return true; // まけても もとの 会話には もどらない
  }
  s.setVar(leaderWeekVar(l.id), weekNow(s));
  const first = !s.flag(leaderFlag(l.id));
  s.set(leaderFlag(l.id));
  await talk(s, l.id, null, l.won);
  const [item, n] = first ? LEADER_FIRST_REWARD : LEADER_WEEKLY_REWARD;
  await s.give(item, n);
  return true;
}

/** 試練の 場の しるべ守の 台本を つつむ（クリアの あと 本気を もうしこむ。でなければ もとの 台本） */
export function leaderWrap(l: LeaderRematch): (orig: Script) => Script {
  return (orig) => async (s) => {
    if (await leaderRematch(s, l)) return;
    // この 週に もう 勝った ときは ひとこと そえて、もとの 会話（依頼・寄り道の 話も そのまま）
    if (s.flag(GAME_CLEAR) && wonThisWeek(s, leaderWeekVar(l.id))) await talk(s, l.id, null, 'こんしゅうの ほんきは おしまい。\nらいしゅう また おいで。');
    await orig(s);
  };
}

export const LEADER_PATCHES: MapPatch[] = LEADER_REMATCHES.map((l) => ({ map: l.map, wrap: { [l.npc]: leaderWrap(l) } }));

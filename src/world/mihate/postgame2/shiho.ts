/**
 * 四方守と 院長の 再戦（docs/v2/STORY.md §2.8・§3.10「クリア後は 6 匹・82〜86」、WORLD.md §5「四方守・院長の 再戦 82〜88」）。
 *  - 四方守 4 にんは 天測の塔の それぞれの 階（勝った あと よけて たって いる ところ）、院長クガは モトイの いんちょうしつ
 *  - 週に 1 回ずつ。はじめて 勝つと mh_pg_rematch_<id> と おおきな ほうび、その あとの 週は ちいさな ほうび
 *  - 5 にん れんせん: その 週に 5 にん ぜんぶに 勝つと、クガが 5 にんと つづけて たたかう 試しを もうしでる
 *    （あいだに 回復 なし。週に 1 回。はじめて ぬくと mh_pg_gauntlet）
 */
import type { Script, ScriptCtx, TrainerDef } from '../../types';
import { CAST, talk, type CastId } from '../cast';
import { GAME_CLEAR, PG2, PG2V, shihoFlag, shihoWeekVar, weekNow, wonThisWeek } from './flags';
import type { MapPatch } from './patch';
import { strong } from './team';

type ShihoId = 'kochi' | 'hizakari' | 'irihi' | 'hokushin' | 'kuga';

interface ShihoRematch {
  id: ShihoId & CastId;
  map: string;
  npc: string;
  face: string;
  expr: string;
  greet: string[];
  intro: string;
  lose: string;
  after: string;
  won: string;
  party: ReturnType<typeof strong>[];
}

export const SHIHO_REMATCHES: ShihoRematch[] = [
  {
    id: 'kochi', map: 'tensoku_1f', npc: 'kochi_side', face: 'mh_kochi_fired', expr: 'きあい',
    greet: ['あっ、 {player}！ また きて くれた！\nあさの ひかりの まで もう いっかい！', 'こんどは あたしも ぜんりょく！\nろくひき ぜんぶで いくからね！'],
    intro: 'いちばん はやいのは あたし！\nこんどこそ ついて これる？',
    lose: 'はやっ！ やっぱり あんたは\nあさの ひかりより はやい！',
    after: 'あしたも あさは くる！\nだから まいにち はしる！',
    won: 'らいしゅうも まってる！\nもっと はやく なって おくから！',
    party: [
      strong('mizusashi', 82), strong('dengasa', 82), strong('higeakari', 83), strong('sunagumo', 83),
      strong('kyokkou', 84), strong('raiun', 84, { item: 'one_scarf' }),
    ],
  },
  {
    id: 'hizakari', map: 'tensoku_2f', npc: 'hizakari_side', face: 'mh_hizakari_fired', expr: 'きあい',
    greet: ['おう、 {player}！ はらは へって ないか？\nなべは いつでも わいてるぞ！', 'くった あとは うんどうだ。\nほんきの ひだまり、 あじわって いけ！'],
    intro: 'ひざしの ほのお、 おかわりだ！\nのこさず たべて いけ！',
    lose: 'がっはっは！ いい くいっぷり！\nなべが からっぽ だ！',
    after: 'また いつでも くいに こい。',
    won: 'らいしゅうは べつの なべを\nにて まってるぞ！',
    party: [
      strong('hitsujigumo', 82), strong('hanasakainu', 82), strong('gokousou', 83), strong('kamakuran_mihate', 83),
      strong('noroshigami', 84), strong('okibi', 85, { item: 'one_glasses' }),
    ],
  },
  {
    id: 'irihi', map: 'tensoku_3f', npc: 'irihi_side', face: 'mh_irihi_sharp', expr: 'するどい',
    greet: ['…… {player}。 かねが あなたの\nあしおとを おぼえて いたわ。', 'もう いちど、 ゆうひの まで\nあなたの ねいろを きかせて。'],
    intro: 'ゆうひは しずむ もの。\nこんどは あなたの ばん かしら。',
    lose: '…… よい ねいろ。\nかねが また よろこんで いる。',
    after: 'ひは しずんでも、\nあしたは のぼる。',
    won: 'らいしゅうの ゆうひも\nいっしょに みましょう。',
    party: [
      strong('shinkirou', 82), strong('nuritsubushi', 83), strong('koumorigasa', 83), strong('utsushimi', 84),
      strong('kageegitsune', 84), strong('ichimatsu', 85, { item: 'moss' }),
    ],
  },
  {
    id: 'hokushin', map: 'tensoku_4f', npc: 'hokushin_side', face: 'mh_hokushin_serious', expr: 'まじめ',
    greet: ['…… きたか。 ほしの いちは\nもう よんで あった。', 'こんどは ほしの かずだけ\nほんきを だす。'],
    intro: 'きたの ほしは うごかない。\nおまえの みちは、 まだ のびるか？',
    lose: '…… ふっ。\nほしの よみ いじょう だ。',
    after: 'みちに まよったら\nきたの ほしを みろ。',
    won: 'らいしゅうの ほしも\nよんで まって いる。',
    party: [
      strong('hauchiwa', 82), strong('kaitou', 83), strong('higeakari', 83), strong('daikyou', 84),
      strong('nagakiba', 84), strong('taniwatari', 86, { item: 'crit_lens' }),
    ],
  },
  {
    id: 'kuga', map: 'motoi_institute_2f', npc: 'kuga', face: 'mh_kuga_stern', expr: 'きびしい',
    greet: ['…… {player}。 そくずしの しごとは\nどうだ。', 'わたしも まだ あるける。\nもう いちど、 ちずを みせて もらおう。'],
    intro: 'ちずは あるいた ものに こたえる。\n…… いまの きみの ちずを みせろ。',
    lose: '…… みごとだ。\nきみの ちずは まだ ひろがる。',
    after: '……',
    won: 'また いつでも こい。\nわたしも あるいて おく。',
    party: [
      strong('kagiwake', 85), strong('kanatokage', 85), strong('matsuryu_mihate', 86), strong('shiokaze', 86),
      strong('moushishi', 87), strong('chisouryuu', 88, { item: 'battle_vest' }),
    ],
  },
];

export const shihoTrainerId = (id: string): string => `mh_pg2_rematch_${id}`;

export const SHIHO_REMATCH_TRAINERS: TrainerDef[] = SHIHO_REMATCHES.map((r) => ({
  id: shihoTrainerId(r.id), cls: r.id === 'kuga' ? 'そくずいん いんちょう' : 'しほうもり', name: CAST[r.id].name, sprite: CAST[r.id].trainer,
  face: r.face, ai: 3, prize: r.id === 'kuga' ? 250 : 180, bgm: r.id === 'kuga' ? 'mh_kuga_battle' : 'mh_leader_battle',
  items: ['drop_max', 'drop_max', 'cure_all'], party: r.party, intro: r.intro, lose: r.lose, after: r.after,
}));

export const SHIHO_FIRST_REWARD: Record<ShihoId, [string, number]> = {
  kochi: ['ex_spe', 3], hizakari: ['ex_atk', 3], irihi: ['ex_spd', 3], hokushin: ['ex_def', 3], kuga: ['hidden_drop', 1],
};
export const SHIHO_WEEKLY_REWARD: [string, number] = ['revive_max', 1];
export const GAUNTLET_FIRST_REWARD: [string, number] = ['nature_mint', 2];
export const GAUNTLET_WEEKLY_REWARD: [string, number] = ['grow_candy', 2];

const byId = (id: ShihoId) => SHIHO_REMATCHES.find((r) => r.id === id)!;

/** その 週に 5 にん ぜんぶに 勝ったか */
export function allShihoThisWeek(s: ScriptCtx): boolean {
  return SHIHO_REMATCHES.every((r) => wonThisWeek(s, shihoWeekVar(r.id)));
}

/** 再戦（勝ったら true。クリアの まえ・ことわった・この 週に もう 勝った ときは false） */
async function rematch(s: ScriptCtx, r: ShihoRematch): Promise<boolean> {
  if (!s.flag(GAME_CLEAR) || wonThisWeek(s, shihoWeekVar(r.id))) return false;
  for (const t of r.greet) await talk(s, r.id, r.expr, t);
  if (!(await s.yesno('さいせんを しますか？'))) return false;
  const won = await s.battle(shihoTrainerId(r.id), { canLose: true });
  if (!won) { await talk(s, r.id, r.expr, 'また いつでも こい。\nからだを やすめて な。'); return true; }
  s.setVar(shihoWeekVar(r.id), weekNow(s));
  const first = !s.flag(shihoFlag(r.id));
  s.set(shihoFlag(r.id));
  await talk(s, r.id, r.expr, r.won);
  const [item, n] = first ? SHIHO_FIRST_REWARD[r.id] : SHIHO_WEEKLY_REWARD;
  await s.give(item, n);
  return true;
}

/** 5 にん れんせん（その 週に 5 にん ぜんぶに 勝った あと。クガが もうしでる）。やったら true */
export async function gauntlet(s: ScriptCtx): Promise<boolean> {
  if (!s.flag(GAME_CLEAR) || !allShihoThisWeek(s) || s.getVar(PG2V.gauntletWeek) === weekNow(s)) return false;
  await talk(s, 'kuga', 'みとめる', '…… この しゅう、 よったりと わたしに\nかったそうだな。');
  await talk(s, 'kuga', 'きびしい', 'ならば ためして みるか。\n5にん つづけて、 やすみ なしだ。');
  if (!(await s.yesno('5にん れんせんに いどみますか？'))) { await talk(s, 'kuga', 'きびしい', 'いつでも いい。 この しゅうの うちならな。'); return true; }
  const order: ShihoId[] = ['kochi', 'hizakari', 'irihi', 'hokushin', 'kuga'];
  for (let i = 0; i < order.length; i++) {
    const r = byId(order[i]);
    await s.say(`${i + 1}にんめ、 ${CAST[r.id].name}！`);
    const won = await s.battle(shihoTrainerId(r.id), { canLose: true });
    if (!won) { await talk(s, 'kuga', 'きびしい', '…… ここまでか。\nまた この しゅうの うちに こい。'); return true; }
  }
  s.setVar(PG2V.gauntletWeek, weekNow(s));
  const first = !s.flag(PG2.gauntlet);
  s.set(PG2.gauntlet);
  await talk(s, 'kuga', 'みとめる', '…… みごとだ。 てんそくの とうの\nすべてを こえた そくずし だ。');
  const [item, n] = first ? GAUNTLET_FIRST_REWARD : GAUNTLET_WEEKLY_REWARD;
  await s.give(item, n);
  return true;
}

function wrap(r: ShihoRematch): (orig: Script) => Script {
  return (orig) => async (s) => {
    // 院長: まず もとの クリア後の できごと（くうろの ゆるしぶみ）が すんで から
    if (r.id === 'kuga' && !s.flag('mh_kuuro_pass')) { await orig(s); return; }
    if (r.id === 'kuga' && (await gauntlet(s))) return;
    if (await rematch(s, r)) return;
    await orig(s);
  };
}

export const SHIHO_PATCHES: MapPatch[] = SHIHO_REMATCHES.map((r) => ({ map: r.map, wrap: { [r.npc]: wrap(r) } }));

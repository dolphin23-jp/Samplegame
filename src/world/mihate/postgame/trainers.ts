/**
 * クリア後 A の トレーナー（レベルは docs/v2/WORLD.md §5「クリア後」: 雲の通い路 72〜80）。
 * - 雲の通い路: 道の トレーナー 6 人（72〜80。北ほど つよい）
 * - そらの おうじゃ・しれんの ぬし（体験版の セーブが ない ときの 型。ある ときは trialSave.ts が その 場で つくる）
 * クリア後なので 段（tiers）は つけない。
 */
import type { TrainerDef, TrainerMon } from '../../types';
import { DEFAULT_FRIEND_NAME, friendDef, oujaFromSave } from './trialSave';

const mon = (species: string, level: number, moves?: string[]): TrainerMon => ({ species, level, ...(moves ? { moves } : {}) });

const FIELD = { ai: 2 as const, prize: 70, bgm: 'mh_trainer_battle' };

export const POSTGAME_TRAINERS: TrainerDef[] = [
  { id: 'mh_pg_t_kazato', cls: 'エリートトレーナー', name: 'カザト', sprite: 'ace_m', ...FIELD,
    party: [mon('kazebukuro_mihate', 72), mon('kenkadako', 73)],
    intro: 'くもの みちの いちばんのりは\nおれだと おもってたのに！',
    lose: 'みちも しょうぶも\nさきを こされた……。',
    after: 'とびだしだいの まえは\nのぼりかぜが つよいぞ。' },
  { id: 'mh_pg_t_kumoi', cls: 'まじないし', name: 'クモイ', sprite: 'mystic', ...FIELD,
    party: [mon('kiraboshi', 73), mon('hakuunseki', 73), mon('hitsujigumo', 74)],
    intro: 'くもの うえは こえが よく とおる。\nあなたの こえも きかせて。',
    lose: 'すんだ こえ だった。',
    after: 'ゆうがたに なると うきいわが\nにしへ ながれて いくの。' },
  { id: 'mh_pg_t_iwakaze', cls: 'やまあるき', name: 'イワカゼ', sprite: 'hiker', ...FIELD,
    party: [mon('mineoroshi', 74), mon('hakuunseki', 75), mon('kanabou_mihate', 75)],
    intro: 'くもの うえにも いわが ある！\nのぼらずには いられない！',
    lose: 'いわより かたい\nあいてだった……。',
    after: 'くもの こじまには いわの\nかけらが ういて いるぞ。' },
  { id: 'mh_pg_t_hibiki', cls: 'エリートトレーナー', name: 'ヒビキ', sprite: 'ace_f', ...FIELD,
    party: [mon('kyokkou', 76), mon('fuusha', 76), mon('ayatori_mihate', 77)],
    intro: 'もんの むこうへ いけるのは\nつよい ものだけ。 ためさせて！',
    lose: 'いいわ。\nあなたなら とおれる。',
    after: 'もんばんは ちからを みる まで\nだれも とおさない らしいわ。' },
  { id: 'mh_pg_t_soyoka', cls: 'のりて', name: 'ソヨカ', sprite: 'mh_rider', ...FIELD,
    party: [mon('sorautai', 77), mon('hagoromo', 77), mon('taniwatari', 78)],
    intro: 'あまのふちで ならった とびかた、\nここで ためして いるの！',
    lose: 'もっと たかく\nとばなきゃ……！',
    after: 'きたの とびだしだいは みじかいけど\nのぼりかぜが たすけて くれるよ。' },
  { id: 'mh_pg_t_toki', cls: 'そくずし', name: 'トキ', sprite: 'skier', ...FIELD, prize: 80,
    party: [mon('tonboryu_mihate', 78), mon('kenkadako', 79), mon('chisouryuu', 80)],
    intro: 'わたしも むかし ゆるしぶみを\nもらった ことが あるんだ。',
    lose: 'もんの さきへ いける\nそくずし だね。',
    after: 'もんの むこうの そらは\nちずに かかれて いない。 たのしみだね。' },
  // そらの おうじゃ・しれんの ぬし（体験版の セーブが ない とき）
  oujaFromSave(null),
  ...[0, 1, 2].map((st) => friendDef(DEFAULT_FRIEND_NAME, st)),
];

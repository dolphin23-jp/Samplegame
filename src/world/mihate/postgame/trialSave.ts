/**
 * そらの おうじゃ と しれんの ぬし（docs/v2/STORY.md §5.7 Z3）の 相手を つくる。
 * どれかの スロットに 体験版（ソラツギ）の セーブが あれば、その 主人公の 名前と 手持ち、おさななじみの 名前と
 * えらんだ 最初の 1 匹を よみとる（よむ だけ。体験版の セーブは かえない）。無ければ きまった 名前と 手持ち。
 * えらぶ じゅん: 体験版を クリアした セーブ → 証の 多い セーブ → あたらしく かいた セーブ。
 * ここの 関数は 純粋（テストで ためす）。スロットを よむのは readTrialSave だけ。
 */
import { SPECIES } from '../../../data/species';
import { ITEMS } from '../../../data/items';
import { readSlots, slotUsed, type SaveData } from '../../../save/save';
import { TRAINER_LIST as CH3_TRAINERS } from '../../trainers/ch3';
import { b } from '../../trainers/build';
import type { TrainerDef, TrainerMon } from '../../types';

/** 体験版の クリアの フラグ・最初の 1 匹の 変数（world/story.ts の FLAGS.gameClear・VAR_STARTER） */
const TRIAL_CLEAR = 'game_clear';
const TRIAL_STARTER = 'starter';
/** 体験版の 主人公・おさななじみの はじめの 名前（save.ts の newSave） */
export const DEFAULT_OUJA_NAME = 'ソラ';
export const DEFAULT_FRIEND_NAME = 'カイ';

/** 何年も あとの 強さ（体験版の レベル + 12。82〜90 に おさめる） */
export function oujaLevel(level: number): number {
  return Math.max(82, Math.min(90, Math.round(level) + 12));
}

/** 体験版の セーブを 1 つ えらぶ（無ければ null） */
export function pickTrialSave(saves: readonly (SaveData | null)[]): SaveData | null {
  const list = saves.filter((s): s is SaveData => slotUsed(s) && s.campaign === 'soratsugi');
  if (!list.length) return null;
  const score = (s: SaveData) => [s.flags[TRIAL_CLEAR] ? 1 : 0, s.badges.length, Date.parse(s.savedAt ?? '') || 0];
  return [...list].sort((a, c) => {
    const x = score(a);
    const y = score(c);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  })[0];
}

/** どれかの スロットの 体験版の セーブ（よむ だけ。よめない ときは null） */
export async function readTrialSave(): Promise<SaveData | null> {
  try {
    return pickTrialSave((await readSlots()).map((x) => x.save));
  } catch {
    return null;
  }
}

/** 名前（から・ながすぎる ときは はじめの 名前） */
function nameOr(n: unknown, fallback: string): string {
  return typeof n === 'string' && n.trim() ? [...n.trim()].slice(0, 8).join('') : fallback;
}

/** 体験版の セーブが ない ときの そらの おうじゃ（体験版の 旅の あと。最初の 1 匹は ポンハの なかま） */
export const OUJA_FALLBACK_PARTY: TrainerMon[] = [
  b('kazamidori', 84, 'ようき', 'h2 a126 s126', ['isami_mai', 'hayate_gotoku', 'hayabusa_otoshi', 'nagareboshi_punch'], 'crit_lens', 'super_luck'),
  b('raiun', 84, 'ひかえめ', 'h2 c126 s126', ['ikazuchi_ya', 'ookaze_uzu', 'oonami_zabun', 'soyokaze_march'], 'amaoto_rock', 'drizzle'),
  b('senbazuru', 84, 'おくびょう', 'h2 c126 s126', ['ookaze_uzu', 'tsukiakari_hou', 'fukai_kokyuu', 'hane_tatamu'], 'moss', 'serene_grace'),
  b('unryu', 85, 'いじっぱり', 'h4 a252 s252', ['ten_ni_noboru_mai', 'ryuu_tosshin', 'otenba_rush', 'kirimomi_kuchibashi'], 'endure_sash', 'inner_focus'),
  b('amakakeru', 86, 'いじっぱり', 'h4 a252 s252', ['ten_ni_noboru_mai', 'hayabusa_otoshi', 'hoshifuru_ryuu', 'biribiri_punch'], 'one_band', 'multiscale'),
  b('oobake', 86, 'いじっぱり', 'h252 a252 d4', ['nenne_kona', 'taiboku_otoshi', 'sakatedori', 'dashinuki_attack'], 'full_berry', 'prankster'),
];

const OUJA_TEXT = {
  intro: 'ようこそ、 ミハテの そくずし。\nむかし ここで おうじゃに なった {ouja}だ。',
  lose: '…… ちずを えがく ちから、\nたしかに みせて もらったよ。',
  after: 'また いつでも のぼって おいで。\nそらは どこまでも ひろいから。',
};

/** そらの おうじゃ（TrainerDef。手持ちは 体験版の セーブから。無ければ OUJA_FALLBACK_PARTY） */
export function oujaFromSave(save: SaveData | null): TrainerDef {
  const name = nameOr(save?.name, DEFAULT_OUJA_NAME);
  const party: TrainerMon[] = [];
  for (const m of save?.party ?? []) {
    if (m.egg || !SPECIES[m.species] || party.length >= 6) continue;
    const item = m.item && ITEMS[m.item]?.held ? m.item : undefined;
    party.push({
      species: m.species,
      level: oujaLevel(m.level),
      moves: (m.moves ?? []).map((x) => x.id).filter(Boolean).slice(0, 4),
      ...(item ? { item } : {}),
      ...(m.ability ? { ability: m.ability } : {}),
      ...(m.nature ? { nature: m.nature } : {}),
      ...(m.evs ? { evs: { ...m.evs } } : {}),
    });
  }
  return {
    id: 'mh_pg_ouja', cls: 'そらの おうじゃ', name, sprite: 'sora_ouja', ai: 3, prize: 160,
    party: party.length ? party : OUJA_FALLBACK_PARTY.map((p) => ({ ...p })),
    intro: OUJA_TEXT.intro.replace('{ouja}', name),
    lose: OUJA_TEXT.lose,
    after: OUJA_TEXT.after,
    items: ['drop_max', 'drop_all'], bgm: 'champion_battle',
  };
}

/** おさななじみの 手持ち（体験版の さいごの しょうぶ rival5_a/b/c に +3。最初の 1 匹の えらびかたで かわる） */
export function friendParty(starter: number): TrainerMon[] {
  const k = 'abc'[starter] ?? 'a';
  const base = CH3_TRAINERS.find((t) => t.id === `rival5_${k}`)!;
  return base.party.map((p) => ({ ...p, level: Math.min(90, p.level + 3) }));
}

/** しれんの ぬしに なった おさななじみ（名前と 体験版で 主人公が えらんだ 最初の 1 匹 0〜2） */
export function friendDef(name: string, starter: number): TrainerDef {
  const k = 'abc'[starter] ?? 'a';
  return {
    id: `mh_pg_friend_${k}`, cls: 'しれんの ぬし', name, sprite: 'kai', ai: 3, prize: 140,
    party: friendParty(starter),
    intro: 'いまは おれが ここの しれんの ぬしだ！\nえんりょ なしで いくぞ！',
    lose: '…… まいった！\nミハテの そくずしって すげえな！',
    after: 'あいつ、 いまも てんくうの とうの うえに\nいるぜ。 あいに いって やれよ。',
    items: ['drop_max', 'drop_all'], bgm: 'rival_battle',
  };
}

/** 体験版の セーブから おさななじみを つくる（無ければ カイ・ポンハを えらんだ とき） */
export function friendFromSave(save: SaveData | null): TrainerDef {
  const st = save?.vars?.[TRIAL_STARTER];
  const starter = typeof st === 'number' && st >= 0 && st <= 2 ? st : 0;
  return friendDef(nameOr(save?.rival, DEFAULT_FRIEND_NAME), starter);
}

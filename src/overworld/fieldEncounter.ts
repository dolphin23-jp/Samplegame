/**
 * 野生の モンスターと 出会う（1 歩ごとの 抽選）。草むら・洞窟などの 地面・水の上（なみのり）で 表と 確率が かわる。
 * むしよけ中は 先頭より レベルの ひくい 相手とは 出会わない。のりくらで 乗っていると 草むらでは 0.7 倍。
 * 行に time・weather の ある 表は、いまの 時間帯・天気に あう 行だけで 抽選する（のこらなければ 出会わない）。
 * ミハテの 順番 自由の 区域は 証の 数で レベルが あがる（MapDef.wildLift・world/encounters.ts の liftWild）。
 */
import { battleBgFor, startWildBattle } from '../battle/launch';
import { isFainted } from '../game/monster';
import { aliveCount } from '../game/state';
import { slotsNow, worldEnv } from '../game/weather';
import { encountersAt, liftWild, wildLiftAt } from '../world/encounters';
import { encounterScale } from '../game/ride';
import type { FieldScene } from './field';
import { tileAt } from './map';
import { T } from './tiles';
import { chainEncounter, shinyChance } from '../game/chain';
import { rollWildItem } from '../game/wildItems';
import { SPECIES } from '../data/species';
import { outbreakOn, rollOutbreak, rollTokoharuOutbreak, tokoharuOutbreakOn } from '../world/outbreaks';

export function checkEncounter(s: FieldScene): void {
  const p = s.player;
  // 出現の 範囲（MapDef.zones）の 中なら その 表と 確率
  const here = encountersAt(s.map.def, p.x, p.y, s.game.save.flags);
  const enc = here.encounters;
  if (!enc || aliveCount(s.game.save) === 0) return;
  const t = tileAt(s.map, p.x, p.y);
  let table = null;
  let rate = 0;
  let place: 'grass' | 'cave' | 'water' = 'grass';
  if (s.surfing && enc.water) { table = enc.water; rate = 1 / 12; place = 'water'; }
  else if (t === T.TALL && enc.grass) { table = enc.grass; rate = 1 / 10; }
  else if ((t === T.CAVE || t === T.DIRT || t === T.ASH || t === T.SNOW || t === T.ICE || t === T.RUIN || t === T.PAVE) && enc.cave) { table = enc.cave; rate = 1 / 14; place = 'cave'; }
  const raw = table;
  if (table) table = slotsNow(table, worldEnv());
  if (!raw || !table || !table.length) return;
  // のりくらで 乗っていると 草むらの 出会いは 0.7 倍（game/ride.ts）
  if (Math.random() >= (here.rate ?? rate) * encounterScale({ riding: s.riding, place })) return;
  let roll = Math.random() * table.reduce((sum, e) => sum + e.weight, 0);
  const e = table.find((x) => (roll -= x.weight) < 0) ?? table[0];
  let species = e.species;
  let level = e.min + Math.floor(Math.random() * (e.max - e.min + 1));
  const save = s.game.save;
  const mihate = save.campaign === 'mihate';
  // 大量発生（ミハテの 旅。その 日の マップで 1 種族が 出現の 5 わり。クリア後は トコハルの 裂け目も 抽選）
  if (mihate) {
    const ob = rollOutbreak(outbreakOn(save, s.map.id), place, raw)
      ?? rollTokoharuOutbreak(tokoharuOutbreakOn(save, s.map.id), place);
    if (ob) { species = ob.species; level = ob.level; }
    // 証の 数で レベルを あげる 区域（MapDef.wildLift。大量発生の 種族は 進化させない）
    ({ species, level } = liftWild(species, level, wildLiftAt(s.map.def, save.badges.length), !ob));
  }
  if (s.game.save.repel > 0) {
    const lead = s.game.save.party.find((m) => !isFainted(m));
    if (lead && level < lead.level) return;
  }
  if (s.pendingWild) return;
  s.pendingWild = true;
  // 色ちがいの 連鎖と 持ち物（ミハテの 旅だけ。game/chain.ts・game/wildItems.ts）
  let shiny: number | undefined;
  let item: string | null = null;
  if (mihate) {
    chainEncounter(save, species);
    shiny = shinyChance(save, species);
    item = SPECIES[species] ? rollWildItem(SPECIES[species]) : null;
  }
  void s.runner.run(async () => {
    await startWildBattle(s.game, s, species, level, { place, bg: battleBgFor(s.map.def, place), shinyChance: shiny, item });
    s.encounterGrace = 2;
    s.pendingWild = false;
  });
}

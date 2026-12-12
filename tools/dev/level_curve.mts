/**
 * レベルの伸び方を ためす（バランス調整用）。物語の順に 野生とトレーナーを 倒したとき、
 * 先頭（ぜんぶ自分で倒す）と 控え（がくしゅうのわで 半分）が 各ボスの前で 何レベルか を出す。
 * 4〜6 匹を 入れかえて 戦う ふつうの遊び方は、だいたい「控え」の列に近い。
 *   npx tsx tools/dev/level_curve.mts           （野生は 1 マップ 8 回）
 *   WILD=4 npx tsx tools/dev/level_curve.mts
 */
import { TRAINERS } from '../../src/world/trainers/index';
import { ALL_MAPS } from '../../src/world/maps/index';
import { SPECIES } from '../../src/data/species';
import { expGain, expForLevel, levelForExp } from '../../src/data/growth';
const WILD = Number(process.env.WILD ?? 8);
const maps = Object.fromEntries(ALL_MAPS.map(m => [m.id, m]));
const plan: (string)[] = [
  'W:route1','rival1_a',
  'trial1_1','trial1_2','trial1_3','!leader_hayate',
  'W:route2','route2_1','route2_2','route2_3','route2_4','W:sasayaki_forest','forest_1','forest_2','forest_3','forest_4','forest_5','forest_grunt_1','forest_grunt_2','forest_grunt_3',
  'trial2_1','trial2_2','trial2_3','!leader_hotaru',
  'W:route3','route3_1','route3_2','route3_3','route3_4','route3_5','W:kaneyama_mine','mine_1','mine_4','W:kaneyama_mine_b1','mine_2','mine_3','mine_grunt_1','mine_grunt_2','mine_grunt_3',
  'trial3_1','trial3_2','trial3_3','!leader_tetsuji',
  'W:route4','r4_lass','r4_hiker','r4_boy','r4_bugkid','r4_fisher','r4_ace','!rival2_a','minato_grunt','wh_grunt1','wh_grunt2','!tsumuji1','trial4_1','trial4_2','trial4_3','!leader_raika',
  'W:sea_route5','sr5_swim1','sr5_swim2','sr5_swim3','sr5_sailor','sr5_fisher','shiosai_1','shiosai_2','trial5_1','trial5_2','trial5_3','!leader_nagisa',
  'W:sea_route6','sr6_sailor','sr6_swim1','sr6_swim2','sr6_fisher','sr6_mystic','sr6_ace','homura_hiker','homura_sci','W:volcano_base_1f','base_grunt1','base_grunt2','base_grunt3','base_sci','base_grunt4','!shigure1','trial6_1','trial6_2','trial6_3','!leader_kagari',
  'W:yukimi','yukimi_skier1','yukimi_skier2','yukimi_oldman','yukimi_ace',
  'W:sea_route7','sea7_fisher1','sea7_swim1','sea7_swim3','sea7_sailor','sea7_fisher2','sea7_swim2','sea7_ace','!rival3_a','trial7_1','trial7_2','trial7_3','!leader_miko',
  'W:ruins','ruins_g1','ruins_g2','ruins_g3','ruins_g4','ruins_ace','W:ruins_1f','ruins_g5','ruins_g6','ruins_g7','ruins_g8','!ruins_shigure','ruins_g9','ruins_g10','!ruins_tsumuji','!ruins_yunagi',
  'W:sky_bridge','bridge_1','bridge_2','bridge_3','bridge_4','bridge_5','bridge_6','W:amatsushima','trial8_1','trial8_2','trial8_3','!leader_ryuzen','altar_g1','altar_g2','!altar_yunagi',
  '!rival4_a','!elite_hyoka','!elite_gouki','!elite_yami','!elite_hime','!champion_sorane',
];
let lead = expForLevel('medium_slow', 5), bench = expForLevel('medium_slow', 5);
const L = () => levelForExp('medium_slow', lead), B = () => levelForExp('medium_slow', bench);
let money = 3000;
for (const step of plan) {
  if (step.startsWith('W:')) {
    const e = (maps[step.slice(2)] as any)?.encounters; if (!e) { console.log('no enc', step); continue; }
    const s = e.grass ?? e.cave ?? e.water;
    const W = s.reduce((a:number,x:any)=>a+x.weight,0);
    for (let i = 0; i < WILD; i++) {
      // 期待値: 重みつき平均
      let g = 0, gb = 0;
      for (const x of s) { const lv = Math.round((x.min+x.max)/2); g += x.weight/W*expGain(SPECIES[x.species].expYield, lv, L()); gb += x.weight/W*expGain(SPECIES[x.species].expYield, lv, B(), {share:0.5}); }
      lead += g; bench += gb;
    }
    continue;
  }
  const boss = step.startsWith('!');
  const t = TRAINERS[boss ? step.slice(1) : step];
  if (!t) { console.log('missing', step); continue; }
  const before = L(), bb = B();
  for (const p of t.party) { lead += expGain(SPECIES[p.species].expYield, p.level, L(), {}); bench += expGain(SPECIES[p.species].expYield, p.level, B(), {share:0.5}); }
  const ace = Math.max(...t.party.map(p=>p.level));
  money += ace * (t.prize ?? 40);
  if (boss) console.log(`${t.id.padEnd(18)} ace ${ace}  lead ${before} (${before-ace>=0?'+':''}${before-ace})  bench ${bb} (${bb-ace})  → lead ${L()}  money ${money}`);
}

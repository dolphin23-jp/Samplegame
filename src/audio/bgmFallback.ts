/**
 * 曲が無いときの代わり（戦闘曲は野生戦、それ以外は道路の曲）。
 * audio.ts と、ビルドで作る 地方の 素材の 一覧（world/regions.ts）が使うので、ほかの モジュールを 読みこまない。
 */
export function bgmFallback(id: string): string | null {
  const table: Record<string, string> = {
    trainer_battle: 'wild_battle', leader_battle: 'trainer_battle', rival_battle: 'trainer_battle', villain_battle: 'trainer_battle',
    legend_battle: 'leader_battle', champion_battle: 'leader_battle', final_battle: 'champion_battle',
    town: 'route1', home: 'town', city: 'town', port: 'city', lab: 'home', heal: 'town', trial: 'city', forest: 'route1', route: 'route1',
    route2: 'route', cave: 'route', sea: 'route2', island: 'sea', volcano: 'cave', snow: 'route2', ruins: 'cave', shrine: 'ruins',
    sky: 'route2', tower: 'ruins', villain: 'hq', rival: 'route', ending: 'title', title: 'town', hq: 'cave', gate: 'route',
    shop: 'heal', village: 'town', evolution: 'heal', bridge: 'sky', legend: 'ruins', facility: 'trial',
    // villain は専用曲を作らず、アジトの曲 hq を鳴らす（ヨイヤミ団の したっぱが こちらに気づいたときの曲も hq）
  };
  if (table[id]) return table[id];
  if (id.endsWith('_battle')) return 'wild_battle';
  return id === 'route1' ? null : 'route1';
}

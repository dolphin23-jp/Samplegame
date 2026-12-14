/**
 * 絵の一覧（マップやトレーナーのデータが使ってよい名前）。
 * 絵がまだ無いものは、コードで描いた仮の絵や、既存の絵の色違いで代わりに表示する（art.ts）。
 * ここに名前を足したら、tools/gen/ の生成リストにも足して、絵を作る。
 */

/** 歩くキャラ（32×48 の 12 コマ。public/sprites/field/chars/<name>.png） */
export const NPC_SPRITES = [
  // 主要人物
  'player', 'kai', 'tsukumo', 'mama', 'kai_mama',
  // 試練の主
  'hayate', 'hotaru', 'tetsuji', 'raika', 'nagisa', 'kagari', 'miko', 'ryuzen',
  // 四天と王者
  'e_hyoka', 'e_gouki', 'e_yami', 'e_hime', 'champion',
  // ヨイヤミ団
  'yunagi', 'shigure', 'tsumuji', 'grunt_m', 'grunt_f',
  // 町の人・トレーナー
  'boy', 'girl', 'man', 'woman', 'oldman', 'oldwoman', 'hiker', 'swimmer_m', 'swimmer_f', 'fisher', 'scientist',
  'worker', 'sailor', 'bugkid', 'lass', 'ace_m', 'ace_f', 'shrine', 'nurse', 'clerk', 'guard', 'mystic', 'skier',
  // バトル施設の あるじ
  'mikaze',
  // ミハテ（本編）の 主な 人物（world/mihate/cast.ts の CAST が 使う）
  'mh_player', 'mh_kei', 'mh_nagame', 'mh_hakobe', 'mh_ito', 'mh_abumi', 'mh_kuga', 'mh_fusen', 'mh_nijimi', 'mh_yohaku_m', 'mh_yohaku_f',
  'mh_hishi', 'mh_hani', 'mh_yasuri', 'mh_zarame', 'mh_yumeji', 'mh_otogi', 'mh_touge',
  'mh_bokashi', 'mh_kasure', 'mh_usuzumi', 'mh_tabi', 'mh_koma',
  // 四方守（天測の塔）
  'mh_kochi', 'mh_hizakari', 'mh_irihi', 'mh_hokushin',
  // ミハテの 道の トレーナーの 肩書き（WORLD.md §7.2。歩く 絵と 戦闘の 絵が 同じ 人）
  'mh_apprentice_m', 'mh_apprentice_f', 'mh_merchant', 'mh_miner', 'mh_farmer', 'mh_rider', 'mh_reedcutter',
  'mh_clamdigger', 'mh_starreader', 'mh_glider',
  // 2 かいめ（体験版の 絵を かりて いた 肩書き。しるべの でしは 試練ごとに むれかい・がけのぼり の 絵）
  'mh_climber', 'mh_nomad', 'mh_herder', 'mh_islander', 'mh_apothecary', 'mh_smith', 'mh_flowergirl', 'mh_runner',
  'mh_musician', 'mh_glider_m', 'mh_boatman',
] as const;
export type NpcSprite = (typeof NPC_SPRITES)[number];

/** 戦闘で見せるトレーナーの絵（public/sprites/trainers/<name>.png、高さ 160 前後） */
export const TRAINER_SPRITES = [
  'player_back', 'kai', 'hayate', 'hotaru', 'tetsuji', 'raika', 'nagisa', 'kagari', 'miko', 'ryuzen',
  'e_hyoka', 'e_gouki', 'e_yami', 'e_hime', 'champion', 'yunagi', 'shigure', 'tsumuji', 'grunt_m', 'grunt_f',
  'boy', 'girl', 'hiker', 'swimmer_m', 'swimmer_f', 'fisher', 'scientist', 'worker', 'sailor', 'bugkid', 'lass',
  'ace_m', 'ace_f', 'shrine', 'mystic', 'skier', 'oldman',
  // バトル施設の あるじ
  'mikaze',
  // ミハテ（本編）の 主な 人物
  'mh_player_back', 'mh_kei', 'mh_abumi', 'mh_nijimi', 'mh_hakobe', 'mh_nagame', 'mh_ito', 'mh_yohaku_m', 'mh_yohaku_f', 'mh_kuga',
  'mh_hishi', 'mh_hani', 'mh_yasuri', 'mh_zarame', 'mh_yumeji', 'mh_otogi', 'mh_touge',
  'mh_bokashi', 'mh_kasure', 'mh_usuzumi', 'mh_tabi', 'mh_koma',
  'mh_kochi', 'mh_hizakari', 'mh_irihi', 'mh_hokushin',
  // ミハテの 道の トレーナーの 肩書き（WORLD.md §7.2。歩く 絵と 戦闘の 絵が 同じ 人）
  'mh_apprentice_m', 'mh_apprentice_f', 'mh_merchant', 'mh_miner', 'mh_farmer', 'mh_rider', 'mh_reedcutter',
  'mh_clamdigger', 'mh_starreader', 'mh_glider',
  'mh_climber', 'mh_nomad', 'mh_herder', 'mh_islander', 'mh_apothecary', 'mh_smith', 'mh_flowergirl', 'mh_runner',
  'mh_musician', 'mh_glider_m', 'mh_boatman',
  // クリア後: そらの おうじゃ（体験版の 主人公の 何年も あと）
  'sora_ouja',
] as const;

/** 建物（大きさはタイル数。door はその建物の左上からの扉の位置） */
export const BUILDINGS: Record<string, { w: number; h: number; door: [number, number] }> = {
  house_red: { w: 5, h: 4, door: [2, 3] },
  house_blue: { w: 5, h: 4, door: [2, 3] },
  house_green: { w: 5, h: 4, door: [2, 3] },
  house_yellow: { w: 5, h: 4, door: [2, 3] },
  lab: { w: 7, h: 5, door: [3, 4] },
  heal: { w: 6, h: 5, door: [3, 4] },
  shop: { w: 5, h: 4, door: [2, 3] },
  trial: { w: 8, h: 6, door: [4, 5] },
  city_a: { w: 6, h: 6, door: [3, 5] },
  city_b: { w: 6, h: 6, door: [2, 5] },
  harbor: { w: 8, h: 4, door: [4, 3] },
  lighthouse: { w: 3, h: 7, door: [1, 6] },
  shrine: { w: 6, h: 5, door: [3, 4] },
  cabin: { w: 4, h: 4, door: [2, 3] },
  hut_snow: { w: 5, h: 4, door: [2, 3] },
  tent: { w: 4, h: 3, door: [2, 2] },
  gate: { w: 4, h: 3, door: [2, 2] },
  ruin_gate: { w: 6, h: 5, door: [3, 4] },
  tower: { w: 6, h: 8, door: [3, 7] },
  cave_mouth: { w: 3, h: 3, door: [1, 2] },
  // バトル施設 かざしるべの やかた（かざみの やね・はねの のぼり）
  kazashirube: { w: 8, h: 6, door: [4, 5] },
  // ミハテ ヨツツジの いちば（しまの ぬのの おおやね）
  market: { w: 8, h: 4, door: [4, 3] },
  // ミハテ ソコゾラの いえ（いわを くりぬいた 家。結晶の かざり）
  cave_house_a: { w: 5, h: 5, door: [2, 4] },
  cave_house_b: { w: 5, h: 5, door: [2, 4] },
  // ミハテ ソコゾラの ほしよみの やかた（まるい 星の まど・とおめがね）
  star_hall: { w: 7, h: 6, door: [3, 5] },
  // ミハテ あまのふちの きりぶえの やぐら（木の やぐらに ふえの つつ）と、上の 半分が くずれた あと
  kiribue_tower: { w: 6, h: 8, door: [3, 7] },
  kiribue_tower_broken: { w: 6, h: 8, door: [3, 7] },
  // ミハテ 終章: 旧測図隊の 遠見台（ヨハク団の 本拠）と 天測の塔（絵は tools/pixelize/toomi_buildings.py）
  toomidai: { w: 6, h: 8, door: [3, 7] },
  tensoku_tower: { w: 6, h: 8, door: [3, 7] },
  // ミハテ ノロシの そくずいん ぜんせんじょ（石と 板の 見はりの いえ。みはり台と あいずの はた。絵は tools/pixelize/noroshi_buildings.py）
  survey_post: { w: 6, h: 6, door: [2, 5] },
};

/** 置き物（public/sprites/field/props/<name>.png。無ければ仮の絵） */
export const DECOR = [
  // 屋外
  'barrel', 'firewood', 'stump', 'bush', 'ruin_broken', 'ruin_wall', 'ruin_block', 'crate', 'lamp', 'bench', 'mailbox',
  'flowerbed', 'well', 'boat', 'buoy', 'anchor', 'statue', 'torii', 'lantern', 'snowman', 'cart', 'pickaxe_rack',
  'rune_stone', 'boulder', 'cactus', 'shell', 'fountain', 'sign_board', 'pc_terminal',
  // 本編（ミハテ）の そうげん
  'big_rock', 'standing_stone', 'shirube_stone', 'stone_tablet', 'campfire', 'wagon', 'gate_fence', 'bell_post',
  'lone_tree', 'waterwheel', 'scarecrow', 'haystack',
  // 本編（ミハテ）の しつげん
  'reeds', 'reeds2', 'reed_bed', 'reed_bed2', 'tide_pillar', 'water_gate', 'heron_nest', 'pond_handle', 'greenhouse', 'aobi', 'herb_mud', 'reed_flower',
  'glow_moss', 'drying_rack',
  // 本編（ミハテ）の あかい 谷（ベニガラ）
  'cairn', 'cairn_fallen', 'shirube_base', 'rock_arch', 'red_falls', 'nest', 'raft', 'glow_ore', 'flood', 'rubble',
  'pigment_jar', 'dye_cloth', 'wall_paint',
  // 本編（ミハテ）の 砂の うみ（イサゴ・フイゴ・はりの とけいだい）
  'dune', 'mirage_rock', 'mirage_spring', 'spring_dry', 'sand_lake', 'bone_rock', 'kizamigui', 'iron_sand', 'great_compass',
  'great_compass_ok', 'ring_n', 'ring_e', 'ring_s', 'ring_w', 'buried_door', 'anvil', 'forge', 'awning', 'clock_face', 'clock_hand', 'clock_lever',
  'clock_hour_n', 'clock_hour_e', 'clock_hour_s', 'clock_hour_w', 'clock_min_n', 'clock_min_e', 'clock_min_s', 'clock_min_w', 'sunbeam', 'shadow_strip',
  'pillar_sun', 'sand_drift', 'old_journal', 'lodestone_altar', 'caravan_tent', 'camel_pack',
  // 本編（ミハテ）の 雪の 森（ネユキ・シラカバ）
  'birch', 'ice_gauge', 'ice_hole', 'glow_drift', 'sled', 'snow_lantern', 'ice_hut',
  // 本編（ミハテ）の 地底の 結晶の 町（ソコゾラ）
  'crystal_lamp_off', 'crystal_lamp_on', 'crystal_mirror_a', 'crystal_mirror_b', 'light_spring', 'crystal_door',
  'big_crystal_dim', 'big_crystal', 'star_stone_off', 'star_stone_on', 'fog_crystal', 'crystal_cluster', 'reset_stone',
  'mural', 'sand_pile',
  // 本編（ミハテ）の 雲の 上の 高原（あまのふち・イタダキむら）
  'windsock', 'glider_rack', 'rock_post', 'drift_rock', 'race_flag', 'race_flag_blue', 'fog_horn', 'fog_horn_broken',
  'windmill_small', 'windmill', 'tensoku_far',
  // 本編（ミハテ）の 霧の うみの のろし台の 町（ノロシ）
  'light_road', 'net_rack', 'bollard', 'fog_bell',
  // 本編（ミハテ）の きりの うみ（ミシラズの うみ・ミツケじま・ときの しま）
  'toki_mon', 'kiri_wall', 'phantom_isle', 'isle_mist', 'song_stone', 'mirror_wall', 'ink_drip', 'lamp_buoy', 'wreck',
  'tale_board',
  // 本編（ミハテ）の 終章（トオミじま・ヨハク団の 本拠・天測の塔）
  'yohaku_banner', 'old_telescope', 'survey_tent', 'signal_lantern_off', 'signal_lantern_on', 'iron_shutter', 'sun_basket', 'big_pot',
  'memorial_bell_y', 'memorial_bell_o', 'memorial_bell_p', 'glass_light_y', 'glass_light_o', 'glass_light_p', 'star_chart',
  'astrolabe', 'yohaku_shirube', 'cloud_road',
  // 本編（ミハテ）の クリア後（雲の通い路・空路の門・そらの みなと）
  'cloud_veil', 'sky_gate', 'sky_ship',
  // 屋内
  'bed', 'table', 'chair', 'bookshelf', 'tv', 'plant', 'stove', 'fridge', 'sofa', 'desk', 'pc', 'heal_machine',
  'shelf_goods', 'counter_top', 'rug', 'window', 'clock', 'vase', 'machine', 'cushion', 'kotatsu', 'altar', 'sacred_tree',
] as const;

/** 地面に はりつく 置き物（足もとの y で ならべず、人の 下に 描く） */
export const FLAT_DECOR: ReadonlySet<string> = new Set([
  'sunbeam', 'shadow_strip', 'sand_lake', 'spring_dry', 'iron_sand', 'light_road', 'ink_drip',
  'glass_light_y', 'glass_light_o', 'glass_light_p', 'star_chart', 'cloud_road',
  // MapDef.look.props で さしかえる 絵（のろし台の まど・しょこの じゅうたん）
  'beacon_window', 'vault_rug', 'seal_circle',
]);

/** 戦闘背景（public/sprites/battle/<name>.png。無ければ描いた背景） */
export const BATTLE_BGS = [
  'field', 'forest', 'cave', 'mountain', 'city', 'beach', 'sea', 'volcano', 'snow', 'ruins', 'sky', 'shrine', 'indoor',
  'trial', 'tower', 'night',
  // 本編（ミハテ）の 砂の うみ
  'desert',
  // バトル施設（かざしるべの やかた）
  'facility',
] as const;

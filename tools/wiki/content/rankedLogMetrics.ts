/**
 * 60,000 戦個別対戦ログ（1,200 構築 × AI4+）および PSRO 全世代 12 王者リーグ（2,640 戦）から
 * 機械集計した検証済み実測メトリクス。
 */
export interface PsroChampionRow {
  id: string;
  short: string;
  era: string;
  label: string;
  bootMean: number;
  bootP10: number;
  bootP90: number;
  pGe5: number;
  rrWr: number;
  /** 行が列に勝つ割合（%、同構築は null） */
  vs: (number | null)[];
}

export interface BuildLogMetrics {
  games: number;
  wins: number;
  winTurns: number;
  loseTurns: number;
  members: { sp: string; pickPct: number; leadPct: number; wrPct: number }[];
  topTrios: { lead: string; back: [string, string]; count: number; wr: number }[];
  hardOpp: { sp: string; wr: number; n: number }[];
}

export interface SpeciesSetLogStat {
  ab: string;
  it: string;
  na: string;
  ev: string;
  mv: string[];
  n: number;
  wr: number;
  isBestWr: boolean;
}

export interface SpeciesLogMetrics {
  games: number;
  leadN: number;
  leadWr: number;
  backN: number;
  backWr: number;
  avgTurns: number;
  sets: SpeciesSetLogStat[];
  bestVs: { sp: string; wr: number; n: number }[];
  worstVs: { sp: string; wr: number; n: number }[];
  bestAllies: { sp: string; wr: number; n: number }[];
}

export const PSRO_MAX_EXPLOIT_PCT = 1.3;

export const PSRO_12_MATRIX: readonly PsroChampionRow[] = [
  {
    "id": "w4_e5_oboro_fuyugane_kujira",
    "short": "オボロ冬",
    "era": "W4",
    "label": "[W4-E5] 型破りオボロ×鉄芯フユガネ×シマクジラ×瞑想アケミコ×ヤブサメ",
    "bootMean": 40.5,
    "bootP10": 28,
    "bootP90": 54.3,
    "pGe5": 99.6,
    "rrWr": 60.2,
    "vs": [
      null,
      67.5,
      42.5,
      40,
      32.5,
      60,
      55,
      70,
      80,
      60,
      65,
      90
    ]
  },
  {
    "id": "m0_contrary_sniper",
    "short": "天邪鬼狙",
    "era": "M0/M1",
    "label": "[M0/M1] あまのじゃく二枚看板×スナイパー",
    "bootMean": 14,
    "bootP10": 4,
    "bootP90": 23.9,
    "pGe5": 87.4,
    "rrWr": 53.4,
    "vs": [
      32.5,
      null,
      62.5,
      67.5,
      92.5,
      35,
      70,
      87.5,
      10,
      10,
      45,
      75
    ]
  },
  {
    "id": "w1_prankster_sasorion",
    "short": "悪戯サソ",
    "era": "W1",
    "label": "[W1] 悪戯心ヌエガミ×剣舞サソリオン",
    "bootMean": 13,
    "bootP10": 3.5,
    "bootP90": 21.6,
    "pGe5": 86.2,
    "rrWr": 41.8,
    "vs": [
      57.5,
      37.5,
      null,
      92.5,
      35,
      45,
      10,
      7.5,
      17.5,
      77.5,
      55,
      25
    ]
  },
  {
    "id": "w2_contrary_kumoei",
    "short": "天邪クモ",
    "era": "W2",
    "label": "[W2] あまのじゃく二枚×マジガクモエイ×バクガン",
    "bootMean": 9.8,
    "bootP10": 0.3,
    "bootP90": 20,
    "pGe5": 69.5,
    "rrWr": 61.6,
    "vs": [
      60,
      32.5,
      7.5,
      null,
      87.5,
      60,
      67.5,
      45,
      67.5,
      97.5,
      70,
      82.5
    ]
  },
  {
    "id": "m0_big5_hybrid",
    "short": "新BIG5",
    "era": "M0",
    "label": "[M0] 新BIG5ハイブリッド",
    "bootMean": 7.5,
    "bootP10": 0,
    "bootP90": 17.1,
    "pGe5": 58,
    "rrWr": 50.3,
    "vs": [
      67.5,
      7.5,
      65,
      12.5,
      null,
      23.8,
      75,
      47.5,
      40,
      92.5,
      82.5,
      40
    ]
  },
  {
    "id": "m0_elec_grass",
    "short": "エレキ草",
    "era": "M0",
    "label": "[M0] エレキ×グラス二重フィールド",
    "bootMean": 4.6,
    "bootP10": 0,
    "bootP90": 15.5,
    "pGe5": 30.5,
    "rrWr": 45.1,
    "vs": [
      40,
      65,
      55,
      40,
      76.3,
      null,
      35,
      7.5,
      80,
      17.5,
      42.5,
      37.5
    ]
  },
  {
    "id": "w2_regen_fortress",
    "short": "再生要塞",
    "era": "W2",
    "label": "[W2] 再生力要塞改（シマクジラ×シックイ×ワダツミ×クモエイ×オウゴンキ）",
    "bootMean": 4.4,
    "bootP10": 0,
    "bootP90": 15,
    "pGe5": 30.4,
    "rrWr": 51.6,
    "vs": [
      45,
      30,
      90,
      32.5,
      25,
      65,
      null,
      40,
      37.5,
      92.5,
      75,
      35
    ]
  },
  {
    "id": "w4_e3_contrary_prankster",
    "short": "天邪悪戯",
    "era": "W4",
    "label": "[W4-E3] あまのじゃく二枚×悪戯心ヌエガミ×エンザン×アオガネ",
    "bootMean": 3.7,
    "bootP10": 0,
    "bootP90": 10.5,
    "pGe5": 31,
    "rrWr": 66.6,
    "vs": [
      30,
      12.5,
      92.5,
      55,
      52.5,
      92.5,
      60,
      null,
      77.5,
      85,
      82.5,
      92.5
    ]
  },
  {
    "id": "w3_shinkaiou_fuyugane",
    "short": "龍舞深海",
    "era": "W3",
    "label": "[W3] 龍舞頑丈顎シンカイオウ×鉄芯フユガネ×天測ホシヨミ",
    "bootMean": 2.2,
    "bootP10": 0,
    "bootP90": 8.3,
    "pGe5": 17.3,
    "rrWr": 48,
    "vs": [
      20,
      90,
      82.5,
      32.5,
      60,
      20,
      62.5,
      22.5,
      null,
      35,
      60,
      42.5
    ]
  },
  {
    "id": "w2_mukuro_shidenka",
    "short": "超速ムク",
    "era": "W2",
    "label": "[W2] 超高速ムクロ×シデンカ×瞑想アケミコ×クモエイ",
    "bootMean": 0.3,
    "bootP10": 0,
    "bootP90": 0.1,
    "pGe5": 2.9,
    "rrWr": 34.3,
    "vs": [
      40,
      90,
      22.5,
      2.5,
      7.5,
      82.5,
      7.5,
      15,
      65,
      null,
      35,
      10
    ]
  },
  {
    "id": "w1_akemiko_ougonki",
    "short": "アケオウ",
    "era": "W1",
    "label": "[W1] HB瞑想月光アケミコ×悪巧みオウゴンキ",
    "bootMean": 0,
    "bootP10": 0,
    "bootP90": 0,
    "pGe5": 0.1,
    "rrWr": 37.5,
    "vs": [
      35,
      55,
      45,
      30,
      17.5,
      57.5,
      25,
      17.5,
      40,
      65,
      null,
      25
    ]
  },
  {
    "id": "w1_kumoei_big5",
    "short": "クモBIG5",
    "era": "W1",
    "label": "[W1] マジガクモエイ入り新BIG5改",
    "bootMean": 0,
    "bootP10": 0,
    "bootP90": 0,
    "pGe5": 0,
    "rrWr": 49.5,
    "vs": [
      10,
      25,
      75,
      17.5,
      60,
      62.5,
      65,
      7.5,
      57.5,
      90,
      75,
      null
    ]
  }
];

export const BUILD_LOG_METRICS: Readonly<Record<string, BuildLogMetrics>> = {
  "sample_big5_hybrid": {
    "games": 100,
    "wins": 82,
    "winTurns": 9.6,
    "loseTurns": 12.9,
    "members": [
      {
        "sp": "yabusame",
        "pickPct": 69,
        "leadPct": 22,
        "wrPct": 82.6
      },
      {
        "sp": "aogane",
        "pickPct": 86,
        "leadPct": 48,
        "wrPct": 86
      },
      {
        "sp": "bakugan",
        "pickPct": 50,
        "leadPct": 7,
        "wrPct": 82
      },
      {
        "sp": "kurageno",
        "pickPct": 38,
        "leadPct": 16,
        "wrPct": 84.2
      },
      {
        "sp": "enzan",
        "pickPct": 23,
        "leadPct": 2,
        "wrPct": 69.6
      },
      {
        "sp": "akemiko",
        "pickPct": 34,
        "leadPct": 5,
        "wrPct": 76.5
      }
    ],
    "topTrios": [
      {
        "lead": "aogane",
        "back": [
          "bakugan",
          "yabusame"
        ],
        "count": 15,
        "wr": 93.3
      },
      {
        "lead": "aogane",
        "back": [
          "akemiko",
          "yabusame"
        ],
        "count": 9,
        "wr": 100
      },
      {
        "lead": "yabusame",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 8,
        "wr": 87.5
      }
    ],
    "hardOpp": [
      {
        "sp": "oboromusha",
        "wr": 40,
        "n": 5
      },
      {
        "sp": "sunahayate",
        "wr": 57.1,
        "n": 7
      },
      {
        "sp": "mahoroba",
        "wr": 62.5,
        "n": 8
      }
    ]
  },
  "sample_contrary_sniper": {
    "games": 100,
    "wins": 81,
    "winTurns": 7.9,
    "loseTurns": 9.7,
    "members": [
      {
        "sp": "sakamaki",
        "pickPct": 29,
        "leadPct": 0,
        "wrPct": 72.4
      },
      {
        "sp": "gouriki",
        "pickPct": 54,
        "leadPct": 51,
        "wrPct": 72.2
      },
      {
        "sp": "yabusame",
        "pickPct": 58,
        "leadPct": 10,
        "wrPct": 82.8
      },
      {
        "sp": "kagegatana",
        "pickPct": 25,
        "leadPct": 5,
        "wrPct": 76
      },
      {
        "sp": "kurageno",
        "pickPct": 69,
        "leadPct": 20,
        "wrPct": 87
      },
      {
        "sp": "aogane",
        "pickPct": 65,
        "leadPct": 14,
        "wrPct": 86.2
      }
    ],
    "topTrios": [
      {
        "lead": "gouriki",
        "back": [
          "aogane",
          "kurageno"
        ],
        "count": 15,
        "wr": 86.7
      },
      {
        "lead": "gouriki",
        "back": [
          "kurageno",
          "yabusame"
        ],
        "count": 13,
        "wr": 76.9
      },
      {
        "lead": "kurageno",
        "back": [
          "aogane",
          "yabusame"
        ],
        "count": 10,
        "wr": 100
      }
    ],
    "hardOpp": [
      {
        "sp": "sakamaki",
        "wr": 50,
        "n": 8
      },
      {
        "sp": "gouriki",
        "wr": 50,
        "n": 6
      },
      {
        "sp": "tsuchihime",
        "wr": 60,
        "n": 5
      }
    ]
  },
  "sample_prankster_sasorion": {
    "games": 100,
    "wins": 78,
    "winTurns": 9.5,
    "loseTurns": 10.7,
    "members": [
      {
        "sp": "nuegami",
        "pickPct": 3,
        "leadPct": 3,
        "wrPct": 66.7
      },
      {
        "sp": "sasorion",
        "pickPct": 27,
        "leadPct": 3,
        "wrPct": 70.4
      },
      {
        "sp": "bakugan",
        "pickPct": 77,
        "leadPct": 14,
        "wrPct": 77.9
      },
      {
        "sp": "aogane",
        "pickPct": 87,
        "leadPct": 38,
        "wrPct": 78.2
      },
      {
        "sp": "kurageno",
        "pickPct": 40,
        "leadPct": 29,
        "wrPct": 92.5
      },
      {
        "sp": "yabusame",
        "pickPct": 66,
        "leadPct": 13,
        "wrPct": 72.7
      }
    ],
    "topTrios": [
      {
        "lead": "aogane",
        "back": [
          "bakugan",
          "yabusame"
        ],
        "count": 23,
        "wr": 73.9
      },
      {
        "lead": "yabusame",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 11,
        "wr": 72.7
      },
      {
        "lead": "kurageno",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 8,
        "wr": 100
      }
    ],
    "hardOpp": [
      {
        "sp": "yabusame",
        "wr": 58.3,
        "n": 12
      },
      {
        "sp": "raiun",
        "wr": 60,
        "n": 5
      },
      {
        "sp": "oboromusha",
        "wr": 66.7,
        "n": 9
      }
    ]
  },
  "sample_mstar_oboro_fuyugane": {
    "games": 100,
    "wins": 76,
    "winTurns": 10.1,
    "loseTurns": 12.2,
    "members": [
      {
        "sp": "akemiko",
        "pickPct": 54,
        "leadPct": 23,
        "wrPct": 77.8
      },
      {
        "sp": "bakugan",
        "pickPct": 67,
        "leadPct": 9,
        "wrPct": 71.6
      },
      {
        "sp": "shimakujira",
        "pickPct": 57,
        "leadPct": 31,
        "wrPct": 75.4
      },
      {
        "sp": "fuyugane",
        "pickPct": 29,
        "leadPct": 11,
        "wrPct": 75.9
      },
      {
        "sp": "oboromusha",
        "pickPct": 22,
        "leadPct": 4,
        "wrPct": 72.7
      },
      {
        "sp": "yabusame",
        "pickPct": 71,
        "leadPct": 22,
        "wrPct": 80.3
      }
    ],
    "topTrios": [
      {
        "lead": "akemiko",
        "back": [
          "bakugan",
          "yabusame"
        ],
        "count": 11,
        "wr": 81.8
      },
      {
        "lead": "shimakujira",
        "back": [
          "akemiko",
          "bakugan"
        ],
        "count": 9,
        "wr": 66.7
      },
      {
        "lead": "yabusame",
        "back": [
          "bakugan",
          "shimakujira"
        ],
        "count": 9,
        "wr": 55.6
      }
    ],
    "hardOpp": [
      {
        "sp": "bakugan",
        "wr": 37.5,
        "n": 8
      },
      {
        "sp": "gokousou",
        "wr": 42.9,
        "n": 7
      },
      {
        "sp": "gurenou",
        "wr": 50,
        "n": 6
      }
    ]
  },
  "sample_electric_grass_surge": {
    "games": 100,
    "wins": 77,
    "winTurns": 12.1,
    "loseTurns": 12.3,
    "members": [
      {
        "sp": "shidenka",
        "pickPct": 31,
        "leadPct": 5,
        "wrPct": 71
      },
      {
        "sp": "aogane",
        "pickPct": 81,
        "leadPct": 35,
        "wrPct": 77.8
      },
      {
        "sp": "himeikazuchi",
        "pickPct": 28,
        "leadPct": 25,
        "wrPct": 71.4
      },
      {
        "sp": "kurageno",
        "pickPct": 48,
        "leadPct": 24,
        "wrPct": 83.3
      },
      {
        "sp": "akemiko",
        "pickPct": 57,
        "leadPct": 4,
        "wrPct": 75.4
      },
      {
        "sp": "enzan",
        "pickPct": 55,
        "leadPct": 7,
        "wrPct": 78.2
      }
    ],
    "topTrios": [
      {
        "lead": "himeikazuchi",
        "back": [
          "akemiko",
          "aogane"
        ],
        "count": 13,
        "wr": 76.9
      },
      {
        "lead": "kurageno",
        "back": [
          "aogane",
          "enzan"
        ],
        "count": 11,
        "wr": 90.9
      },
      {
        "lead": "aogane",
        "back": [
          "akemiko",
          "kurageno"
        ],
        "count": 8,
        "wr": 87.5
      }
    ],
    "hardOpp": [
      {
        "sp": "akemiko",
        "wr": 42.9,
        "n": 7
      },
      {
        "sp": "kagurabi",
        "wr": 53.8,
        "n": 13
      },
      {
        "sp": "oboromusha",
        "wr": 63.6,
        "n": 11
      }
    ]
  },
  "sample_modern_stall": {
    "games": 100,
    "wins": 74,
    "winTurns": 11.1,
    "loseTurns": 13.5,
    "members": [
      {
        "sp": "shimakujira",
        "pickPct": 93,
        "leadPct": 48,
        "wrPct": 77.4
      },
      {
        "sp": "shikkui",
        "pickPct": 4,
        "leadPct": 2,
        "wrPct": 100
      },
      {
        "sp": "wadatsumi",
        "pickPct": 5,
        "leadPct": 2,
        "wrPct": 20
      },
      {
        "sp": "kumoei",
        "pickPct": 47,
        "leadPct": 19,
        "wrPct": 68.1
      },
      {
        "sp": "ougonki",
        "pickPct": 52,
        "leadPct": 13,
        "wrPct": 76.9
      },
      {
        "sp": "bakugan",
        "pickPct": 99,
        "leadPct": 16,
        "wrPct": 73.7
      }
    ],
    "topTrios": [
      {
        "lead": "shimakujira",
        "back": [
          "bakugan",
          "ougonki"
        ],
        "count": 27,
        "wr": 85.2
      },
      {
        "lead": "kumoei",
        "back": [
          "bakugan",
          "shimakujira"
        ],
        "count": 18,
        "wr": 77.8
      },
      {
        "lead": "shimakujira",
        "back": [
          "bakugan",
          "kumoei"
        ],
        "count": 18,
        "wr": 77.8
      }
    ],
    "hardOpp": [
      {
        "sp": "hoshiyomi",
        "wr": 16.7,
        "n": 6
      },
      {
        "sp": "tsuchihime",
        "wr": 40,
        "n": 5
      },
      {
        "sp": "gurenou",
        "wr": 42.9,
        "n": 7
      }
    ]
  },
  "sample_contrary_kumoei": {
    "games": 100,
    "wins": 73,
    "winTurns": 8.6,
    "loseTurns": 9,
    "members": [
      {
        "sp": "sakamaki",
        "pickPct": 50,
        "leadPct": 1,
        "wrPct": 74
      },
      {
        "sp": "gouriki",
        "pickPct": 42,
        "leadPct": 35,
        "wrPct": 64.3
      },
      {
        "sp": "kumoei",
        "pickPct": 21,
        "leadPct": 4,
        "wrPct": 71.4
      },
      {
        "sp": "bakugan",
        "pickPct": 79,
        "leadPct": 14,
        "wrPct": 74.7
      },
      {
        "sp": "kurageno",
        "pickPct": 44,
        "leadPct": 20,
        "wrPct": 70.5
      },
      {
        "sp": "aogane",
        "pickPct": 64,
        "leadPct": 26,
        "wrPct": 78.1
      }
    ],
    "topTrios": [
      {
        "lead": "aogane",
        "back": [
          "bakugan",
          "sakamaki"
        ],
        "count": 15,
        "wr": 93.3
      },
      {
        "lead": "gouriki",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 13,
        "wr": 76.9
      },
      {
        "lead": "bakugan",
        "back": [
          "aogane",
          "sakamaki"
        ],
        "count": 10,
        "wr": 60
      }
    ],
    "hardOpp": [
      {
        "sp": "akemiko",
        "wr": 50,
        "n": 10
      },
      {
        "sp": "yabusame",
        "wr": 52.9,
        "n": 17
      },
      {
        "sp": "oboromusha",
        "wr": 55.6,
        "n": 9
      }
    ]
  },
  "sample_contrary_prankster": {
    "games": 100,
    "wins": 73,
    "winTurns": 8.6,
    "loseTurns": 9.1,
    "members": [
      {
        "sp": "sakamaki",
        "pickPct": 77,
        "leadPct": 5,
        "wrPct": 72.7
      },
      {
        "sp": "gouriki",
        "pickPct": 39,
        "leadPct": 33,
        "wrPct": 74.4
      },
      {
        "sp": "bakugan",
        "pickPct": 59,
        "leadPct": 4,
        "wrPct": 78
      },
      {
        "sp": "enzan",
        "pickPct": 35,
        "leadPct": 6,
        "wrPct": 62.9
      },
      {
        "sp": "nuegami",
        "pickPct": 3,
        "leadPct": 3,
        "wrPct": 33.3
      },
      {
        "sp": "aogane",
        "pickPct": 87,
        "leadPct": 49,
        "wrPct": 74.7
      }
    ],
    "topTrios": [
      {
        "lead": "aogane",
        "back": [
          "bakugan",
          "sakamaki"
        ],
        "count": 31,
        "wr": 80.6
      },
      {
        "lead": "aogane",
        "back": [
          "enzan",
          "sakamaki"
        ],
        "count": 13,
        "wr": 69.2
      },
      {
        "lead": "gouriki",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 11,
        "wr": 100
      }
    ],
    "hardOpp": [
      {
        "sp": "ougonki",
        "wr": 33.3,
        "n": 6
      },
      {
        "sp": "tsundora",
        "wr": 40,
        "n": 5
      },
      {
        "sp": "oboromusha",
        "wr": 50,
        "n": 8
      }
    ]
  },
  "sample_kumoei_big5": {
    "games": 100,
    "wins": 70,
    "winTurns": 9.3,
    "loseTurns": 10,
    "members": [
      {
        "sp": "yabusame",
        "pickPct": 59,
        "leadPct": 25,
        "wrPct": 72.9
      },
      {
        "sp": "aogane",
        "pickPct": 82,
        "leadPct": 46,
        "wrPct": 73.2
      },
      {
        "sp": "bakugan",
        "pickPct": 54,
        "leadPct": 5,
        "wrPct": 70.4
      },
      {
        "sp": "kurageno",
        "pickPct": 31,
        "leadPct": 13,
        "wrPct": 61.3
      },
      {
        "sp": "enzan",
        "pickPct": 37,
        "leadPct": 10,
        "wrPct": 70.3
      },
      {
        "sp": "kumoei",
        "pickPct": 37,
        "leadPct": 1,
        "wrPct": 64.9
      }
    ],
    "topTrios": [
      {
        "lead": "aogane",
        "back": [
          "bakugan",
          "yabusame"
        ],
        "count": 15,
        "wr": 86.7
      },
      {
        "lead": "aogane",
        "back": [
          "enzan",
          "kumoei"
        ],
        "count": 11,
        "wr": 72.7
      },
      {
        "lead": "yabusame",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 9,
        "wr": 100
      }
    ],
    "hardOpp": [
      {
        "sp": "sakamaki",
        "wr": 28.6,
        "n": 7
      },
      {
        "sp": "mahoroba",
        "wr": 37.5,
        "n": 8
      },
      {
        "sp": "nuegami",
        "wr": 40,
        "n": 5
      }
    ]
  },
  "sample_shinkaiou_fuyugane": {
    "games": 100,
    "wins": 68,
    "winTurns": 9.2,
    "loseTurns": 11.1,
    "members": [
      {
        "sp": "shinkaiou",
        "pickPct": 34,
        "leadPct": 15,
        "wrPct": 67.6
      },
      {
        "sp": "fuyugane",
        "pickPct": 31,
        "leadPct": 12,
        "wrPct": 71
      },
      {
        "sp": "hoshiyomi",
        "pickPct": 32,
        "leadPct": 16,
        "wrPct": 59.4
      },
      {
        "sp": "akemiko",
        "pickPct": 57,
        "leadPct": 14,
        "wrPct": 66.7
      },
      {
        "sp": "aogane",
        "pickPct": 81,
        "leadPct": 40,
        "wrPct": 70.4
      },
      {
        "sp": "bakugan",
        "pickPct": 65,
        "leadPct": 3,
        "wrPct": 69.2
      }
    ],
    "topTrios": [
      {
        "lead": "shinkaiou",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 8,
        "wr": 75
      },
      {
        "lead": "akemiko",
        "back": [
          "aogane",
          "bakugan"
        ],
        "count": 8,
        "wr": 50
      },
      {
        "lead": "aogane",
        "back": [
          "akemiko",
          "bakugan"
        ],
        "count": 7,
        "wr": 71.4
      }
    ],
    "hardOpp": [
      {
        "sp": "gouriki",
        "wr": 33.3,
        "n": 9
      },
      {
        "sp": "gokousou",
        "wr": 33.3,
        "n": 6
      },
      {
        "sp": "kurageno",
        "wr": 44.4,
        "n": 9
      }
    ]
  },
  "sample_psychic_mahoroba": {
    "games": 100,
    "wins": 58,
    "winTurns": 9.6,
    "loseTurns": 11.1,
    "members": [
      {
        "sp": "mahoroba",
        "pickPct": 77,
        "leadPct": 27,
        "wrPct": 61
      },
      {
        "sp": "hoshiyomi",
        "pickPct": 30,
        "leadPct": 18,
        "wrPct": 56.7
      },
      {
        "sp": "oboromusha",
        "pickPct": 55,
        "leadPct": 14,
        "wrPct": 58.2
      },
      {
        "sp": "akemiko",
        "pickPct": 45,
        "leadPct": 12,
        "wrPct": 51.1
      },
      {
        "sp": "gurenou",
        "pickPct": 51,
        "leadPct": 21,
        "wrPct": 47.1
      },
      {
        "sp": "bakugan",
        "pickPct": 42,
        "leadPct": 8,
        "wrPct": 73.8
      }
    ],
    "topTrios": [
      {
        "lead": "gurenou",
        "back": [
          "akemiko",
          "mahoroba"
        ],
        "count": 10,
        "wr": 40
      },
      {
        "lead": "mahoroba",
        "back": [
          "bakugan",
          "oboromusha"
        ],
        "count": 9,
        "wr": 77.8
      },
      {
        "lead": "bakugan",
        "back": [
          "mahoroba",
          "oboromusha"
        ],
        "count": 8,
        "wr": 87.5
      }
    ],
    "hardOpp": [
      {
        "sp": "aogane",
        "wr": 14.3,
        "n": 7
      },
      {
        "sp": "bakugan",
        "wr": 37.5,
        "n": 8
      },
      {
        "sp": "shimakujira",
        "wr": 40,
        "n": 15
      }
    ]
  },
  "sample_skilllink_smash": {
    "games": 100,
    "wins": 61,
    "winTurns": 7.4,
    "loseTurns": 7.1,
    "members": [
      {
        "sp": "hozumi",
        "pickPct": 42,
        "leadPct": 41,
        "wrPct": 66.7
      },
      {
        "sp": "renbuki",
        "pickPct": 56,
        "leadPct": 1,
        "wrPct": 57.1
      },
      {
        "sp": "sazaeki",
        "pickPct": 79,
        "leadPct": 16,
        "wrPct": 60.8
      },
      {
        "sp": "nobusuma",
        "pickPct": 53,
        "leadPct": 16,
        "wrPct": 54.7
      },
      {
        "sp": "yabusame",
        "pickPct": 55,
        "leadPct": 23,
        "wrPct": 65.5
      },
      {
        "sp": "gouriki",
        "pickPct": 15,
        "leadPct": 3,
        "wrPct": 66.7
      }
    ],
    "topTrios": [
      {
        "lead": "hozumi",
        "back": [
          "renbuki",
          "sazaeki"
        ],
        "count": 13,
        "wr": 69.2
      },
      {
        "lead": "yabusame",
        "back": [
          "renbuki",
          "sazaeki"
        ],
        "count": 11,
        "wr": 72.7
      },
      {
        "lead": "hozumi",
        "back": [
          "nobusuma",
          "renbuki"
        ],
        "count": 9,
        "wr": 66.7
      }
    ],
    "hardOpp": [
      {
        "sp": "renbuki",
        "wr": 14.3,
        "n": 7
      },
      {
        "sp": "mahoroba",
        "wr": 16.7,
        "n": 6
      },
      {
        "sp": "sakamaki",
        "wr": 25,
        "n": 12
      }
    ]
  }
};

export const SPECIES_LOG_METRICS: Readonly<Record<string, SpeciesLogMetrics>> = {
  "aogane": {
    "games": 15181,
    "leadN": 7750,
    "leadWr": 59.5,
    "backN": 7431,
    "backWr": 56.9,
    "avgTurns": 10.7,
    "sets": [
      {
        "ab": "grassy_surge",
        "it": "one_band",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "wakaba_slash",
          "taiboku_otoshi",
          "kanazuchi_uchi",
          "hirahira_gaeri"
        ],
        "n": 4866,
        "wr": 59.6,
        "isBestWr": false
      },
      {
        "ab": "grassy_surge",
        "it": "battle_vest",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "wakaba_slash",
          "kanazuchi_uchi",
          "mochimono_otoshi",
          "hirahira_gaeri"
        ],
        "n": 1710,
        "wr": 58.4,
        "isBestWr": false
      },
      {
        "ab": "grassy_surge",
        "it": "heavy_boots",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "wakaba_slash",
          "taiboku_otoshi",
          "kanazuchi_uchi",
          "hirahira_gaeri"
        ],
        "n": 1687,
        "wr": 58.3,
        "isBestWr": false
      },
      {
        "ab": "grassy_surge",
        "it": "super_belt",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "wakaba_slash",
          "taiboku_otoshi",
          "kanazuchi_uchi",
          "hirahira_gaeri"
        ],
        "n": 1656,
        "wr": 61.2,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "narukamo",
        "wr": 81.1,
        "n": 275
      },
      {
        "sp": "hauchiwa",
        "wr": 78.3,
        "n": 152
      },
      {
        "sp": "kuwamogu",
        "wr": 78,
        "n": 159
      }
    ],
    "worstVs": [
      {
        "sp": "akemiko",
        "wr": 41.7,
        "n": 1135
      },
      {
        "sp": "sakamaki",
        "wr": 43.1,
        "n": 717
      },
      {
        "sp": "bakugan",
        "wr": 43.2,
        "n": 1308
      }
    ],
    "bestAllies": [
      {
        "sp": "bakugan",
        "wr": 70,
        "n": 1832
      },
      {
        "sp": "kurageno",
        "wr": 68.5,
        "n": 1134
      },
      {
        "sp": "akemiko",
        "wr": 66.7,
        "n": 2175
      }
    ]
  },
  "shimakujira": {
    "games": 14033,
    "leadN": 3718,
    "leadWr": 63.8,
    "backN": 10315,
    "backWr": 59.7,
    "avgTurns": 13.4,
    "sets": [
      {
        "ab": "regenerator",
        "it": "battle_vest",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "suiryuu_hou",
          "kusabana_arashi",
          "reiki_beam",
          "kururin_turn"
        ],
        "n": 3638,
        "wr": 62.4,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "moss",
        "na": "おだやか",
        "ev": "HD",
        "mv": [
          "kusabana_arashi",
          "uminari_ikari",
          "kururin_turn",
          "hitoyasumi"
        ],
        "n": 3290,
        "wr": 60,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "spike_helmet",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "nenne_kona",
          "kururin_turn",
          "suiryuu_hou",
          "kusabana_arashi"
        ],
        "n": 2291,
        "wr": 63.1,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "moss",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "nenne_kona",
          "oonami_zabun",
          "kusabana_arashi",
          "kururin_turn"
        ],
        "n": 627,
        "wr": 65.6,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "tamategame",
        "wr": 79.7,
        "n": 195
      },
      {
        "sp": "banjaku",
        "wr": 78.3,
        "n": 120
      },
      {
        "sp": "kokeyama",
        "wr": 77.9,
        "n": 174
      }
    ],
    "worstVs": [
      {
        "sp": "sakamaki",
        "wr": 45.8,
        "n": 613
      },
      {
        "sp": "shidenka",
        "wr": 46.2,
        "n": 224
      },
      {
        "sp": "yomiakari_mihate",
        "wr": 47.7,
        "n": 217
      }
    ],
    "bestAllies": [
      {
        "sp": "bakugan",
        "wr": 70,
        "n": 1520
      },
      {
        "sp": "gouriki",
        "wr": 68,
        "n": 348
      },
      {
        "sp": "akemiko",
        "wr": 67.7,
        "n": 1203
      }
    ]
  },
  "himeikazuchi": {
    "games": 13049,
    "leadN": 4635,
    "leadWr": 50.1,
    "backN": 8414,
    "backWr": 48.4,
    "avgTurns": 10.1,
    "sets": [
      {
        "ab": "volt_absorb",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "ikazuchi_ya",
          "tsukiakari_hou",
          "reiki_beam",
          "komorebi_dama"
        ],
        "n": 1773,
        "wr": 48.8,
        "isBestWr": false
      },
      {
        "ab": "volt_absorb",
        "it": "power_orb",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "ooikazuchi",
          "tsukiakari_hou",
          "reiki_beam",
          "inazuma_gaeri"
        ],
        "n": 1708,
        "wr": 46.8,
        "isBestWr": false
      },
      {
        "ab": "volt_absorb",
        "it": "super_belt",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "ikazuchi_ya",
          "tsukiakari_hou",
          "reiki_beam",
          "komorebi_dama"
        ],
        "n": 1156,
        "wr": 47.2,
        "isBestWr": false
      },
      {
        "ab": "volt_absorb",
        "it": "battle_vest",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "ikazuchi_ya",
          "tsukiakari_hou",
          "reiki_beam",
          "inazuma_gaeri"
        ],
        "n": 993,
        "wr": 58,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "akitsuyu",
        "wr": 63.6,
        "n": 176
      },
      {
        "sp": "kohakuou",
        "wr": 63.1,
        "n": 198
      },
      {
        "sp": "harukaze",
        "wr": 62.8,
        "n": 180
      }
    ],
    "worstVs": [
      {
        "sp": "shimakujira",
        "wr": 34.1,
        "n": 1262
      },
      {
        "sp": "yomiakari_mihate",
        "wr": 34.4,
        "n": 122
      },
      {
        "sp": "aogane",
        "wr": 35,
        "n": 1423
      }
    ],
    "bestAllies": [
      {
        "sp": "akemiko",
        "wr": 63.3,
        "n": 166
      },
      {
        "sp": "kurageno",
        "wr": 59.4,
        "n": 832
      },
      {
        "sp": "shimakujira",
        "wr": 59.1,
        "n": 1602
      }
    ]
  },
  "sunahayate": {
    "games": 11013,
    "leadN": 3300,
    "leadWr": 52.4,
    "backN": 7713,
    "backWr": 50.3,
    "avgTurns": 11,
    "sets": [
      {
        "ab": "multiscale",
        "it": "one_band",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "ooyure",
          "hayabusa_otoshi",
          "togari_iwa",
          "hayate_gotoku"
        ],
        "n": 1485,
        "wr": 54.4,
        "isBestWr": false
      },
      {
        "ab": "multiscale",
        "it": "clear_amulet",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "migawari_ningyou",
          "ten_ni_noboru_mai",
          "ooyure",
          "hayate_gotoku"
        ],
        "n": 818,
        "wr": 47.2,
        "isBestWr": false
      },
      {
        "ab": "multiscale",
        "it": "resist_ice",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "ten_ni_noboru_mai",
          "ooyure",
          "hayabusa_otoshi",
          "hayate_gotoku"
        ],
        "n": 802,
        "wr": 60.7,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "haniwaou",
        "wr": 63.4,
        "n": 175
      },
      {
        "sp": "akitsuyu",
        "wr": 62.4,
        "n": 221
      },
      {
        "sp": "kagariga",
        "wr": 62.4,
        "n": 266
      }
    ],
    "worstVs": [
      {
        "sp": "kurageno",
        "wr": 34,
        "n": 965
      },
      {
        "sp": "bakugan",
        "wr": 35.2,
        "n": 969
      },
      {
        "sp": "kumoei",
        "wr": 38.4,
        "n": 245
      }
    ],
    "bestAllies": [
      {
        "sp": "akemiko",
        "wr": 65.3,
        "n": 262
      },
      {
        "sp": "gurenou",
        "wr": 62.6,
        "n": 254
      },
      {
        "sp": "sakamaki",
        "wr": 62.4,
        "n": 237
      }
    ]
  },
  "kagurabi": {
    "games": 10830,
    "leadN": 1992,
    "leadWr": 52.6,
    "backN": 8838,
    "backWr": 51.6,
    "avgTurns": 10.2,
    "sets": [
      {
        "ab": "magic_guard",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hisohiso_sakusen",
          "obake_dama",
          "tsukiakari_hou",
          "homura_ibuki"
        ],
        "n": 1847,
        "wr": 53.2,
        "isBestWr": false
      },
      {
        "ab": "competitive",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "obake_dama",
          "tsukiakari_hou",
          "shakunetsu_hou",
          "kokoro_oonami"
        ],
        "n": 1651,
        "wr": 48,
        "isBestWr": false
      },
      {
        "ab": "magic_guard",
        "it": "power_orb",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hisohiso_sakusen",
          "obake_dama",
          "tsukiakari_hou",
          "homura_ibuki"
        ],
        "n": 1105,
        "wr": 52.6,
        "isBestWr": false
      },
      {
        "ab": "magic_guard",
        "it": "battle_vest",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "obake_dama",
          "tsukiakari_hou",
          "shakunetsu_hou",
          "kokoro_oonami"
        ],
        "n": 557,
        "wr": 60.1,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "akitsuyu",
        "wr": 70.2,
        "n": 171
      },
      {
        "sp": "kageegitsune",
        "wr": 67.1,
        "n": 143
      },
      {
        "sp": "ryuuken",
        "wr": 64.4,
        "n": 539
      }
    ],
    "worstVs": [
      {
        "sp": "bakugan",
        "wr": 35.4,
        "n": 765
      },
      {
        "sp": "shimakujira",
        "wr": 36.3,
        "n": 1183
      },
      {
        "sp": "akemiko",
        "wr": 36.5,
        "n": 712
      }
    ],
    "bestAllies": [
      {
        "sp": "tamahanabi",
        "wr": 65.3,
        "n": 167
      },
      {
        "sp": "bakugan",
        "wr": 63.4,
        "n": 187
      },
      {
        "sp": "akemiko",
        "wr": 63.2,
        "n": 201
      }
    ]
  },
  "oboromusha": {
    "games": 10778,
    "leadN": 1018,
    "leadWr": 54.6,
    "backN": 9760,
    "backWr": 52.2,
    "avgTurns": 9.7,
    "sets": [
      {
        "ab": "mold_breaker",
        "it": "endure_sash",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "zenryoku_randa",
          "urameshi_konbou",
          "shinobiyori",
          "mochimono_otoshi"
        ],
        "n": 2750,
        "wr": 55.1,
        "isBestWr": false
      },
      {
        "ab": "mold_breaker",
        "it": "one_band",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "zenryoku_randa",
          "urameshi_konbou",
          "uraomote_giri",
          "shinobiyori"
        ],
        "n": 1587,
        "wr": 52.5,
        "isBestWr": false
      },
      {
        "ab": "justified",
        "it": "one_scarf",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "zenryoku_randa",
          "urameshi_konbou",
          "mochimono_otoshi",
          "tetsukabuto_zutsuki"
        ],
        "n": 1440,
        "wr": 47.9,
        "isBestWr": false
      },
      {
        "ab": "mold_breaker",
        "it": "power_orb",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "zenryoku_randa",
          "urameshi_konbou",
          "shinobiyori",
          "isami_mai"
        ],
        "n": 560,
        "wr": 56.5,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "suiryuu",
        "wr": 68.9,
        "n": 122
      },
      {
        "sp": "sakigake",
        "wr": 67.9,
        "n": 140
      },
      {
        "sp": "kamakuran_mihate",
        "wr": 67.1,
        "n": 213
      }
    ],
    "worstVs": [
      {
        "sp": "shikkui",
        "wr": 36,
        "n": 171
      },
      {
        "sp": "shidenka",
        "wr": 36.3,
        "n": 303
      },
      {
        "sp": "shimakujira",
        "wr": 37.5,
        "n": 1089
      }
    ],
    "bestAllies": [
      {
        "sp": "shimakujira",
        "wr": 64.2,
        "n": 1272
      },
      {
        "sp": "akemiko",
        "wr": 62.8,
        "n": 1141
      },
      {
        "sp": "nuegami",
        "wr": 61.4,
        "n": 508
      }
    ]
  },
  "bakugan": {
    "games": 10632,
    "leadN": 1686,
    "leadWr": 63.7,
    "backN": 8946,
    "backWr": 60.8,
    "avgTurns": 10.5,
    "sets": [
      {
        "ab": "solid_rock",
        "it": "weakness_policy",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "isami_mai",
          "gake_kuzushi",
          "yakeishi_nage",
          "ishitsubute_gatling"
        ],
        "n": 3118,
        "wr": 66.4,
        "isBestWr": true
      },
      {
        "ab": "earth_eater",
        "it": "resist_fighting",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "isami_mai",
          "gake_kuzushi",
          "hidaruma_tackle",
          "ishitsubute_gatling"
        ],
        "n": 2576,
        "wr": 58.1,
        "isBestWr": false
      },
      {
        "ab": "solid_rock",
        "it": "power_orb",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "isami_mai",
          "gake_kuzushi",
          "hidaruma_tackle",
          "ishitsubute_gatling"
        ],
        "n": 1852,
        "wr": 59.9,
        "isBestWr": false
      }
    ],
    "bestVs": [
      {
        "sp": "kagariga",
        "wr": 84.2,
        "n": 221
      },
      {
        "sp": "toudaimori",
        "wr": 78,
        "n": 177
      },
      {
        "sp": "kamakuran_mihate",
        "wr": 77.3,
        "n": 211
      }
    ],
    "worstVs": [
      {
        "sp": "ryuugane",
        "wr": 40,
        "n": 145
      },
      {
        "sp": "gouriki",
        "wr": 44,
        "n": 402
      },
      {
        "sp": "shimakujira",
        "wr": 48.1,
        "n": 1638
      }
    ],
    "bestAllies": [
      {
        "sp": "gouriki",
        "wr": 72.2,
        "n": 187
      },
      {
        "sp": "shimakujira",
        "wr": 70,
        "n": 1520
      },
      {
        "sp": "aogane",
        "wr": 70,
        "n": 1832
      }
    ]
  },
  "yabusame": {
    "games": 10058,
    "leadN": 2885,
    "leadWr": 58.6,
    "backN": 7173,
    "backWr": 52.7,
    "avgTurns": 9.6,
    "sets": [
      {
        "ab": "sniper",
        "it": "crit_lens",
        "na": "ひかえめ",
        "ev": "CS",
        "mv": [
          "hoshifuru_ryuu",
          "hibikiwataru_koe",
          "itten_nerai",
          "inazuma_gaeri"
        ],
        "n": 2882,
        "wr": 49.1,
        "isBestWr": false
      },
      {
        "ab": "sniper",
        "it": "one_scarf",
        "na": "ひかえめ",
        "ev": "CS",
        "mv": [
          "hoshifuru_ryuu",
          "itten_nerai",
          "shizuku_uchi",
          "inazuma_gaeri"
        ],
        "n": 2177,
        "wr": 63.6,
        "isBestWr": true
      },
      {
        "ab": "sniper",
        "it": "one_glasses",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "itten_nerai",
          "hoshifuru_ryuu",
          "reiki_beam",
          "kururin_turn"
        ],
        "n": 1253,
        "wr": 52.4,
        "isBestWr": false
      }
    ],
    "bestVs": [
      {
        "sp": "kamakuran_mihate",
        "wr": 71.8,
        "n": 341
      },
      {
        "sp": "kagariga",
        "wr": 71.7,
        "n": 152
      },
      {
        "sp": "enryuu",
        "wr": 69.7,
        "n": 122
      }
    ],
    "worstVs": [
      {
        "sp": "shimakujira",
        "wr": 35.9,
        "n": 1038
      },
      {
        "sp": "sakamaki",
        "wr": 38.9,
        "n": 870
      },
      {
        "sp": "aogane",
        "wr": 39.6,
        "n": 1126
      }
    ],
    "bestAllies": [
      {
        "sp": "kurageno",
        "wr": 67.1,
        "n": 644
      },
      {
        "sp": "shimakujira",
        "wr": 66.8,
        "n": 761
      },
      {
        "sp": "bakugan",
        "wr": 63.6,
        "n": 1657
      }
    ]
  },
  "kurageno": {
    "games": 9360,
    "leadN": 4760,
    "leadWr": 59.2,
    "backN": 4600,
    "backWr": 60.3,
    "avgTurns": 11.8,
    "sets": [
      {
        "ab": "levitate",
        "it": "wide_lens",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "hitoyasumi",
          "suiryuu_hou",
          "doku_dango",
          "gacchiri_guard"
        ],
        "n": 1848,
        "wr": 56.2,
        "isBestWr": false
      },
      {
        "ab": "levitate",
        "it": "weakness_policy",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "nebaneba_ami",
          "yuki_ooarashi",
          "oonami_zabun",
          "shizuku_uchi"
        ],
        "n": 1669,
        "wr": 57.1,
        "isBestWr": false
      },
      {
        "ab": "levitate",
        "it": "one_glasses",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "moudoku_shio",
          "suiryuu_hou",
          "doku_dango",
          "reiki_beam"
        ],
        "n": 1504,
        "wr": 56.8,
        "isBestWr": false
      },
      {
        "ab": "levitate",
        "it": "spike_helmet",
        "na": "おだやか",
        "ev": "HD",
        "mv": [
          "moudoku_shio",
          "doku_dango",
          "hitoyasumi",
          "shizuku_uchi"
        ],
        "n": 1053,
        "wr": 72.3,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "kagariga",
        "wr": 76.6,
        "n": 197
      },
      {
        "sp": "haniwaou",
        "wr": 73.8,
        "n": 160
      },
      {
        "sp": "raiun",
        "wr": 73.2,
        "n": 235
      }
    ],
    "worstVs": [
      {
        "sp": "aogane",
        "wr": 39,
        "n": 1070
      },
      {
        "sp": "shidenka",
        "wr": 43.7,
        "n": 221
      },
      {
        "sp": "mahoroba",
        "wr": 46.8,
        "n": 628
      }
    ],
    "bestAllies": [
      {
        "sp": "nuegami",
        "wr": 68.6,
        "n": 681
      },
      {
        "sp": "aogane",
        "wr": 68.5,
        "n": 1134
      },
      {
        "sp": "yabusame",
        "wr": 67.1,
        "n": 644
      }
    ]
  },
  "akemiko": {
    "games": 9030,
    "leadN": 1480,
    "leadWr": 60,
    "backN": 7550,
    "backWr": 61.8,
    "avgTurns": 10.2,
    "sets": [
      {
        "ab": "magic_guard",
        "it": "power_orb",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "homura_odori",
          "tsukiakari_hou",
          "komorebi_dama",
          "kokoro_oonami"
        ],
        "n": 1578,
        "wr": 62.9,
        "isBestWr": false
      },
      {
        "ab": "purifying_flame",
        "it": "clear_berry",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "homura_odori",
          "tsukiakari_hou",
          "komorebi_dama",
          "kokoro_oonami"
        ],
        "n": 1135,
        "wr": 63.4,
        "isBestWr": false
      },
      {
        "ab": "purifying_flame",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "homura_odori",
          "tsukiakari_hou",
          "shakunetsu_hou",
          "torikaekko"
        ],
        "n": 996,
        "wr": 58.5,
        "isBestWr": false
      },
      {
        "ab": "magic_guard",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hisohiso_sakusen",
          "homura_odori",
          "tsukiakari_hou",
          "komorebi_dama"
        ],
        "n": 910,
        "wr": 64.3,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "sakigake",
        "wr": 79.4,
        "n": 136
      },
      {
        "sp": "tsundora",
        "wr": 79,
        "n": 157
      },
      {
        "sp": "akitsuyu",
        "wr": 77.6,
        "n": 181
      }
    ],
    "worstVs": [
      {
        "sp": "bakugan",
        "wr": 39.4,
        "n": 767
      },
      {
        "sp": "torikabu",
        "wr": 43.7,
        "n": 197
      },
      {
        "sp": "shimakujira",
        "wr": 46.9,
        "n": 1204
      }
    ],
    "bestAllies": [
      {
        "sp": "gokousou",
        "wr": 68.7,
        "n": 198
      },
      {
        "sp": "shimakujira",
        "wr": 67.7,
        "n": 1203
      },
      {
        "sp": "bakugan",
        "wr": 67.1,
        "n": 614
      }
    ]
  },
  "fuyugane": {
    "games": 8009,
    "leadN": 1393,
    "leadWr": 51.3,
    "backN": 6616,
    "backWr": 48.8,
    "avgTurns": 10.3,
    "sets": [
      {
        "ab": "iron_core",
        "it": "battle_vest",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "tetsukabuto_zutsuki",
          "hyouga_otoshi",
          "ooyure",
          "subayai_tsurara"
        ],
        "n": 2325,
        "wr": 48.1,
        "isBestWr": false
      },
      {
        "ab": "iron_core",
        "it": "one_band",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "tetsukabuto_zutsuki",
          "hyouga_otoshi",
          "subayai_tsurara",
          "ooyure"
        ],
        "n": 1237,
        "wr": 46.2,
        "isBestWr": false
      },
      {
        "ab": "iron_core",
        "it": "resist_fire",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "tetsukabuto_zutsuki",
          "hyouga_otoshi",
          "subayai_tsurara",
          "ooyure"
        ],
        "n": 821,
        "wr": 52,
        "isBestWr": false
      },
      {
        "ab": "iron_core",
        "it": "spike_helmet",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "tetsudaku_yari",
          "subayai_tsurara",
          "ooyure",
          "hitoyasumi"
        ],
        "n": 173,
        "wr": 59,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "raiun",
        "wr": 62.5,
        "n": 288
      },
      {
        "sp": "narukamo",
        "wr": 61.8,
        "n": 136
      },
      {
        "sp": "kokuyou",
        "wr": 60,
        "n": 130
      }
    ],
    "worstVs": [
      {
        "sp": "akemiko",
        "wr": 30.2,
        "n": 559
      },
      {
        "sp": "shimakujira",
        "wr": 31.6,
        "n": 659
      },
      {
        "sp": "kurageno",
        "wr": 33.8,
        "n": 389
      }
    ],
    "bestAllies": [
      {
        "sp": "shimakujira",
        "wr": 62.2,
        "n": 983
      },
      {
        "sp": "bakugan",
        "wr": 61.6,
        "n": 264
      },
      {
        "sp": "kurageno",
        "wr": 60.5,
        "n": 446
      }
    ]
  },
  "sakamaki": {
    "games": 7473,
    "leadN": 583,
    "leadWr": 60,
    "backN": 6890,
    "backWr": 57.8,
    "avgTurns": 9.1,
    "sets": [
      {
        "ab": "contrary",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "kusabana_arashi",
          "hoshifuru_ryuu",
          "homura_ibuki",
          "daichi_unari"
        ],
        "n": 1668,
        "wr": 63.8,
        "isBestWr": true
      },
      {
        "ab": "contrary",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "kusabana_arashi",
          "hoshifuru_ryuu",
          "homura_ibuki",
          "daichi_unari"
        ],
        "n": 1196,
        "wr": 52.8,
        "isBestWr": false
      },
      {
        "ab": "contrary",
        "it": "wise_glasses",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "hidamari_hou",
          "homura_ibuki",
          "hoshifuru_ryuu",
          "kusabana_arashi"
        ],
        "n": 1099,
        "wr": 54,
        "isBestWr": false
      }
    ],
    "bestVs": [
      {
        "sp": "kohakuou",
        "wr": 71,
        "n": 124
      },
      {
        "sp": "kamakuran_mihate",
        "wr": 70,
        "n": 150
      },
      {
        "sp": "suiryuu",
        "wr": 66.7,
        "n": 168
      }
    ],
    "worstVs": [
      {
        "sp": "shidenka",
        "wr": 38.8,
        "n": 201
      },
      {
        "sp": "renbuki",
        "wr": 43.6,
        "n": 241
      },
      {
        "sp": "gouriki",
        "wr": 44.6,
        "n": 233
      }
    ],
    "bestAllies": [
      {
        "sp": "bakugan",
        "wr": 65.3,
        "n": 1184
      },
      {
        "sp": "aogane",
        "wr": 64.9,
        "n": 1279
      },
      {
        "sp": "yabusame",
        "wr": 63.4,
        "n": 232
      }
    ]
  },
  "gokousou": {
    "games": 7413,
    "leadN": 5110,
    "leadWr": 54.1,
    "backN": 2303,
    "backWr": 52.2,
    "avgTurns": 11.4,
    "sets": [
      {
        "ab": "drought",
        "it": "one_glasses",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "shakunetsu_hou",
          "kusabana_arashi",
          "daichi_unari",
          "hidamari_hou"
        ],
        "n": 1189,
        "wr": 53.7,
        "isBestWr": false
      },
      {
        "ab": "drought",
        "it": "heavy_boots",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "shakunetsu_hou",
          "kusabana_arashi",
          "daichi_unari",
          "hitoyasumi"
        ],
        "n": 1020,
        "wr": 45.8,
        "isBestWr": false
      },
      {
        "ab": "drought",
        "it": "kagerou_rock",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "shakunetsu_hou",
          "kusabana_arashi",
          "nenne_kona",
          "hitoyasumi"
        ],
        "n": 962,
        "wr": 55.8,
        "isBestWr": false
      },
      {
        "ab": "drought",
        "it": "battle_vest",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "shakunetsu_hou",
          "kusabana_arashi",
          "daichi_unari",
          "hidamari_hou"
        ],
        "n": 700,
        "wr": 57.4,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "raiun",
        "wr": 72,
        "n": 397
      },
      {
        "sp": "narukamo",
        "wr": 70.8,
        "n": 168
      },
      {
        "sp": "kamakuran_mihate",
        "wr": 67.7,
        "n": 150
      }
    ],
    "worstVs": [
      {
        "sp": "bakugan",
        "wr": 31,
        "n": 514
      },
      {
        "sp": "akemiko",
        "wr": 32.8,
        "n": 404
      },
      {
        "sp": "kurageno",
        "wr": 33.9,
        "n": 633
      }
    ],
    "bestAllies": [
      {
        "sp": "akemiko",
        "wr": 68.7,
        "n": 198
      },
      {
        "sp": "kurageno",
        "wr": 63.5,
        "n": 356
      },
      {
        "sp": "nuegami",
        "wr": 63,
        "n": 460
      }
    ]
  },
  "nuegami": {
    "games": 7308,
    "leadN": 1674,
    "leadWr": 49,
    "backN": 5634,
    "backWr": 60,
    "avgTurns": 9.7,
    "sets": [
      {
        "ab": "adaptability",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "yamiyo_mai",
          "tsukiakari_hou",
          "hisohiso_sakusen",
          "hirahira_gaeri"
        ],
        "n": 1539,
        "wr": 59,
        "isBestWr": false
      },
      {
        "ab": "adaptability",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "yamiyo_mai",
          "tsukiakari_hou",
          "hirahira_gaeri",
          "torikaekko"
        ],
        "n": 1304,
        "wr": 61,
        "isBestWr": false
      },
      {
        "ab": "adaptability",
        "it": "one_glasses",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "yamiyo_mai",
          "tsukiakari_hou",
          "hirahira_gaeri",
          "torikaekko"
        ],
        "n": 1208,
        "wr": 63,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "nobusuma",
        "wr": 69.5,
        "n": 128
      },
      {
        "sp": "hoshiyomi",
        "wr": 69,
        "n": 216
      },
      {
        "sp": "raiun",
        "wr": 68.7,
        "n": 230
      }
    ],
    "worstVs": [
      {
        "sp": "akemiko",
        "wr": 42.9,
        "n": 630
      },
      {
        "sp": "bakugan",
        "wr": 43.7,
        "n": 691
      },
      {
        "sp": "gangaze",
        "wr": 44.9,
        "n": 128
      }
    ],
    "bestAllies": [
      {
        "sp": "kurageno",
        "wr": 68.6,
        "n": 681
      },
      {
        "sp": "shimakujira",
        "wr": 64.9,
        "n": 762
      },
      {
        "sp": "akemiko",
        "wr": 64.3,
        "n": 479
      }
    ]
  },
  "enzan": {
    "games": 7261,
    "leadN": 4358,
    "leadWr": 52.3,
    "backN": 2903,
    "backWr": 53.8,
    "avgTurns": 11.1,
    "sets": [
      {
        "ab": "drought",
        "it": "kagerou_rock",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "hidaruma_tackle",
          "ooyure",
          "togari_iwa",
          "isami_mai"
        ],
        "n": 1823,
        "wr": 56.8,
        "isBestWr": false
      },
      {
        "ab": "drought",
        "it": "kagerou_rock",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "hidaruma_tackle",
          "doshin_doshin",
          "hitoyasumi",
          "ukiishi_wana"
        ],
        "n": 1606,
        "wr": 50,
        "isBestWr": false
      },
      {
        "ab": "drought",
        "it": "battle_vest",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "hidaruma_tackle",
          "ooyure",
          "togari_iwa",
          "kaen_kobushi"
        ],
        "n": 1011,
        "wr": 50.3,
        "isBestWr": false
      },
      {
        "ab": "mold_breaker",
        "it": "moss",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "hidaruma_tackle",
          "hitoyasumi",
          "doshin_doshin",
          "gacchiri_guard"
        ],
        "n": 498,
        "wr": 61.8,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "kagariga",
        "wr": 68.5,
        "n": 124
      },
      {
        "sp": "suiryuu",
        "wr": 65.8,
        "n": 158
      },
      {
        "sp": "akitsuyu",
        "wr": 63.3,
        "n": 221
      }
    ],
    "worstVs": [
      {
        "sp": "mahoroba",
        "wr": 37,
        "n": 311
      },
      {
        "sp": "akemiko",
        "wr": 39.8,
        "n": 554
      },
      {
        "sp": "bakugan",
        "wr": 40.3,
        "n": 652
      }
    ],
    "bestAllies": [
      {
        "sp": "gouriki",
        "wr": 65.3,
        "n": 225
      },
      {
        "sp": "sakamaki",
        "wr": 63,
        "n": 460
      },
      {
        "sp": "nuegami",
        "wr": 63,
        "n": 351
      }
    ]
  },
  "mahoroba": {
    "games": 6571,
    "leadN": 1508,
    "leadWr": 59,
    "backN": 5063,
    "backWr": 55,
    "avgTurns": 10.2,
    "sets": [
      {
        "ab": "psychic_surge",
        "it": "one_glasses",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "yume_hadou",
          "giniro_beam",
          "tsukiakari_hou",
          "touki_hadou"
        ],
        "n": 1669,
        "wr": 56.6,
        "isBestWr": false
      },
      {
        "ab": "psychic_surge",
        "it": "battle_vest",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "yume_hadou",
          "kogane_ame",
          "tsukiakari_hou",
          "giniro_beam"
        ],
        "n": 1100,
        "wr": 55.4,
        "isBestWr": false
      },
      {
        "ab": "psychic_surge",
        "it": "endure_sash",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "yume_hadou",
          "fukai_kokyuu",
          "touki_hadou",
          "yumeiro_hikari"
        ],
        "n": 1089,
        "wr": 52.5,
        "isBestWr": false
      },
      {
        "ab": "psychic_surge",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "yume_hadou",
          "giniro_beam",
          "tsukiakari_hou",
          "torikaekko"
        ],
        "n": 604,
        "wr": 63,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "akitsuyu",
        "wr": 73.4,
        "n": 128
      },
      {
        "sp": "raiun",
        "wr": 65.5,
        "n": 174
      },
      {
        "sp": "tsundora",
        "wr": 65.1,
        "n": 172
      }
    ],
    "worstVs": [
      {
        "sp": "torikabu",
        "wr": 36.7,
        "n": 169
      },
      {
        "sp": "nuegami",
        "wr": 40.8,
        "n": 593
      },
      {
        "sp": "ougonki",
        "wr": 43,
        "n": 279
      }
    ],
    "bestAllies": [
      {
        "sp": "renbuki",
        "wr": 65.1,
        "n": 318
      },
      {
        "sp": "shimakujira",
        "wr": 64.7,
        "n": 917
      },
      {
        "sp": "kurageno",
        "wr": 63.3,
        "n": 455
      }
    ]
  },
  "gurenou": {
    "games": 6279,
    "leadN": 1528,
    "leadWr": 56,
    "backN": 4751,
    "backWr": 48.3,
    "avgTurns": 11.1,
    "sets": [
      {
        "ab": "levitate",
        "it": "one_glasses",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hoshifuru_ryuu",
          "shakunetsu_hou",
          "homura_ibuki",
          "ooyure"
        ],
        "n": 1488,
        "wr": 50.7,
        "isBestWr": false
      },
      {
        "ab": "multiscale",
        "it": "heavy_boots",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "ten_ni_noboru_mai",
          "hidaruma_tackle",
          "ooyure",
          "hane_tatamu"
        ],
        "n": 1428,
        "wr": 49.8,
        "isBestWr": false
      },
      {
        "ab": "multiscale",
        "it": "clear_amulet",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "ten_ni_noboru_mai",
          "hidaruma_tackle",
          "ooyure",
          "hane_tatamu"
        ],
        "n": 948,
        "wr": 46.6,
        "isBestWr": false
      },
      {
        "ab": "levitate",
        "it": "battle_vest",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "hoshifuru_ryuu",
          "shakunetsu_hou",
          "ooyure",
          "hayate_gotoku"
        ],
        "n": 831,
        "wr": 56.1,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "borudogu",
        "wr": 58.9,
        "n": 141
      },
      {
        "sp": "gokousou",
        "wr": 58.6,
        "n": 319
      },
      {
        "sp": "fuyugane",
        "wr": 58.2,
        "n": 340
      }
    ],
    "worstVs": [
      {
        "sp": "bakugan",
        "wr": 31,
        "n": 562
      },
      {
        "sp": "shimakujira",
        "wr": 34.8,
        "n": 686
      },
      {
        "sp": "yabusame",
        "wr": 37.5,
        "n": 694
      }
    ],
    "bestAllies": [
      {
        "sp": "sunahayate",
        "wr": 62.6,
        "n": 254
      },
      {
        "sp": "sakamaki",
        "wr": 62.4,
        "n": 242
      },
      {
        "sp": "gokousou",
        "wr": 60.1,
        "n": 153
      }
    ]
  },
  "tsuchihime": {
    "games": 6186,
    "leadN": 1266,
    "leadWr": 47.4,
    "backN": 4920,
    "backWr": 45.4,
    "avgTurns": 10.8,
    "sets": [
      {
        "ab": "tough_claws",
        "it": "clear_amulet",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "isami_mai",
          "ooyure",
          "otenba_rush",
          "kaen_kobushi"
        ],
        "n": 795,
        "wr": 45.7,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "moss",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "ooyure",
          "otenba_rush",
          "hyouga_otoshi",
          "ukiishi_wana"
        ],
        "n": 781,
        "wr": 44.2,
        "isBestWr": false
      },
      {
        "ab": "sand_force",
        "it": "clear_amulet",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "isami_mai",
          "ooyure",
          "otenba_rush",
          "togari_iwa"
        ],
        "n": 621,
        "wr": 36.6,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "battle_vest",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "ooyure",
          "otenba_rush",
          "mochimono_otoshi",
          "hyouga_otoshi"
        ],
        "n": 312,
        "wr": 58.7,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "watahime",
        "wr": 61.8,
        "n": 123
      },
      {
        "sp": "kagariga",
        "wr": 59.7,
        "n": 129
      },
      {
        "sp": "torikabu",
        "wr": 56.9,
        "n": 124
      }
    ],
    "worstVs": [
      {
        "sp": "shimakujira",
        "wr": 30.4,
        "n": 894
      },
      {
        "sp": "kurageno",
        "wr": 31.3,
        "n": 483
      },
      {
        "sp": "kumoei",
        "wr": 35.9,
        "n": 128
      }
    ],
    "bestAllies": [
      {
        "sp": "shimakujira",
        "wr": 56.9,
        "n": 539
      },
      {
        "sp": "narukamo",
        "wr": 54.5,
        "n": 200
      },
      {
        "sp": "kurageno",
        "wr": 52.1,
        "n": 364
      }
    ]
  },
  "ougonki": {
    "games": 5778,
    "leadN": 747,
    "leadWr": 56.3,
    "backN": 5031,
    "backWr": 52.3,
    "avgTurns": 10.7,
    "sets": [
      {
        "ab": "golden_guard",
        "it": "covert_cloak",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "hisohiso_sakusen",
          "kogane_ame",
          "obake_dama",
          "hitoyasumi"
        ],
        "n": 1315,
        "wr": 51.5,
        "isBestWr": false
      },
      {
        "ab": "golden_guard",
        "it": "one_glasses",
        "na": "ひかえめ",
        "ev": "HC",
        "mv": [
          "kogane_ame",
          "obake_dama",
          "ikazuchi_ya",
          "torikaekko"
        ],
        "n": 1118,
        "wr": 56,
        "isBestWr": false
      },
      {
        "ab": "golden_guard",
        "it": "moss",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "hisohiso_sakusen",
          "kogane_ame",
          "obake_dama",
          "hitoyasumi"
        ],
        "n": 856,
        "wr": 59.9,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "ryuuken",
        "wr": 63.2,
        "n": 133
      },
      {
        "sp": "tenkuuki",
        "wr": 62.5,
        "n": 120
      },
      {
        "sp": "kiraboshi",
        "wr": 61.5,
        "n": 122
      }
    ],
    "worstVs": [
      {
        "sp": "akemiko",
        "wr": 37.4,
        "n": 322
      },
      {
        "sp": "yabusame",
        "wr": 37.8,
        "n": 390
      },
      {
        "sp": "shinkaiou",
        "wr": 39.7,
        "n": 174
      }
    ],
    "bestAllies": [
      {
        "sp": "shimakujira",
        "wr": 66.3,
        "n": 687
      },
      {
        "sp": "bakugan",
        "wr": 63.7,
        "n": 764
      },
      {
        "sp": "aogane",
        "wr": 63.4,
        "n": 268
      }
    ]
  },
  "gouriki": {
    "games": 4182,
    "leadN": 1209,
    "leadWr": 56.6,
    "backN": 2973,
    "backWr": 54.4,
    "avgTurns": 9.2,
    "sets": [
      {
        "ab": "contrary",
        "it": "resist_fairy",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "zenryoku_randa",
          "gyakufuu_kairiki",
          "ukiishi_wana",
          "dashinuki_attack"
        ],
        "n": 1159,
        "wr": 53.5,
        "isBestWr": false
      },
      {
        "ab": "contrary",
        "it": "one_scarf",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "gyakufuu_kairiki",
          "zenryoku_randa",
          "mochimono_otoshi",
          "hyouga_otoshi"
        ],
        "n": 667,
        "wr": 53.3,
        "isBestWr": false
      },
      {
        "ab": "contrary",
        "it": "power_orb",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "gyakufuu_kairiki",
          "zenryoku_randa",
          "hyouga_otoshi",
          "togari_iwa"
        ],
        "n": 660,
        "wr": 50.4,
        "isBestWr": false
      },
      {
        "ab": "guts",
        "it": "ember_orb",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "shunkan_jab",
          "garigari_kajiri",
          "mochimono_otoshi",
          "dashinuki_attack"
        ],
        "n": 88,
        "wr": 62.5,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "yatatori",
        "wr": 66.2,
        "n": 136
      },
      {
        "sp": "hoshiyomi",
        "wr": 64.5,
        "n": 152
      },
      {
        "sp": "kokuyou",
        "wr": 64.4,
        "n": 132
      }
    ],
    "worstVs": [
      {
        "sp": "akemiko",
        "wr": 37.4,
        "n": 440
      },
      {
        "sp": "oboromusha",
        "wr": 40.9,
        "n": 403
      },
      {
        "sp": "renbuki",
        "wr": 42.3,
        "n": 130
      }
    ],
    "bestAllies": [
      {
        "sp": "bakugan",
        "wr": 72.2,
        "n": 187
      },
      {
        "sp": "shimakujira",
        "wr": 68,
        "n": 348
      },
      {
        "sp": "enzan",
        "wr": 65.3,
        "n": 225
      }
    ]
  },
  "hoshiyomi": {
    "games": 3699,
    "leadN": 1692,
    "leadWr": 51,
    "backN": 2007,
    "backWr": 49.6,
    "avgTurns": 9.8,
    "sets": [
      {
        "ab": "tensoku",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "yozora_no_shirube",
          "fushigina_katamari",
          "yakiharai",
          "sutezerifu"
        ],
        "n": 1237,
        "wr": 46.8,
        "isBestWr": false
      },
      {
        "ab": "tensoku",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "yozora_no_shirube",
          "fushigina_katamari",
          "yakiharai",
          "hisohiso_sakusen"
        ],
        "n": 801,
        "wr": 53.8,
        "isBestWr": false
      },
      {
        "ab": "tensoku",
        "it": "resist_fairy",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hisohiso_sakusen",
          "yozora_no_shirube",
          "fushigina_katamari",
          "yakiharai"
        ],
        "n": 317,
        "wr": 53.6,
        "isBestWr": false
      },
      {
        "ab": "tensoku",
        "it": "moss",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "fukai_kokyuu",
          "kasanegake_power",
          "yozora_no_shirube",
          "hitoyasumi"
        ],
        "n": 83,
        "wr": 57.8,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "tsuchihime",
        "wr": 57.3,
        "n": 199
      },
      {
        "sp": "fuyugane",
        "wr": 57,
        "n": 298
      },
      {
        "sp": "mahoroba",
        "wr": 55.1,
        "n": 236
      }
    ],
    "worstVs": [
      {
        "sp": "nuegami",
        "wr": 31,
        "n": 216
      },
      {
        "sp": "gouriki",
        "wr": 35.5,
        "n": 152
      },
      {
        "sp": "akemiko",
        "wr": 36,
        "n": 299
      }
    ],
    "bestAllies": [
      {
        "sp": "aogane",
        "wr": 62.3,
        "n": 247
      },
      {
        "sp": "bakugan",
        "wr": 59.6,
        "n": 255
      },
      {
        "sp": "kurageno",
        "wr": 58.6,
        "n": 256
      }
    ]
  },
  "renbuki": {
    "games": 3637,
    "leadN": 67,
    "leadWr": 55.2,
    "backN": 3570,
    "backWr": 55.1,
    "avgTurns": 8.9,
    "sets": [
      {
        "ab": "skill_link",
        "it": "one_band",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "tsurara_renda",
          "gorengeki",
          "iwadama_rensha",
          "subayai_tsurara"
        ],
        "n": 1435,
        "wr": 53.3,
        "isBestWr": false
      },
      {
        "ab": "skill_link",
        "it": "endure_sash",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "tsurara_renda",
          "gorengeki",
          "iwadama_rensha",
          "shunkan_jab"
        ],
        "n": 1330,
        "wr": 59.1,
        "isBestWr": true
      },
      {
        "ab": "skill_link",
        "it": "power_orb",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "isami_mai",
          "tsurara_renda",
          "gorengeki",
          "subayai_tsurara"
        ],
        "n": 872,
        "wr": 52.1,
        "isBestWr": false
      }
    ],
    "bestVs": [
      {
        "sp": "raiun",
        "wr": 64.9,
        "n": 131
      },
      {
        "sp": "tsuchihime",
        "wr": 59.9,
        "n": 167
      },
      {
        "sp": "gouriki",
        "wr": 57.7,
        "n": 130
      }
    ],
    "worstVs": [
      {
        "sp": "kurageno",
        "wr": 41.6,
        "n": 220
      },
      {
        "sp": "akemiko",
        "wr": 41.6,
        "n": 274
      },
      {
        "sp": "mahoroba",
        "wr": 44.3,
        "n": 201
      }
    ],
    "bestAllies": [
      {
        "sp": "shimakujira",
        "wr": 67.7,
        "n": 189
      },
      {
        "sp": "akemiko",
        "wr": 67,
        "n": 226
      },
      {
        "sp": "kurageno",
        "wr": 66.7,
        "n": 210
      }
    ]
  },
  "kumoei": {
    "games": 3590,
    "leadN": 549,
    "leadWr": 56.3,
    "backN": 3041,
    "backWr": 52.6,
    "avgTurns": 10.5,
    "sets": [
      {
        "ab": "magic_guard",
        "it": "power_orb",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "fushigina_katamari",
          "ookaze_uzu",
          "oonami_zabun",
          "hane_tatamu"
        ],
        "n": 1144,
        "wr": 55,
        "isBestWr": false
      },
      {
        "ab": "magic_guard",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hisohiso_sakusen",
          "fushigina_katamari",
          "ookaze_uzu",
          "oonami_zabun"
        ],
        "n": 755,
        "wr": 50.5,
        "isBestWr": false
      },
      {
        "ab": "magic_guard",
        "it": "one_scarf",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "fushigina_katamari",
          "ookaze_uzu",
          "oonami_zabun",
          "ikazuchi_ya"
        ],
        "n": 419,
        "wr": 50.6,
        "isBestWr": false
      },
      {
        "ab": "magic_guard",
        "it": "moss",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "fukai_kokyuu",
          "fushigina_katamari",
          "oonami_zabun",
          "hane_tatamu"
        ],
        "n": 233,
        "wr": 62.9,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "tsuchihime",
        "wr": 64.1,
        "n": 128
      },
      {
        "sp": "sunahayate",
        "wr": 61.6,
        "n": 245
      },
      {
        "sp": "gurenou",
        "wr": 60.2,
        "n": 123
      }
    ],
    "worstVs": [
      {
        "sp": "sakamaki",
        "wr": 35.5,
        "n": 124
      },
      {
        "sp": "nuegami",
        "wr": 39.9,
        "n": 267
      },
      {
        "sp": "akemiko",
        "wr": 41.5,
        "n": 354
      }
    ],
    "bestAllies": [
      {
        "sp": "akemiko",
        "wr": 62,
        "n": 171
      },
      {
        "sp": "shimakujira",
        "wr": 61.8,
        "n": 550
      },
      {
        "sp": "kurageno",
        "wr": 60.3,
        "n": 406
      }
    ]
  },
  "kagegatana": {
    "games": 3411,
    "leadN": 1078,
    "leadWr": 50.8,
    "backN": 2333,
    "backWr": 51.3,
    "avgTurns": 9.6,
    "sets": [
      {
        "ab": "technician",
        "it": "endure_sash",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "mochimono_otoshi",
          "hagane_dekopin",
          "dashinuki_attack",
          "tetsudaku_yari"
        ],
        "n": 1071,
        "wr": 50.6,
        "isBestWr": false
      },
      {
        "ab": "super_luck",
        "it": "super_belt",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "nagareboshi_punch",
          "uraomote_giri",
          "hagane_dekopin",
          "dosshiri_press"
        ],
        "n": 385,
        "wr": 49.4,
        "isBestWr": false
      },
      {
        "ab": "technician",
        "it": "resist_fire",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "hagane_dekopin",
          "tetsudaku_yari",
          "mochimono_otoshi",
          "mikiri_step"
        ],
        "n": 318,
        "wr": 54.7,
        "isBestWr": false
      },
      {
        "ab": "rust_coat",
        "it": "moss",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "sutezerifu",
          "mochimono_otoshi",
          "hagane_dekopin",
          "dosshiri_press"
        ],
        "n": 91,
        "wr": 58.2,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "ruribana",
        "wr": 64.1,
        "n": 131
      },
      {
        "sp": "tsuchihime",
        "wr": 58,
        "n": 174
      },
      {
        "sp": "fuyugane",
        "wr": 56.8,
        "n": 296
      }
    ],
    "worstVs": [
      {
        "sp": "akemiko",
        "wr": 31.1,
        "n": 193
      },
      {
        "sp": "shimakujira",
        "wr": 32.8,
        "n": 267
      },
      {
        "sp": "sakamaki",
        "wr": 36.5,
        "n": 170
      }
    ],
    "bestAllies": [
      {
        "sp": "kurageno",
        "wr": 57.5,
        "n": 374
      },
      {
        "sp": "sakamaki",
        "wr": 56,
        "n": 430
      },
      {
        "sp": "shimakujira",
        "wr": 54.4,
        "n": 398
      }
    ]
  },
  "mukuroryu": {
    "games": 2877,
    "leadN": 524,
    "leadWr": 46.9,
    "backN": 2353,
    "backWr": 48.4,
    "avgTurns": 10.1,
    "sets": [
      {
        "ab": "infiltrator",
        "it": "one_glasses",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "obake_dama",
          "hoshifuru_ryuu",
          "homura_ibuki",
          "hirahira_gaeri"
        ],
        "n": 991,
        "wr": 49.6,
        "isBestWr": true
      },
      {
        "ab": "clear_body",
        "it": "one_band",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "futamata_shippo",
          "urameshi_konbou",
          "hirahira_gaeri",
          "homura_ibuki"
        ],
        "n": 620,
        "wr": 49.4,
        "isBestWr": false
      },
      {
        "ab": "infiltrator",
        "it": "one_scarf",
        "na": "むじゃき",
        "ev": "CS",
        "mv": [
          "obake_dama",
          "hoshifuru_ryuu",
          "ikazuchi_ya",
          "hirahira_gaeri"
        ],
        "n": 397,
        "wr": 46.3,
        "isBestWr": false
      }
    ],
    "bestVs": [
      {
        "sp": "ginsetsu",
        "wr": 72.7,
        "n": 55
      },
      {
        "sp": "haniwaou",
        "wr": 66.7,
        "n": 42
      },
      {
        "sp": "shiokaze",
        "wr": 62.8,
        "n": 78
      }
    ],
    "worstVs": [
      {
        "sp": "yomiakari_mihate",
        "wr": 30.5,
        "n": 41
      },
      {
        "sp": "shikkui",
        "wr": 32.6,
        "n": 46
      },
      {
        "sp": "nuegami",
        "wr": 34,
        "n": 200
      }
    ],
    "bestAllies": [
      {
        "sp": "kurageno",
        "wr": 62.1,
        "n": 177
      },
      {
        "sp": "akemiko",
        "wr": 60.6,
        "n": 132
      },
      {
        "sp": "minasoko",
        "wr": 60.5,
        "n": 62
      }
    ]
  },
  "wadatsumi": {
    "games": 2779,
    "leadN": 1496,
    "leadWr": 48.8,
    "backN": 1283,
    "backWr": 48.8,
    "avgTurns": 13.6,
    "sets": [
      {
        "ab": "intimidate",
        "it": "eject_button",
        "na": "ずぶとい",
        "ev": "HB",
        "mv": [
          "yuge_bakuhatsu",
          "kururin_turn",
          "oiharai_koe",
          "hane_tatamu"
        ],
        "n": 476,
        "wr": 47.8,
        "isBestWr": false
      },
      {
        "ab": "unaware",
        "it": "heavy_boots",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "yuge_bakuhatsu",
          "dosshiri_press",
          "kururin_turn",
          "hane_tatamu"
        ],
        "n": 437,
        "wr": 47,
        "isBestWr": false
      },
      {
        "ab": "unaware",
        "it": "spike_helmet",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "yuge_bakuhatsu",
          "dosshiri_press",
          "kururin_turn",
          "hane_tatamu"
        ],
        "n": 420,
        "wr": 50.6,
        "isBestWr": false
      },
      {
        "ab": "intimidate",
        "it": "spike_helmet",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "yuge_bakuhatsu",
          "dosshiri_press",
          "kururin_turn",
          "hane_tatamu"
        ],
        "n": 251,
        "wr": 51.8,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "sakigake",
        "wr": 70.1,
        "n": 67
      },
      {
        "sp": "kagariga",
        "wr": 67.5,
        "n": 40
      },
      {
        "sp": "arashiwashi",
        "wr": 63.6,
        "n": 66
      }
    ],
    "worstVs": [
      {
        "sp": "bakugan",
        "wr": 31.3,
        "n": 283
      },
      {
        "sp": "gouriki",
        "wr": 35.1,
        "n": 94
      },
      {
        "sp": "kumoei",
        "wr": 35.5,
        "n": 62
      }
    ],
    "bestAllies": [
      {
        "sp": "shidenka",
        "wr": 64.3,
        "n": 136
      },
      {
        "sp": "sunahayate",
        "wr": 58.2,
        "n": 153
      },
      {
        "sp": "shimakujira",
        "wr": 57.3,
        "n": 96
      }
    ]
  },
  "shinkaiou": {
    "games": 2683,
    "leadN": 596,
    "leadWr": 52.9,
    "backN": 2087,
    "backWr": 50.1,
    "avgTurns": 10,
    "sets": [
      {
        "ab": "intimidate",
        "it": "full_berry",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "mizukiri_yaiba",
          "mochimono_otoshi",
          "shibuki_dash",
          "ten_ni_noboru_mai"
        ],
        "n": 358,
        "wr": 43.9,
        "isBestWr": false
      },
      {
        "ab": "strong_jaw",
        "it": "endure_sash",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "ten_ni_noboru_mai",
          "garigari_kajiri",
          "uzushio_kiba",
          "hyouga_otoshi"
        ],
        "n": 320,
        "wr": 50.5,
        "isBestWr": false
      },
      {
        "ab": "intimidate",
        "it": "one_scarf",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "mizukiri_yaiba",
          "mochimono_otoshi",
          "hyouga_otoshi",
          "kururin_turn"
        ],
        "n": 313,
        "wr": 51.4,
        "isBestWr": false
      },
      {
        "ab": "strong_jaw",
        "it": "one_scarf",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "garigari_kajiri",
          "uzushio_kiba",
          "hyouga_otoshi",
          "kururin_turn"
        ],
        "n": 293,
        "wr": 57.3,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "tsundora",
        "wr": 69,
        "n": 58
      },
      {
        "sp": "raiun",
        "wr": 68.4,
        "n": 57
      },
      {
        "sp": "hoshiyomi",
        "wr": 64.8,
        "n": 54
      }
    ],
    "worstVs": [
      {
        "sp": "gouriki",
        "wr": 38.2,
        "n": 89
      },
      {
        "sp": "torikabu",
        "wr": 38.2,
        "n": 89
      },
      {
        "sp": "nuegami",
        "wr": 38.5,
        "n": 174
      }
    ],
    "bestAllies": [
      {
        "sp": "kurageno",
        "wr": 66.7,
        "n": 72
      },
      {
        "sp": "sakamaki",
        "wr": 64.2,
        "n": 148
      },
      {
        "sp": "bakugan",
        "wr": 61.8,
        "n": 76
      }
    ]
  },
  "shidenka": {
    "games": 2527,
    "leadN": 749,
    "leadWr": 58.5,
    "backN": 1778,
    "backWr": 56.9,
    "avgTurns": 9.3,
    "sets": [
      {
        "ab": "electric_surge",
        "it": "one_glasses",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "raihyou_yaiba",
          "ooikazuchi",
          "inazuma_gaeri",
          "shimikomu_reiki"
        ],
        "n": 718,
        "wr": 55.2,
        "isBestWr": false
      },
      {
        "ab": "electric_surge",
        "it": "endure_sash",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "hisohiso_sakusen",
          "raihyou_yaiba",
          "ikazuchi_ya",
          "koori_tsubute"
        ],
        "n": 626,
        "wr": 56.5,
        "isBestWr": false
      },
      {
        "ab": "electric_surge",
        "it": "battle_vest",
        "na": "おくびょう",
        "ev": "CS",
        "mv": [
          "inazuma_gaeri",
          "raihyou_yaiba",
          "ikazuchi_ya",
          "shimikomu_reiki"
        ],
        "n": 460,
        "wr": 62.6,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "narukamo",
        "wr": 80,
        "n": 45
      },
      {
        "sp": "kohakuou",
        "wr": 77.8,
        "n": 45
      },
      {
        "sp": "raiun",
        "wr": 73,
        "n": 89
      }
    ],
    "worstVs": [
      {
        "sp": "kamakuran_mihate",
        "wr": 32.7,
        "n": 49
      },
      {
        "sp": "toudaimori",
        "wr": 35.3,
        "n": 51
      },
      {
        "sp": "mahoroba",
        "wr": 40.8,
        "n": 120
      }
    ],
    "bestAllies": [
      {
        "sp": "kurageno",
        "wr": 71.4,
        "n": 112
      },
      {
        "sp": "sakamaki",
        "wr": 69,
        "n": 71
      },
      {
        "sp": "yabusame",
        "wr": 67.5,
        "n": 114
      }
    ]
  },
  "sasorion": {
    "games": 2179,
    "leadN": 633,
    "leadWr": 51.5,
    "backN": 1546,
    "backWr": 54.9,
    "avgTurns": 16.1,
    "sets": [
      {
        "ab": "poison_heal",
        "it": "poison_orb",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "ooyure",
          "mochimono_otoshi",
          "gacchiri_guard",
          "migawari_ningyou"
        ],
        "n": 939,
        "wr": 59.9,
        "isBestWr": true
      },
      {
        "ab": "poison_heal",
        "it": "poison_orb",
        "na": "しんちょう",
        "ev": "HD",
        "mv": [
          "ukiishi_wana",
          "ooyure",
          "hirahira_gaeri",
          "gacchiri_guard"
        ],
        "n": 683,
        "wr": 53.2,
        "isBestWr": false
      },
      {
        "ab": "poison_heal",
        "it": "poison_orb",
        "na": "ようき",
        "ev": "AS",
        "mv": [
          "isami_mai",
          "ooyure",
          "mochimono_otoshi",
          "migawari_ningyou"
        ],
        "n": 557,
        "wr": 44.6,
        "isBestWr": false
      }
    ],
    "bestVs": [
      {
        "sp": "toudaimori",
        "wr": 72.8,
        "n": 46
      },
      {
        "sp": "tsundora",
        "wr": 72.6,
        "n": 53
      },
      {
        "sp": "yatatori",
        "wr": 69.6,
        "n": 46
      }
    ],
    "worstVs": [
      {
        "sp": "renbuki",
        "wr": 35.7,
        "n": 42
      },
      {
        "sp": "yabusame",
        "wr": 36.5,
        "n": 152
      },
      {
        "sp": "akemiko",
        "wr": 40.2,
        "n": 168
      }
    ],
    "bestAllies": [
      {
        "sp": "tsukumobina",
        "wr": 63.8,
        "n": 116
      },
      {
        "sp": "shimakujira",
        "wr": 62.6,
        "n": 348
      },
      {
        "sp": "bakugan",
        "wr": 61.4,
        "n": 223
      }
    ]
  },
  "shikkui": {
    "games": 1443,
    "leadN": 844,
    "leadWr": 56.7,
    "backN": 599,
    "backWr": 54.4,
    "avgTurns": 14,
    "sets": [
      {
        "ab": "thick_fat",
        "it": "moss",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "ukiishi_wana",
          "dosshiri_press",
          "yurameku_hidama",
          "hitoyasumi"
        ],
        "n": 285,
        "wr": 50.5,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "spike_helmet",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "urameshi_konbou",
          "dosshiri_press",
          "yurameku_hidama",
          "hitoyasumi"
        ],
        "n": 276,
        "wr": 50.2,
        "isBestWr": false
      },
      {
        "ab": "regenerator",
        "it": "eject_button",
        "na": "わんぱく",
        "ev": "HB",
        "mv": [
          "mochimono_otoshi",
          "sutezerifu",
          "yurameku_hidama",
          "hitoyasumi"
        ],
        "n": 249,
        "wr": 60.4,
        "isBestWr": false
      },
      {
        "ab": "thick_fat",
        "it": "one_band",
        "na": "いじっぱり",
        "ev": "HA",
        "mv": [
          "masshigura",
          "urameshi_konbou",
          "mochimono_otoshi",
          "shinobiyori"
        ],
        "n": 235,
        "wr": 62.1,
        "isBestWr": true
      }
    ],
    "bestVs": [
      {
        "sp": "borudogu",
        "wr": 78,
        "n": 50
      },
      {
        "sp": "mukuroryu",
        "wr": 67.4,
        "n": 46
      },
      {
        "sp": "fuyugane",
        "wr": 66.7,
        "n": 90
      }
    ],
    "worstVs": [
      {
        "sp": "sakamaki",
        "wr": 35.3,
        "n": 58
      },
      {
        "sp": "bakugan",
        "wr": 36.9,
        "n": 88
      },
      {
        "sp": "shimakujira",
        "wr": 37.5,
        "n": 164
      }
    ],
    "bestAllies": [
      {
        "sp": "irodori",
        "wr": 72.3,
        "n": 47
      },
      {
        "sp": "aogane",
        "wr": 67,
        "n": 88
      },
      {
        "sp": "akemiko",
        "wr": 66.8,
        "n": 199
      }
    ]
  }
};

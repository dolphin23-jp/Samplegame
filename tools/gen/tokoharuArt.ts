/**
 * 第 3 地方（トコハル）新種族 150 種の 絵を 作る ための 種族一覧（tools/gen/monster_art.py が 読む JSON の もと）。
 *
 * 使い方（画像生成の直前までの段取り。実行すると 150 種すべての生成ジョブが組まれる）:
 *   1. JSON 書き出し:
 *        node tools/dev/tsrun.mjs tools/gen/tokoharuArt.ts TOKOHARU_ART tmp/tokoharu_species.json
 *   2. 生成ジョブ作成（進化系統ごとに 1 枚。既存種族からの進化 10 種は prevoArt を引き継ぐ）:
 *        python3 tools/gen/monster_art.py plan tmp/tokoharu_species.json tmp/tokoharu_jobs.json --skip-existing
 *   3. 画像生成（実行する段階で）:
 *        python3 tools/gen/gemini_image.py tmp/tokoharu_jobs.json art/monsters/raw --budget 30 --per-job-max 0.3 --parallel 4
 *   4. 切り出し・ドット化（src/data/sizes.ts のサイズクラスを使用）:
 *        node tools/dev/tsrun.mjs src/data/sizes.ts MONSTER_SIZES tmp/sizes.json
 *        python3 tools/gen/monster_art.py slice tmp/tokoharu_species.json art/monsters/raw public/sprites/monsters --sizes tmp/sizes.json
 */
import type { SpeciesData } from '../../src/data/schema';
import { SPECIES } from '../../src/data/species';
import { TOKOHARU_SPECIES_LIST } from '../../src/data/speciesTokoharu';

export interface TokoharuArtEntry extends Partial<SpeciesData> {
  id: string;
  num: number;
  types: SpeciesData['types'];
  dex: SpeciesData['dex'];
  art: string;
  habitat: SpeciesData['habitat'];
  /** 既存種族（ソラツギ・ミハテ）から進化する 10 種: 進化前の絵の説明（配色・特徴を引き継ぐ） */
  prevoArt?: string;
}

const TOK_IDS = new Set(TOKOHARU_SPECIES_LIST.map((s) => s.id));

function entries(): TokoharuArtEntry[] {
  return TOKOHARU_SPECIES_LIST.map((s) => {
    const e: TokoharuArtEntry = {
      id: s.id,
      num: s.num,
      types: s.types,
      dex: s.dex,
      art: s.art,
      habitat: s.habitat,
      evo: s.evo,
      prevo: s.prevo,
    };
    const pre = s.prevo ? SPECIES[s.prevo] : undefined;
    if (pre && !TOK_IDS.has(pre.id)) {
      e.prevoArt = pre.art;
    }
    return e;
  });
}

export const TOKOHARU_ART: TokoharuArtEntry[] = entries();

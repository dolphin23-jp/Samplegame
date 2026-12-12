/**
 * 第3章の出現表とシンボル（つよい野生・伝説）。
 * レベルは WORLD.md §4（7ばんすいどう・ツキミヤ 36〜41、大遺跡 40〜45、天の橋 42〜48、アマツシマ 45〜50）。
 * 進化レベルをこえる 1 段目は「まだ若い個体」として低めのレベル・低い重みで出す（ankoro・yoroiko・zenmaiko・sorakko など）。
 */
import type { Encounters } from '../types';

export interface SymbolSpec { species: string; level: number; text: string }

export const ENC = {
  sea7: {
    water: [
      { species: 'dengasa', min: 51, max: 55, weight: 26 },
      { species: 'gangaze', min: 51, max: 55, weight: 20 },
      { species: 'ikariika', min: 52, max: 55, weight: 16 },
      { species: 'tsurugiuo', min: 53, max: 56, weight: 10 },
      { species: 'sangohime', min: 52, max: 55, weight: 10 },
      { species: 'tamategame', min: 52, max: 55, weight: 8 },
      { species: 'ankoro', min: 29, max: 29, weight: 2 }, { species: 'yamianko', min: 42, max: 44, weight: 2 },
      { species: 'yamianko', min: 53, max: 54, weight: 3 },
      { species: 'shiokaze', min: 54, max: 56, weight: 3 },
    ],
    grass: [
      { species: 'horafuki', min: 51, max: 54, weight: 30 },
      { species: 'yakkodako', min: 51, max: 54, weight: 20 },
      { species: 'birisuzume', min: 51, max: 54, weight: 20 },
      { species: 'tamategame', min: 51, max: 54, weight: 15 },
      { species: 'toudaimori', min: 52, max: 55, weight: 10 },
      { species: 'kazebukuro', min: 53, max: 55, weight: 5 },
    ],
  } as Encounters,
  sea7Symbol: {
    species: 'shiokaze', level: 45,
    text: 'こじまの すなはまで おおきな\nモンスターが ひなたぼっこを している！',
  } as SymbolSpec,
  /** ツキミヤの いしぶみの にわ（ゴーストと エスパー） */
  tsukimiya: {
    grass: [
      { species: 'bonbori', min: 51, max: 54, weight: 25 },
      { species: 'kujiko', min: 51, max: 54, weight: 20 },
      { species: 'tsukimidango', min: 51, max: 55, weight: 18 },
      { species: 'kokeshin', min: 52, max: 55, weight: 15 },
      { species: 'fuuriri', min: 52, max: 55, weight: 15 },
      { species: 'kageegitsune', min: 53, max: 55, weight: 4 },
      { species: 'yomiakari', min: 54, max: 55, weight: 3 },
    ],
  } as Encounters,
  kagamimori: {
    species: 'kagamimori', level: 50,
    text: 'ふるい かがみの なかから\nはがねの もりびとが あらわれた！',
  } as SymbolSpec,
  /** 大遺跡の そと（草むら） */
  ruins: {
    grass: [
      { species: 'koumorigasa', min: 56, max: 59, weight: 15 },
      { species: 'fuuriri', min: 56, max: 59, weight: 12 },
      { species: 'kujiko', min: 56, max: 59, weight: 12 },
      { species: 'tsukimidango', min: 56, max: 59, weight: 12 },
      { species: 'bonbori', min: 56, max: 58, weight: 10 },
      { species: 'kokeshin', min: 56, max: 59, weight: 10 },
      { species: 'kageegitsune', min: 57, max: 60, weight: 9 },
      { species: 'runemask', min: 58, max: 60, weight: 6 },
      { species: 'tekage', min: 31, max: 31, weight: 2 }, { species: 'kageegitsune', min: 46, max: 47, weight: 2 },
      { species: 'kintsugi', min: 58, max: 60, weight: 4 },
      { species: 'karamusha', min: 54, max: 54, weight: 3 },
      { species: 'tsukigane', min: 59, max: 61, weight: 3 },
    ],
  } as Encounters,
  /** ルーンの しんでんの なか（石の床） */
  ruinsIn: {
    cave: [
      { species: 'koumorigasa', min: 58, max: 62, weight: 20 },
      { species: 'runrun', min: 58, max: 61, weight: 14 },
      { species: 'kageegitsune', min: 59, max: 62, weight: 10 },
      { species: 'zenmaiko', min: 35, max: 35, weight: 5 }, { species: 'karakurimaru', min: 52, max: 53, weight: 5 },
      { species: 'bonbori', min: 58, max: 61, weight: 10 },
      { species: 'runemask', min: 60, max: 63, weight: 9 },
      { species: 'karakurimaru', min: 60, max: 63, weight: 6 },
      { species: 'tsukigane', min: 60, max: 63, weight: 6 },
      { species: 'kintsugi', min: 60, max: 63, weight: 6 },
      { species: 'karamusha', min: 54, max: 54, weight: 5 },
      { species: 'yoroiko', min: 29, max: 29, weight: 2 }, { species: 'karamusha', min: 46, max: 47, weight: 2 },
    ],
  } as Encounters,
  ruinsSymbol: {
    species: 'tsukigane', level: 47,
    text: 'こけむした おおきな かねが\nひとりでに なりだした！',
  } as SymbolSpec,
  /** 天の橋（雲の上の草むら） */
  sky: {
    grass: [
      { species: 'raiun', min: 62, max: 66, weight: 18 },
      { species: 'kazebukuro', min: 62, max: 66, weight: 15 },
      { species: 'konpei', min: 61, max: 64, weight: 15 },
      { species: 'oriko', min: 61, max: 64, weight: 12 },
      { species: 'mokumoku', min: 35, max: 35, weight: 10 },
      { species: 'kazamidori', min: 63, max: 66, weight: 8 },
      { species: 'hagoromo', min: 62, max: 65, weight: 8 },
      { species: 'runrun', min: 62, max: 65, weight: 6 },
      { species: 'sorakko', min: 29, max: 29, weight: 2 }, { species: 'kumotatsu', min: 47, max: 48, weight: 2 },
      { species: 'kumotatsu', min: 54, max: 54, weight: 4 },
    ],
  } as Encounters,
  /** アマツシマ（浮島の草むら） */
  amatsushima: {
    grass: [
      { species: 'raiun', min: 64, max: 68, weight: 15 },
      { species: 'kazebukuro', min: 64, max: 68, weight: 12 },
      { species: 'konpei', min: 64, max: 67, weight: 12 },
      { species: 'oriko', min: 64, max: 67, weight: 10 },
      { species: 'houkiboshi', min: 65, max: 69, weight: 6 },
      { species: 'abekobe', min: 65, max: 69, weight: 6 },
      { species: 'kumotatsu', min: 54, max: 54, weight: 6 },
      { species: 'senbazuru', min: 65, max: 68, weight: 5 },
      { species: 'jaodori', min: 66, max: 69, weight: 5 },
      { species: 'matsuryu', min: 66, max: 69, weight: 5 },
      { species: 'kiraboshi', min: 66, max: 68, weight: 4 },
      { species: 'tenkuuki', min: 65, max: 68, weight: 4 },
      { species: 'tamahanabi', min: 65, max: 68, weight: 4 },
      { species: 'kanabou', min: 66, max: 69, weight: 3 },
      { species: 'yakkodako', min: 64, max: 67, weight: 3 },
    ],
  } as Encounters,
  kumoei: {
    species: 'kumoei', level: 55,
    text: 'くもの うみを およぐ ように\nおおきな かげが まいおりてきた！',
  } as SymbolSpec,
  amakakeru: {
    species: 'amakakeru', level: 55,
    text: 'アマカケルが めざめた！\nそらが ふるえる ほどの さけびごえ！',
  } as SymbolSpec,
  kakehashi: {
    species: 'kakehashi', level: 70,
    text: 'せきぞうに ルーンの ひかりが はしり……\nはしの まもりがみが めを ひらいた！',
  } as SymbolSpec,
};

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
      { species: 'dengasa', min: 36, max: 40, weight: 26 },
      { species: 'gangaze', min: 36, max: 40, weight: 20 },
      { species: 'ikariika', min: 37, max: 40, weight: 16 },
      { species: 'tsurugiuo', min: 38, max: 41, weight: 10 },
      { species: 'sangohime', min: 37, max: 40, weight: 10 },
      { species: 'tamategame', min: 37, max: 40, weight: 8 },
      { species: 'ankoro', min: 27, max: 29, weight: 4 },
      { species: 'yamianko', min: 38, max: 40, weight: 3 },
      { species: 'shiokaze', min: 39, max: 41, weight: 3 },
    ],
    grass: [
      { species: 'horafuki', min: 36, max: 39, weight: 30 },
      { species: 'yakkodako', min: 36, max: 39, weight: 20 },
      { species: 'birisuzume', min: 36, max: 39, weight: 20 },
      { species: 'tamategame', min: 36, max: 39, weight: 15 },
      { species: 'toudaimori', min: 37, max: 40, weight: 10 },
      { species: 'kazebukuro', min: 38, max: 40, weight: 5 },
    ],
  } as Encounters,
  sea7Symbol: {
    species: 'shiokaze', level: 45,
    text: 'こじまの すなはまで おおきな\nモンスターが ひなたぼっこを している！',
  } as SymbolSpec,
  /** ツキミヤの いしぶみの にわ（ゴーストと エスパー） */
  tsukimiya: {
    grass: [
      { species: 'bonbori', min: 36, max: 39, weight: 25 },
      { species: 'kujiko', min: 36, max: 39, weight: 20 },
      { species: 'tsukimidango', min: 36, max: 40, weight: 18 },
      { species: 'kokeshin', min: 37, max: 40, weight: 15 },
      { species: 'fuuriri', min: 37, max: 40, weight: 15 },
      { species: 'kageegitsune', min: 38, max: 40, weight: 4 },
      { species: 'yomiakari', min: 39, max: 40, weight: 3 },
    ],
  } as Encounters,
  kagamimori: {
    species: 'kagamimori', level: 50,
    text: 'ふるい かがみの なかから\nはがねの もりびとが あらわれた！',
  } as SymbolSpec,
  /** 大遺跡の そと（草むら） */
  ruins: {
    grass: [
      { species: 'koumorigasa', min: 40, max: 43, weight: 15 },
      { species: 'fuuriri', min: 40, max: 43, weight: 12 },
      { species: 'kujiko', min: 40, max: 43, weight: 12 },
      { species: 'tsukimidango', min: 40, max: 43, weight: 12 },
      { species: 'bonbori', min: 40, max: 42, weight: 10 },
      { species: 'kokeshin', min: 40, max: 43, weight: 10 },
      { species: 'kageegitsune', min: 41, max: 44, weight: 9 },
      { species: 'runemask', min: 42, max: 44, weight: 6 },
      { species: 'tekage', min: 30, max: 31, weight: 4 },
      { species: 'kintsugi', min: 42, max: 44, weight: 4 },
      { species: 'karamusha', min: 42, max: 44, weight: 3 },
      { species: 'tsukigane', min: 43, max: 45, weight: 3 },
    ],
  } as Encounters,
  /** ルーンの しんでんの なか（石の床） */
  ruinsIn: {
    cave: [
      { species: 'koumorigasa', min: 40, max: 44, weight: 20 },
      { species: 'runrun', min: 40, max: 43, weight: 14 },
      { species: 'kageegitsune', min: 41, max: 44, weight: 10 },
      { species: 'zenmaiko', min: 34, max: 35, weight: 10 },
      { species: 'bonbori', min: 40, max: 43, weight: 10 },
      { species: 'runemask', min: 42, max: 45, weight: 9 },
      { species: 'karakurimaru', min: 42, max: 45, weight: 6 },
      { species: 'tsukigane', min: 42, max: 45, weight: 6 },
      { species: 'kintsugi', min: 42, max: 45, weight: 6 },
      { species: 'karamusha', min: 41, max: 44, weight: 5 },
      { species: 'yoroiko', min: 28, max: 29, weight: 4 },
    ],
  } as Encounters,
  ruinsSymbol: {
    species: 'tsukigane', level: 47,
    text: 'こけむした おおきな かねが\nひとりでに なりだした！',
  } as SymbolSpec,
  /** 天の橋（雲の上の草むら） */
  sky: {
    grass: [
      { species: 'raiun', min: 43, max: 47, weight: 18 },
      { species: 'kazebukuro', min: 43, max: 47, weight: 15 },
      { species: 'konpei', min: 42, max: 45, weight: 15 },
      { species: 'oriko', min: 42, max: 45, weight: 12 },
      { species: 'mokumoku', min: 34, max: 35, weight: 10 },
      { species: 'kazamidori', min: 44, max: 47, weight: 8 },
      { species: 'hagoromo', min: 43, max: 46, weight: 8 },
      { species: 'runrun', min: 43, max: 46, weight: 6 },
      { species: 'sorakko', min: 28, max: 29, weight: 4 },
      { species: 'kumotatsu', min: 44, max: 47, weight: 4 },
    ],
  } as Encounters,
  /** アマツシマ（浮島の草むら） */
  amatsushima: {
    grass: [
      { species: 'raiun', min: 45, max: 49, weight: 15 },
      { species: 'kazebukuro', min: 45, max: 49, weight: 12 },
      { species: 'konpei', min: 45, max: 48, weight: 12 },
      { species: 'oriko', min: 45, max: 48, weight: 10 },
      { species: 'houkiboshi', min: 46, max: 50, weight: 6 },
      { species: 'abekobe', min: 46, max: 50, weight: 6 },
      { species: 'kumotatsu', min: 46, max: 50, weight: 6 },
      { species: 'senbazuru', min: 46, max: 49, weight: 5 },
      { species: 'jaodori', min: 47, max: 50, weight: 5 },
      { species: 'matsuryu', min: 47, max: 50, weight: 5 },
      { species: 'kiraboshi', min: 47, max: 49, weight: 4 },
      { species: 'tenkuuki', min: 46, max: 49, weight: 4 },
      { species: 'tamahanabi', min: 46, max: 49, weight: 4 },
      { species: 'kanabou', min: 47, max: 50, weight: 3 },
      { species: 'yakkodako', min: 45, max: 48, weight: 3 },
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

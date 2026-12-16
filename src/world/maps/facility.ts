/**
 * クリア後: バトル施設「かざしるべの やかた」（アマツシマの にしの こじま）。
 *  - kazashirube: そとの こじま（アマツシマの にしの はしから わたる。クリアまでは みはりが とおさない）。やかたの 絵は 専用（buildings/kazashirube.png）
 *  - kazashirube_lobby: ロビー（うけつけ・きろくの いた・こうかんがかり・いこいのいえの かかり・パソコン）
 *  - kazashirube_hall: バトルルーム（しんぱんの まえで しょうぶ。あいては うえから あるいて くる）
 * イベントの ながれは src/script/facility.ts（ここからは 動的 import で よぶ）。
 * 本編（ミハテ）の クリア後は 何年も あとの アマツシマ（sg_amatsushima）から わたる 写し（facilityMaps('sg_', …)。
 * src/world/mihate/postgame/soratsugi.ts）。写しの ロビーには「ミハテの ルール」の うけつけ（そくずいんの ひと）が いる。
 */
import { FACILITY_NAME } from '../../data/facility';
import type { MapDef, Script } from '../types';
import { healScript, pcScript } from './common';

/** 立たない フラグ（バトルルームの あいては イベントで 出す） */
const NEVER = 'facility_never';

const flow = () => import('../../script/facility');
const desk: Script = async (s) => (await flow()).deskScript(s);
const deskMihate: Script = async (s) => (await flow()).deskScript(s, 'mihate');
const clerk: Script = async (s) => (await flow()).clerkScript(s);
const trainerDesk: Script = async (s) => (await flow()).trainerDeskScript(s);
/** きろくの いた: 各ルールの きろくを えらんで みる */
const makeBoard = (mihate: boolean): Script => async (s) => {
  const opts = mihate
    ? ['かざしるべ', 'ミハテの ルール', 'いっぱんせん', 'レンタルバトル', 'てんかいせん', 'やめる']
    : ['かざしるべ', 'いっぱんせん', 'レンタルバトル', 'てんかいせん', 'やめる'];
  const sets = mihate
    ? (['open', 'mihate', 'standard', 'factory', 'ubers'] as const)
    : (['open', 'standard', 'factory', 'ubers'] as const);
  const c = await s.choose('どの きろくを みますか？', opts);
  if (c >= 0 && c < sets.length) await (await flow()).boardScript(s, sets[c]);
};
const lobbyEnter: Script = async (s) => (await flow()).lobbyEnter(s);
const hallEnter: Script = async (s) => (await flow()).hallEnter(s);

/**
 * やかたの 3 つの マップ（こじま・ロビー・バトルルーム）。prefix は id の 頭、exit は こじまの 東の はしから もどる 場所。
 * mihate: ロビーに「ミハテの ルール」の うけつけを おく（きろくの いたは 各ルールの きろくを えらぶ）
 */
export function facilityMaps(prefix: string, exit: { to: string; x: number; y: number }, mihate = false): MapDef[] {
  const id = (k: string) => `${prefix}${k}`;
  const ISLET: MapDef = {
    id: id('kazashirube'), name: FACILITY_NAME, theme: 'sky', bgm: 'facility', battleBg: 'facility',
    // たてものは 下の ほうに おく（カメラが 下まで さがっても やねが きれないように）
    rows: [
      'CCCCCCCCCCCCCCCCCCCCCCCC',
      'CCCCCCCCCCCCCCCCCCCCCCCC',
      'CCC..................CCC',
      'CC....................CC',
      'CC....................CC',
      'CC....................CC',
      'CC....................CC',
      'CC....................CC',
      'CC....................CC',
      'CC....................CC',
      'CC....................CC',
      'CC...ppppppppppppppppppp',
      'CC...pp....pp.........CC',
      'CC...pp....pp.........CC',
      'CCC..pp....pp........CCC',
      'CCCC.......pp.......CCCC',
      'CCCCCCCCCCCCCCCCCCCCCCCC',
      'CCCCCCCCCCCCCCCCCCCCCCCC',
    ],
    objects: [
      { kind: 'building', x: 8, y: 5, sprite: 'kazashirube', to: id('kazashirube_lobby'), tx: 7, ty: 8 },
      { kind: 'sign', x: 14, y: 12, style: 'post', text: mihate
        ? `${FACILITY_NAME}\nシングルでも ダブルでも、 ミハテの ルールでも！`
        : `${FACILITY_NAME}\nシングルでも ダブルでも どこまで かちぬけるか！` },
      { kind: 'decor', x: 7, y: 10, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 16, y: 10, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 5, y: 4, sprite: 'statue', solid: true, text: 'かざみの はねを かかげた せきぞう。\nかぜの むきを みる やかたの しるし。' },
      { kind: 'decor', x: 18, y: 4, sprite: 'statue', solid: true, text: 'かざみの はねを かかげた せきぞう。\nかぜの むきを みる やかたの しるし。' },
      { kind: 'decor', x: 3, y: 9, sprite: 'flowerbed' },
      { kind: 'decor', x: 18, y: 13, sprite: 'flowerbed' },
      { kind: 'decor', x: 7, y: 13, sprite: 'bench', solid: true },
      { kind: 'npc', x: 16, y: 13, sprite: 'ace_f', facing: 'left', move: 'look', text: 'あるじの ミカゼさんは\nれんしょうを かさねた ひとの まえにだけ あらわれるの。' },
      { kind: 'npc', x: 4, y: 7, sprite: 'oldman', facing: 'right', move: 'look', text: 'レベルが そろうと そだての うでまえが\nそのまま でるのじゃ。 どりょくちと せいかくが ものを いう。' },
    ],
    warps: [
      { x: 23, y: 11, to: exit.to, tx: exit.x, ty: exit.y, facing: 'right' },
    ],
  };

  const pwtDesk: Script = async (s) => (await import('../../script/tournament')).pwtDeskScript(s);
  const teamDesk: Script = async (s) => (await import('../../script/tournament')).teamDeskScript(s);
  const rankedDesk: Script = async (s) => (await import('../../script/ranked')).rankedDeskScript(s);

  // ------------------------------------------------------------ ロビー
  const LOBBY: MapDef = {
    id: id('kazashirube_lobby'), name: FACILITY_NAME, theme: 'indoor', bgm: 'facility', indoor: true, onEnter: lobbyEnter,
    rows: [
      '||||||||||||||||',
      '||||||||||||||||',
      '|||ttt|t||ttt|||',
      '|ttKKKttttKKKtt|',
      '|tttttttttttttt|',
      '|tttttttttttttt|',
      '|tttttttttttttt|',
      '|tttttttttttttt|',
      '|ttttttmttttttt|',
      '||||||||||||||||',
    ],
    objects: [
      { kind: 'npc', id: 'desk', x: 4, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: desk },
      { kind: 'npc', id: 'desk_pwt', x: 5, y: 2, sprite: 'ace_f', facing: 'down', move: 'still', script: pwtDesk },
      { kind: 'npc', id: 'desk_ranked', x: 8, y: 3, sprite: 'ace_m', facing: 'down', move: 'still', script: rankedDesk },
      { kind: 'npc', id: 'team_desk', x: 10, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: teamDesk },
      { kind: 'npc', id: 'clerk', x: 11, y: 2, sprite: 'lass', facing: 'down', move: 'still', script: clerk },
      { kind: 'npc', id: 'trainer_desk', x: 12, y: 2, sprite: 'oldman', facing: 'down', move: 'still', script: trainerDesk },
      { kind: 'decor', x: 7, y: 2, sprite: 'sign_board', solid: true, script: makeBoard(mihate) },
      // 「ミハテの ルール」の うけつけ（本編の 写しだけ）
      ...(mihate ? [{ kind: 'npc' as const, id: 'desk_mihate', x: 3, y: 2, sprite: 'scientist', facing: 'down' as const, move: 'still' as const, script: deskMihate }] : []),
      { kind: 'npc', x: 14, y: 5, sprite: 'nurse', facing: 'left', move: 'still', script: healScript },
      { kind: 'decor', x: 1, y: 5, sprite: 'pc_terminal', solid: true, script: pcScript },
      { kind: 'decor', x: 1, y: 3, sprite: 'plant', solid: true },
      { kind: 'decor', x: 14, y: 3, sprite: 'plant', solid: true },
      { kind: 'decor', x: 6, y: 5, sprite: 'rug' },
      { kind: 'decor', x: 1, y: 7, sprite: 'sofa', solid: true },
      { kind: 'npc', x: 11, y: 6, sprite: 'ace_m', facing: 'left', move: 'look', text: 'みぎの カウンターでは チームほぞん・BPこうかん・\nきたえやさんの もちもの そうびまで ぜんぶ できるんだ！' },
    ],
    warps: [{ x: 7, y: 8, to: id('kazashirube'), tx: 12, ty: 11, facing: 'down' }],
  };

  // ------------------------------------------------------------ バトルルーム
  const HALL: MapDef = {
    id: id('kazashirube_hall'), name: FACILITY_NAME, theme: 'indoor', bgm: 'facility', indoor: true, noFollower: true, battleBg: 'facility', onEnter: hallEnter,
    rows: [
      '|||||||||||||',
      '|||||||||||||',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|ttttttttttt|',
      '|||||||||||||',
    ],
    objects: [
      { kind: 'npc', id: 'foe', x: 6, y: 3, sprite: 'ace_m', facing: 'down', move: 'still', showIf: NEVER },
      { kind: 'npc', id: 'judge', x: 2, y: 4, sprite: 'guard', facing: 'right', move: 'still', text: 'しょうぶの あいだは しずかに！' },
      { kind: 'decor', x: 1, y: 2, sprite: 'statue', solid: true },
      { kind: 'decor', x: 11, y: 2, sprite: 'statue', solid: true },
      { kind: 'decor', x: 1, y: 7, sprite: 'lantern', solid: true },
      { kind: 'decor', x: 11, y: 7, sprite: 'lantern', solid: true },
    ],
  };

  return [ISLET, LOBBY, HALL];
}

export const MAPS: MapDef[] = facilityMaps('', { to: 'amatsushima', x: 1, y: 19 });

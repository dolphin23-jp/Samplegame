/** パイロット用の 3 種（名前・タイプは仮）。本番の種族データは体験版で JSON に移す。 */
import type { CryParams } from '../audio/cry';

export interface PilotSpecies {
  id: string;
  name: string;
  types: string[];
  cry?: Partial<CryParams>;
  moves: { name: string; power: number; type: string }[];
}

export const PILOT_SPECIES: Record<string, PilotSpecies> = {
  watabo: {
    id: 'watabo', name: 'ワタボウシ', types: ['くさ'],
    cry: { base: 880, contour: [1, 1.35, 1.1], dur: 0.38, duty: 0.25, chirps: 2, growl: 0 },
    moves: [{ name: 'わたあたり', power: 40, type: 'ノーマル' }, { name: 'はっぱカッター', power: 50, type: 'くさ' }],
  },
  shiokaze: {
    id: 'shiokaze', name: 'シオカゼ', types: ['みず', 'ドラゴン'],
    cry: { base: 330, contour: [1, 1.6, 1.2, 0.8], dur: 0.7, duty: 0.5, chirps: 1, growl: 0.25, vibRate: 14, vibDepth: 0.08 },
    moves: [{ name: 'しおふき', power: 50, type: 'みず' }, { name: 'うずしおのきば', power: 65, type: 'ドラゴン' }],
  },
  runemask: {
    id: 'runemask', name: 'ルーンマスク', types: ['いわ', 'エスパー'],
    cry: { base: 165, contour: [1, 0.9, 1.4, 0.6], dur: 0.9, duty: 0.125, chirps: 3, growl: 0.5, vibRate: 30, vibDepth: 0.05 },
    moves: [{ name: 'いしのまなざし', power: 60, type: 'いわ' }, { name: 'ルーンのひかり', power: 70, type: 'エスパー' }],
  },
};

/**
 * 主人公の 見た目（地方ごと）。体験版（ソラツギ）は 赤い帽子の 子、本編（ミハテ）は 見習い測図師（つばの 広い 帆布の 帽子・
 * 紺の 上着・かばん。STORY.md §3.2）。フィールドの 歩く 絵・のりもの・滑空・戦闘の 背中・トレーナーカードは ここで えらぶ。
 */
import type { Campaign } from '../world/campaign';

export interface PlayerLook {
  /** 歩く 絵の 名前（'player' は public/sprites/field/player.png、ほかは field/chars/<char>.png） */
  char: string;
  /** 戦闘の 背中の 絵（public/sprites/trainers/<back>.png） */
  back: string;
  /** 歩く 絵の ファイル（public/ から） */
  fieldPath: string;
}

const LOOKS: Record<Campaign, PlayerLook> = {
  soratsugi: { char: 'player', back: 'player_back', fieldPath: 'sprites/field/player.png' },
  mihate: { char: 'mh_player', back: 'mh_player_back', fieldPath: 'sprites/field/chars/mh_player.png' },
};

/** その 地方の 主人公の 絵（知らない 地方は 体験版の 絵） */
export function playerLook(campaign: Campaign | undefined): PlayerLook {
  return (campaign && LOOKS[campaign]) || LOOKS.soratsugi;
}

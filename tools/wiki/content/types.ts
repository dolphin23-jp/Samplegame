/**
 * 攻略ページの 手で 書く 文の 形。文の 中の {種類:id} は ページで リンクや 数に かわる（tests/wikiExport.test.ts が id を しらべる）。
 *   {map:id} マップ  {tr:id} トレーナー  {item:id} 道具  {sp:id} 種族  {q:id} 依頼  {badge:id} 証  {move:id} 技  {ab:id} 特性
 *   {price:item} 道具の ねだん  {lv:trainer} トレーナーの いちばん 高い レベル（{lv:trainer@3} は 証 3 この ときの 段）
 *   {goal:c:key} つぎの 目あて（c は trial か mihate）  {pz:id} しかけの 解説  {num:名前} collect.ts が 出す 数（boxCount など）
 *   {g:id} ガイドの ページ  {tp:type} タイプの 名前（fire など）
 * 数（レベル・ねだん）は 手で 書かずに {lv:…}・{price:…} で データから ひく。
 */
import type { IceSpec } from '../solve';
import type { CharacterDef } from './characters';
import type { StoryArchive } from './storyDetail';

export type Camp = 'trial' | 'mihate';

export interface Chapter {
  id: string;
  title: string;
  /** あかしの 数の めやす など */
  badges?: string;
  /** はじめに 読む 文 */
  intro: string[];
  /** この 章の つぎの 目あて（GoalDef の キー。collect.ts の goalKey）。並べた 順に 解説を 出す */
  goals: string[];
  /** この 章の 区域（CampaignDef の 区域 id。体験版は ch0〜ch3）。マップ・トレーナー・道具の 表を データから 出す */
  areas: string[];
  /** この 章の ボス（トレーナーの id） */
  bosses?: string[];
  /** うしろに つける 文（コツ・よりみち） */
  notes?: string[];
  /** ネタバレを ふくむ 文（たたんで 出す） */
  spoilers?: { title: string; text: string[] }[];
  /** くわしい 手引き（みち順・つかまえたい モンスター・わすれもの・よりみち・レベルの めやす）。index.ts が route.ts から つなぐ */
  extra?: { title: string; text: string[] }[];
}

export interface Puzzle {
  id: string;
  c: Camp;
  map: string;
  title: string;
  /** いる 道具・時間 など */
  need?: string;
  /** しくみの 説明 */
  how: string[];
  /** こたえ（手順） */
  steps: string[];
  /** データから つくった こたえ（solve.ts）も その マップの ぶん 出す */
  auto?: boolean;
  /** こおりの すべりかたを けいさんする 入口と 出口（solve.ts の iceRoute） */
  ice?: (IceSpec & { label: string })[];
  /** 地図で しるしを つける マス */
  hi?: [number, number][];
  /** 通しプレイの 台本（tools/dev/pt/<名前>.mjs）で この 手順を たしかめた。tests/wikiExport.test.ts が ファイルを しらべる */
  verified?: string;
}

export interface Faq { q: string; a: string[] }

export interface Section {
  id: string;
  title: string;
  text: string[];
  /** たたんで 出す（ネタバレ） */
  spoiler?: boolean;
  /** 手で 書く 表（セルの 中も {種類:id} が つかえる） */
  head?: string[];
  rows?: string[][];
  /** かじょうがき */
  list?: string[];
  /** collect.ts が データから つくる 表の 名前（guideAuto） */
  auto?: string;
}

/** ガイドの ページ（つかまえかた・そだてかた・せかい など） */
export interface Guide {
  id: string;
  title: string;
  /** ならべる まとまり（「あそびの しくみ」「やりこみ」「せかい」 など） */
  group: string;
  /** いちらんに 出す ひとこと */
  sum: string;
  lead: string[];
  sections: Section[];
}

export interface Content {
  guide: Section[];
  walk: Record<Camp, Chapter[]>;
  /** 目あてごとの 手順（'mihate:キー'）。詰まったときの ページと 攻略の 流れの 両方に 出す */
  goalNotes: Record<string, string[]>;
  puzzles: Puzzle[];
  faq: Faq[];
  lore: { n: number; title: string; where: string; phrase: string; map?: string }[];
  /** 区域の ひとこと（'mihate:区域id'） */
  areaNotes: Record<string, string>;
  /** しれん（あかしの id）ごとの しるべもりと しかけ */
  trials: Record<string, { leader?: string; puzzle?: string; text?: string[] }>;
  /** 台本で ばしょが きまらない トレーナーの ばしょ */
  trainerWhere: Record<string, { map: string; note: string }[]>;
  facilityNotes: { intro: string[]; facility: string[]; utsuroi: string[]; train: string[]; more: Section[] };
  collectNotes: Record<string, string[]>;
  /** ガイドの ページ */
  guides: Guide[];
  /** ボスの たたかいかた（トレーナーの id） */
  bossNotes: Record<string, string[]>;
  /** マップの ひとこと（マップの id） */
  mapNotes: Record<string, string[]>;
  /** 依頼の コツ（依頼の id） */
  questNotes: Record<string, string[]>;
  /** キャラクターいちらん（characters.ts） */
  characters: CharacterDef[];
  /** ストーリー詳細アーカイブ（storyDetail.ts） */
  storyArchive: Record<Camp, StoryArchive>;
}

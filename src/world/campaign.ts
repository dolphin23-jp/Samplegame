/**
 * 地方（campaign）の 名前と はじめの 場所。セーブ（save/save.ts）からも よむので、ここは かるく たもつ
 * （マップ・トレーナーなど 重い ものの 登録は world/index.ts の CAMPAIGNS）。
 *  - soratsugi: 体験版（ソラツギ地方）。いまの マップ・トレーナーを そのまま つかう
 *  - mihate: 本編（ミハテ地方）。遊べるように なるまでは タイトルで「じゅんびちゅう」と 出して えらべない
 */
export type Campaign = 'soratsugi' | 'mihate';

export const CAMPAIGN_IDS: readonly Campaign[] = ['soratsugi', 'mihate'];

/** 古い セーブ（v1・v2）は みな 体験版 */
export const DEFAULT_CAMPAIGN: Campaign = 'soratsugi';

/** ミハテの 旅が 遊べるように なったら true に する（タイトルの「はじめから」で えらべる） */
export const MIHATE_READY = false;

type Dir = 'up' | 'down' | 'left' | 'right';

export interface CampaignInfo {
  id: Campaign;
  /** タイトルの スロットに 出す みじかい 名前 */
  short: string;
  /** 「はじめから」で えらぶ ときの 名前 */
  label: string;
  /** えらんでいる ときの せつめい（1 行） */
  help: string;
  /** はじめから えらべるか */
  ready: boolean;
  /** あたらしく はじめた ときの 場所 */
  start: { map: string; x: number; y: number; facing: Dir };
  /** 全滅した ときに もどる 場所（さいしょ） */
  respawn: { map: string; x: number; y: number };
}

export const CAMPAIGN_INFO: Record<Campaign, CampaignInfo> = {
  soratsugi: {
    id: 'soratsugi',
    short: 'ソラツギ',
    label: 'ソラツギの たび（たいけんばん）',
    help: 'さとやまの むらから そらの しまへ。 たいけんばんの ぼうけん',
    ready: true,
    start: { map: 'home_2f', x: 4, y: 4, facing: 'down' },
    respawn: { map: 'satoyama', x: 10, y: 12 },
  },
  mihate: {
    id: 'mihate',
    short: 'ミハテ',
    label: 'ミハテの たび',
    help: 'ちずに ない しまじまへ。 あたらしい ちほうの たび',
    ready: MIHATE_READY,
    // 仮の 場所（ミハテの マップ src/world/mihate/ が できたら おきかえる）
    start: { map: 'mihate_home', x: 4, y: 4, facing: 'down' },
    respawn: { map: 'mihate_home', x: 4, y: 4 },
  },
};

export function isCampaign(v: unknown): v is Campaign {
  return typeof v === 'string' && (CAMPAIGN_IDS as readonly string[]).includes(v);
}

/** タイトルで えらべるか（じゅんびちゅう の 地方は えらべない） */
export function campaignReady(c: Campaign): boolean {
  return CAMPAIGN_INFO[c].ready;
}

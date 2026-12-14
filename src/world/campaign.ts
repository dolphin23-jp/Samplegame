/**
 * 地方（campaign）の 名前と はじめの 場所。セーブ（save/save.ts）からも よむので、ここは かるく たもつ
 * （マップ・トレーナーなど 重い ものの 登録は world/index.ts の CAMPAIGNS）。
 *  - soratsugi: 体験版（ソラツギ地方）。いまの マップ・トレーナーを そのまま つかう
 *  - mihate: 本編（ミハテ地方）。いまは 縦切り（第3幕の おわり → トオミじまの さきまで）。区域が そろうまでは「とちゅうまで」と 出す
 */
export type Campaign = 'soratsugi' | 'mihate';

export const CAMPAIGN_IDS: readonly Campaign[] = ['soratsugi', 'mihate'];

/** 古い セーブ（v1・v2）は みな 体験版 */
export const DEFAULT_CAMPAIGN: Campaign = 'soratsugi';

/** ミハテの 旅を タイトルの「はじめから」で えらべるか（縦切りから えらべる） */
export const MIHATE_READY = true;

/** ミハテの 区域が ぜんぶ そろったら true（図鑑の 出現しらべなど。縦切りの あいだは false） */
export const MIHATE_COMPLETE = false;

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
    label: 'ミハテの たび（とちゅうまで）',
    help: 'ちずに ない しまじまへ。 いまは トオミじまの さきまで',
    ready: MIHATE_READY,
    // ニイハリむらの じぶんの へや（src/world/mihate/niihari.ts）。たおれたら 1かいの おばあちゃんの そば
    start: { map: 'niihari_home_2f', x: 4, y: 4, facing: 'down' },
    respawn: { map: 'niihari_home_1f', x: 4, y: 5 },
  },
};

export function isCampaign(v: unknown): v is Campaign {
  return typeof v === 'string' && (CAMPAIGN_IDS as readonly string[]).includes(v);
}

/**
 * ミハテを ためしに えらべるか（MIHATE_READY の まえでも）。URL に ?mihate が ある とき、
 * または かいはつ用の サーバー（npm run dev）で うごいている とき。テストでは MIHATE_READY の とおり。
 */
export function mihatePreview(): boolean {
  if (MIHATE_READY) return true;
  const search = typeof location !== 'undefined' ? location.search : '';
  if (/[?&]mihate\b/.test(search)) return true;
  const env = (import.meta as { env?: { DEV?: boolean; MODE?: string } }).env;
  return !!env?.DEV && env.MODE !== 'test';
}

/** タイトルで えらべるか（じゅんびちゅう の 地方は えらべない。ミハテは mihatePreview でも えらべる） */
export function campaignReady(c: Campaign): boolean {
  if (c === 'mihate') return CAMPAIGN_INFO[c].ready || mihatePreview();
  return CAMPAIGN_INFO[c].ready;
}

/**
 * 主人公の 見た目（地方ごと。src/game/playerLook.ts）: 体験版は 赤い帽子の player、本編（ミハテ）は mh_player。
 */
import { describe, expect, test, vi } from 'vitest';

// 歩く 絵は 読みこみ中の まま（読みこみ中に なにを 返すかを 見る）
vi.mock('../src/engine/assets', async (orig) => ({
  ...(await orig<typeof import('../src/engine/assets')>()),
  loadImage: vi.fn(() => new Promise(() => undefined)),
}));

import { playerLook } from '../src/game/playerLook';
import { charSheet, playerSheet, type FieldArt } from '../src/overworld/art';
import { loadImage } from '../src/engine/assets';
import { NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';
import { CAST } from '../src/world/mihate/cast';
import { buildAllRegionManifests } from '../src/world/regions';
import { CAMPAIGN_IDS } from '../src/world/campaign';

const PUBLIC = new Set(Object.keys(import.meta.glob('../public/**/*')).map((k) => k.replace('../public/', '')));
const PNG = import.meta.glob(['../public/sprites/field/player.png', '../public/sprites/field/chars/mh_player.png', '../public/sprites/trainers/*player_back.png'],
  { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** PNG の 幅・高さ（IHDR） */
function pngSize(path: string): { w: number; h: number } | null {
  const url = PNG[`../public/${path}`];
  if (!url) return null;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 1 + 44));
  const u32 = (o: number) => ((b.charCodeAt(o) << 24) | (b.charCodeAt(o + 1) << 16) | (b.charCodeAt(o + 2) << 8) | b.charCodeAt(o + 3)) >>> 0;
  return { w: u32(16), h: u32(20) };
}

describe('主人公の 見た目', () => {
  test('体験版は 赤い帽子の 絵、ミハテは 見習い測図師の 絵', () => {
    expect(playerLook('soratsugi')).toEqual({ char: 'player', back: 'player_back', fieldPath: 'sprites/field/player.png' });
    expect(playerLook('mihate')).toEqual({ char: 'mh_player', back: 'mh_player_back', fieldPath: 'sprites/field/chars/mh_player.png' });
    // 地方が わからない（古い セーブ・作りかけ）ときは 体験版の 絵
    expect(playerLook(undefined)).toEqual(playerLook('soratsugi'));
  });

  test('どの 地方の 絵も ファイルが あり、歩く 絵は 32×48 × 12 コマ、背中は 高さ 156', () => {
    for (const c of CAMPAIGN_IDS) {
      const l = playerLook(c);
      expect(PUBLIC.has(l.fieldPath), l.fieldPath).toBe(true);
      expect(pngSize(l.fieldPath), l.fieldPath).toEqual({ w: 384, h: 48 });
      expect(pngSize(`sprites/trainers/${l.back}.png`)?.h, l.back).toBe(156);
      expect(TRAINER_SPRITES as readonly string[]).toContain(l.back);
      if (l.char !== 'player') expect(NPC_SPRITES as readonly string[]).toContain(l.char);
    }
  });

  test('CAST の 主人公は ミハテの 絵を 指す', () => {
    expect(CAST.player.char).toBe(playerLook('mihate').char);
    expect(CAST.player.trainer).toBe(playerLook('mihate').back);
  });

  test('ミハテの 主人公の 絵は ミハテの 地方の 一覧に 入り、ソラツギには 入らない', () => {
    const ms = buildAllRegionManifests([...PUBLIC].map((path) => ({ path, bytes: 1, rev: 'x' })));
    const files = (id: string) => new Set(ms.find((m) => m.manifest.id === id)!.manifest.files.map((f) => f.path));
    const mihate = files('mihate');
    const sora = files('soratsugi');
    const has = (m: Set<string>, p: string) => m.has(p);
    expect(has(mihate, 'sprites/field/chars/mh_player.png')).toBe(true);
    expect(has(mihate, 'sprites/trainers/mh_player_back.png')).toBe(true);
    expect(has(sora, 'sprites/field/chars/mh_player.png')).toBe(false);
    expect(has(sora, 'sprites/trainers/mh_player_back.png')).toBe(false);
  });

  test('フィールドの 絵: 体験版は いつもの 絵、ミハテは mh_player（読みこみ中は 体験版の 絵で 待つ）', () => {
    const player = { id: 'player' } as unknown as HTMLImageElement;
    const npc = { id: 'npc' } as unknown as HTMLImageElement;
    const art = { player, npc } as unknown as FieldArt;
    expect(playerSheet(art, 'soratsugi')).toBe(player);
    expect(loadImage).not.toHaveBeenCalled();
    expect(playerSheet(art, 'mihate')).toBe(player);
    expect(loadImage).toHaveBeenCalledWith('sprites/field/chars/mh_player.png');
    // ほかの 人は これまでどおり 手持ちの 人の 絵で 待つ
    expect(charSheet(art, 'mh_kei')).toBe(npc);
  });
});

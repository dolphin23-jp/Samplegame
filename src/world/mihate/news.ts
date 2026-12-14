/**
 * まちの けいじばん（モトイ・ヨツツジ）: きょうの 大量発生を しらせる（docs/v2/FEATURES.md §8。world/outbreaks.ts）。
 * クリアの あとは うろつく ホシヨミの うわさも のせる（postgame2/hoshiyomi.ts。その 日の 場所の なまえ）。
 * world/outbreaks.ts は mihate/index.ts を よむので、ここでは あとから よみこむ（循環を さける）。
 */
import type { Script } from '../types';

export function newsBoard(town: string): Script {
  return async (s) => {
    await s.say(`${town}の けいじばん。\nたびびとへの おしらせが はってある。`);
    const { outbreakLines } = await import('../outbreaks');
    const lines = await s.ext(({ game }) => outbreakLines(game.save));
    const { hoshiyomiRumor } = await import('./postgame2/hoshiyomi');
    const rumor = await s.ext(({ game }) => hoshiyomiRumor(game.save, s.clock().day));
    if (rumor) {
      await s.say('『よぞらの うわさ』');
      await s.say(`『${rumor}』`);
    }
    if (!lines.length) {
      if (rumor) return;
      await s.say('『きょうは とくに かわった\nうわさは ありません』');
      return;
    }
    await s.say('『きょうの たいりょう はっせい』');
    for (const l of lines) await s.say(`『${l}』`);
    await s.say('あした には べつの ところに\nかわって いるかも しれない。');
  };
}

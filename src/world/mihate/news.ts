/**
 * まちの けいじばん（モトイ・ヨツツジ）: きょうの 大量発生を しらせる（docs/v2/FEATURES.md §8。world/outbreaks.ts）。
 * world/outbreaks.ts は mihate/index.ts を よむので、ここでは あとから よみこむ（循環を さける）。
 */
import type { Script } from '../types';

export function newsBoard(town: string): Script {
  return async (s) => {
    await s.say(`${town}の けいじばん。\nたびびとへの おしらせが はってある。`);
    const { outbreakLines } = await import('../outbreaks');
    const lines = await s.ext(({ game }) => outbreakLines(game.save));
    if (!lines.length) {
      await s.say('『きょうは とくに かわった\nうわさは ありません』');
      return;
    }
    await s.say('『きょうの たいりょう はっせい』');
    for (const l of lines) await s.say(`『${l}』`);
    await s.say('あした には べつの ところに\nかわって いるかも しれない。');
  };
}

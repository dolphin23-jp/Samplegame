/**
 * 第1幕の おわりと 中盤（docs/v2/STORY.md §5・§7、WORLD.md §4.6〜§4.7）。
 *  - 第1幕の おわり: モトイの おおはしで ケイ（2かいめ）→ そくずいんで ほうこく（しるべの すず）→ きたもんが ひらく
 *    （モトイの マップに くみこむ。act1end.ts）
 *  - 中盤: かわぞいみち → ヒトスジの わたし（きりで むこうぎしが きえる・ダブル）→ ヒトスジがわ（きりの わたり）→ だんだんざか
 *  - ハブ 2: ヨツツジ（いちば・てあわせじょ・ぶんしょ・あずかりや）。にし・ひがし・きたの もんは まだ とおれない
 */
import type { MihateArea } from '../index';
import { LMC } from './flags';
import { HITOSUJI } from './hitosuji';
import { CHUUBAN_GOALS, CHUUBAN_QUESTS } from './quests';
import { DAYCARE_QUESTS } from './daycare';
import { SOKUSEN6 } from './sokusen6';
import { SOKUSEN7 } from './sokusen7';
import { CHUUBAN_TRAINERS, YOTSU_DOJO_TRAINERS } from './trainers';
import { WATASHI, WATASHI_ROOMS } from './watashi';
import { YOTSUTSUJI } from './yotsutsuji';
import { YOTSUTSUJI_ROOMS } from './yotsutsuji_rooms';

export const MIDPOINT_AREA: MihateArea = {
  id: 'midpoint',
  maps: [SOKUSEN6, WATASHI, ...WATASHI_ROOMS, HITOSUJI, SOKUSEN7],
  trainers: CHUUBAN_TRAINERS,
  quests: [...CHUUBAN_QUESTS, ...DAYCARE_QUESTS],
  goals: CHUUBAN_GOALS,
  landmarks: [LMC.kawazoi, LMC.funatsuki, LMC.hayase, LMC.ishibumi, LMC.miharashi],
};

export const YOTSUTSUJI_AREA: MihateArea = {
  id: 'yotsutsuji',
  maps: [YOTSUTSUJI, ...YOTSUTSUJI_ROOMS],
  trainers: YOTSU_DOJO_TRAINERS,
  landmarks: [LMC.hiroba, LMC.furuimon, LMC.miharidai, LMC.ooyane, LMC.makiba],
};

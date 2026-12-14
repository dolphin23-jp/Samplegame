/**
 * ネユキの もり・シラカバむら・しらかばみち・きたのねみち・こおりの みずうみ の 地面（MapDef.groundTex）。
 * 道（=）は 土では なく、ふみかためた 雪の みち（あしあと・そりの あと・すこし とけた ところ）。見た目だけ
 */
import type { MapDef } from '../../types';

export const SNOW_GROUND: NonNullable<MapDef['groundTex']> = { path: 'snowpath' };

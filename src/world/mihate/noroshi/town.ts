/**
 * ノロシ（`noroshi`。48×52。docs/v2/WORLD.md §4.12・STORY.md §2.5・§5.5）。ハブ3。霧の うみに 面した がけの 上の のろし台の まち。
 *  - うえの だん（x=19〜47）: のろし台（北西）・院の ぜんせんじょ と やどや（北東）・いこいのいえ・よろずや・てあわせじょ（南東）
 *  - したの だん（x=6〜16）: みなと。がけ（x=17・18）の 階段（y=30・31）で おりる。かざうけの とびだし台で とびおりも できる
 *  - ゆうがた〜よる: のろし台に 火が 入り、霧の うみに ひかりの みち（light_road）が にしへ のびる
 *  - 霧の 日（天気 fog）: したの だんが まよい霧（はりばこで ぬける。game/fog.ts の when）
 * つながり:
 *  - みなみ（28・29, 51）→ きりの とうげ（sokusen12）、南東（42・43, 51）→ きたのねみち（sokusen11）
 *  - みなとの さんばし（0, 30・31）→ ミシラズの うみ（mishirazu の from_noroshi）
 *  - ひがしの みち（47, 24・25）→ あまのふち（amanofuchi の from_noroshi）
 *  - きたの みさき（29・30, 0）→ トオミじま（toomi の from_noroshi。mh_toomi_revealed まで 霧で もどされる）
 * 第3幕の おわり（C6・C8・C10。../climax/noroshi.ts）: 霧の あいだ（mh_noroshi_fog 〜 mh_kiri_calmed）は 天気が ずっと 霧で、
 * のろしの 火（ひかりの みち）が きえ、まちの 人は まちの なまえを おもいだせない。みなと・やど・いこいのいえ・さんばしは そのまま つかえる
 */
import type { FogDef, MapDef, MapObj, Script, ScriptCtx } from '../../types';
import { CAST, talk } from '../cast';
import { approach, item, person, prop, sign } from '../hatenashi/common';
import { Grid, noise, smooth } from '../hatenashi/grid';
import { newsBoard } from '../news';
import { MH_FLAGS as F } from '../story';
import { CL, fogNow } from '../climax/flags';
import { NOROSHI_CLIMAX_OBJECTS, noroshiClimaxEnter } from '../climax/noroshi';
import { LATER, LMN, NO } from './flags';

const W = 48;
const H = 52;
const M = 'noroshi';

/** したの だん（みなと）の まよい霧（霧の 日だけ） */
export const HARBOR_FOG = { x: 6, y: 20, w: 11, h: 27 };
export const HARBOR_FOG_START = { x: 16, y: 30 };
export const HARBOR_FOG_ROUTE = 'lll' + 'dddd' + 'llll' + 'uuuuuuu' + 'lll' + 'ddd';
/**
 * きたの みさきの 霧（トオミじまが あらわれる まで、どこへ ふみだしても もどされる）。
 * 絵の 霧は ふちから 3 マスかけて こくなるので、まわりの うみと 地図の そとまで ひろげて 北ほど こく 見せる
 */
export const CAPE_FOG = { x: 26, y: -3, w: 8, h: 8 };

function terrain(): string[] {
  const g = new Grid(W, H, '~');
  // うえの だん
  g.rect(19, 6, W - 19, H - 6, '.');
  g.paint(',', (x, y) => x >= 19 && y >= 6 && smooth(x, y, 4, 1301) > 0.6, '.');
  g.paint('*', (x, y) => x >= 19 && y >= 6 && noise(x, y, 1302) > 0.97, '.,');
  // ふちの 木（ひがし・みなみ）
  g.paint('T', (x, y) => x >= 19 && y >= 6 && (x >= W - 2 || y >= H - 2 || (x >= W - 3 && noise(x, y, 1303) > 0.5)), '.,*');
  // がけ（うえの だん と みなと の あいだ）。上から 見ると たての がけは 見えないので、
  // がけの したを いわ、がけの うえを さくに して さかいめを 見せる
  g.rect(17, 6, 1, H - 6, 'o').rect(18, 6, 1, H - 6, '#');
  // みなと（したの だん）
  g.rect(6, 20, 11, 27, 's');
  g.rect(0, 47, 17, 5, 'o');
  g.rect(6, 22, 1, 23, 'p');
  // さんばし（にし。ミシラズの うみへ）。さんばしの まわりは いわ（さんばしの はし から しか 出られない）
  g.rect(0, 30, 6, 2, 'b');
  g.rect(0, 27, 2, 3, 'o').rect(0, 32, 2, 3, 'o');
  g.rect(2, 40, 4, 1, 'b');
  // みなとの くぼみ（ひびの いわの おく）
  g.rect(7, 47, 5, 4, 'o').rect(8, 48, 3, 2, 's').set(9, 47, 'k');
  // 階段（がけの きりどおし）
  g.rect(17, 30, 2, 2, '=');
  // みち（いしだたみ）
  g.rect(28, 6, 2, H - 6, 'p');
  g.rect(19, 24, W - 19, 2, 'p');
  g.rect(19, 30, 9, 2, 'p');
  g.rect(19, 13, 9, 5, 'p');
  g.rect(30, 14, 16, 2, 'p');
  g.rect(30, 33, 14, 1, 'p');
  g.rect(30, 46, 14, 2, 'p').rect(42, 46, 2, 6, 'p');
  g.rect(19, 38, 3, 5, 'p');
  // とびだし台（がけの ふち → みなと）
  g.set(19, 40, 'G');
  // きたの みさき（トオミじまの ほう）
  g.rect(28, 0, 4, 6, '"').rect(29, 0, 2, 6, '=');
  g.rect(28, 0, 1, 4, 'o').rect(31, 0, 1, 4, 'o');
  return g.rows();
}

// ------------------------------------------------------------ C1 着いた とき
const arrive = async (s: ScriptCtx): Promise<void> => {
  s.set(F.hub3Arrived);
  await s.say('―― しおの においと、\nしろい きりの けはい。');
  await s.say('ここは ノロシ。 きりの うみの\nふちに たつ のろしの まち。');
  await approach(s, 'hakobe_no', 4, ['up', 'right', 'left', 'down']);
  await talk(s, 'hakobe', 'にかっ', '{player}ー！ ついたね、\nノロシ！');
  await talk(s, 'hakobe', 'きらきら', 'みて、 がけの したの みなとの\nむこう。 ぜんぶ きり なんだよ！');
  await approach(s, 'keeper_no', 4, ['right', 'left', 'down', 'up']);
  const n = 'のろしもり';
  await s.say('たびの ひとかい。\nようこそ ノロシへ。', n);
  await s.say('この あたりの きりは\n10ねん まえから こく なった。', n);
  await s.say('むかしは はれた ひに きたの おきに\nトオミじまが みえた もんじゃ。', n);
  await s.say('いまは きりの むこう。\nしまごと きえて しまった。', n);
  await s.say('だから よるは のろしを たく。\nふねが まよわん ように な。', n);
  await talk(s, 'hakobe', 'しんぱい', '…… しまごと きえた？\nきりの なかで？');
  await talk(s, 'hakobe', 'にかっ', 'せんせいは いんの ぜんせんじょ！\nのろしだいの ひがし だよ！');
  await s.fadeOut(12);
  s.hide('hakobe_no');
  s.hide('keeper_no');
  await s.fadeIn(12);
};

/** マップに 入った とき（C1。第3幕の おわりの できごと C6・C7 の よびだし・C8 の 霧は ../climax/noroshi.ts） */
const onEnter: Script = async (s) => {
  if (!s.flag(F.hub3Arrived)) { await arrive(s); return; }
  await noroshiClimaxEnter(s);
};

/** 霧の あいだは まちの なまえを おもいだせない（C8） */
function forgetful(name: string, foggy: string[], normal: Script): Script {
  return async (s) => {
    if (!fogNow(s)) { await normal(s); return; }
    for (const t of foggy) await s.say(t, name);
  };
}
const said = (name: string, text: string): Script => async (s) => { await s.say(text, name); };

// ------------------------------------------------------------ めじるし
const beaconStone: Script = async (s) => {
  await s.say('のろしだいの どだいの いしぶみ。\nふるい もじが ほって ある。');
  await s.say('『きりに まよう ひとの ために\nひを ともす。』');
  await s.say('『ただし きりを うらむな』');
  s.set(NO.beaconStone);
  await s.landmark(LMN.beacon);
};
const fogBell: Script = async (s) => {
  await s.say('みなとの きりがね。 きりの ひは\nこれを ならして ふねを よぶ。');
  s.sfx('bell');
  await s.landmark(LMN.fogBell);
};
const cape: Script = async (s) => {
  await s.say('きたの みさき。 むかしは ここから\nトオミじまへ わたる どてみち が あった。');
  await s.say('いまは しろい きりの かべ。\nむこうは なにも みえない。');
  await s.landmark(LMN.cape);
};
const lightRoad: Script = async (s) => {
  await s.say('のろしだいの みはらし。\nにしに きりの うみが ひろがる。');
  if (fogNow(s)) {
    await s.say('のろしの ひは きえて いる。\nきりの うみに みちは みえない。');
    return;
  }
  if (s.time() !== 'evening' && s.time() !== 'night') {
    await s.say('ゆうがたに なると のろしに\nひが はいる らしい。');
    return;
  }
  await s.say('のろしの ひかりが きりの うみに\nいっぽんの みちを ひいている。');
  await s.say('ひかりの みちは にしの\nミシラズの うみへ のびている……。');
  await s.landmark(LMN.lightRoad);
};

// ------------------------------------------------------------ まちの 人
const capeWatcher: Script = async (s) => {
  const n = 'みさきの おじいさん';
  if (fogNow(s)) {
    await s.say('わしは まいにち ここで……\nなにを まって おったんじゃったか。', n);
    await s.say('この まちの なまえも\nきりの むこうに いって しもうた。', n);
    return;
  }
  if (s.flag(LATER.toomiRevealed)) {
    await s.say('みえる…… トオミじまが みえる！\nいきて いる うちに また みられた。', n);
    return;
  }
  await s.say('まいにち ここで きたを みて おる。\nトオミじまが かえって くる ひを な。', n);
  await s.say('きりに ふみこむ なよ。\nぐるりと まわって もどされる だけ じゃ。', n);
};
const fisherWife: Script = async (s) => {
  const n = 'あみを つくろう ひと';
  if (fogNow(s)) {
    await s.say('ここは …… どこ だったかしら。\nあみの つくろいかたは わかるのに。', n);
    await s.say('したの みなとは きりで まよう わ。\nはりばこが あれば ぬけられる はず。', n);
    return;
  }
  if (s.areaWeather() === 'fog') {
    await s.say('きょうは きりの ひ。 したの みなとは\nまよいやすいから きを つけて。', n);
    await s.say('はりばこを もってるなら\nはりの さす ほうへ あるくのよ。', n);
    return;
  }
  await s.say('はれた ひの みなとは いいわよ。\nさんばしの さきまで みとおせる。', n);
};

const CAPE_FOGS: FogDef[] = [{
  // トオミじま（toomi/field.ts の from_noroshi）。C10 で mh_toomi_revealed が 立つと 霧が はれて 北の はしの ワープへ 行ける
  // （霧の主が しずまった あと、てまえの トリガーで はれる。../climax/noroshi.ts の capeClear）
  ...CAPE_FOG, start: { x: 29, y: 4 }, route: '', slack: 0, back: { x: 29, y: 5, facing: 'down' },
  hideIf: LATER.toomiRevealed,
  lost: ['…… きりの かべに ふみこむと、\nぐるりと まわって もどされた。'],
  first: { flag: NO.capeFog, text: ['はりばこの はりも くるくる まわる だけ。\nこの きりは とおれ そうに ない。'] },
}];

const HARBOR_FOGS: FogDef[] = [{
  ...HARBOR_FOG, start: HARBOR_FOG_START, route: HARBOR_FOG_ROUTE, slack: 1,
  back: { x: 19, y: 30, facing: 'left' }, back2: { x: 3, y: 30, facing: 'right' }, needle: 'harikobako',
  when: { weather: ['fog'] },
  lost: ['…… きりの なかで ぐるりと まわり、\nもとの ところに もどされた。'],
  first: { flag: NO.harborFogLost, text: ['きりの ひの みなとは まよいぎり。\nはりばこの はりを たよりに あるこう。'] },
}];

function objects(): MapObj[] {
  const night = { time: ['evening', 'night'] } as const;
  return [
    // たてもの
    { kind: 'building', x: 19, y: 6, sprite: 'lighthouse', to: 'noroshi_beacon', tx: 5, ty: 8 },
    { kind: 'building', x: 32, y: 8, sprite: 'survey_post', to: 'noroshi_outpost', tx: 7, ty: 9 },
    { kind: 'building', x: 39, y: 8, sprite: 'city_a', to: 'noroshi_inn', tx: 4, ty: 6 },
    { kind: 'building', x: 33, y: 17, sprite: 'house_blue', to: 'noroshi_house1', tx: 4, ty: 6 },
    { kind: 'building', x: 39, y: 17, sprite: 'house_red', to: 'noroshi_house2', tx: 4, ty: 6 },
    { kind: 'building', x: 31, y: 28, sprite: 'heal', to: 'noroshi_heal', tx: 5, ty: 7 },
    { kind: 'building', x: 39, y: 28, sprite: 'shop', to: 'noroshi_shop', tx: 4, ty: 6 },
    { kind: 'building', x: 36, y: 37, sprite: 'trial', to: 'noroshi_dojo', tx: 7, ty: 12 },
    // たてふだ
    sign(27, 48, 'ノロシ\nきりの うみの のろしの まち'),
    sign(31, 23, 'そくずいん ノロシ ぜんせんじょ\nとなり やどや'),
    sign(44, 44, 'みさきの てあわせじょ\nまいしゅう ちがう 5にん'),
    sign(20, 29, 'この した みなと\nさんばしの さき ミシラズの うみ'),
    sign(44, 26, 'ひがし あまのふち'),
    sign(41, 48, 'みなみひがし きたのねみち\nネユキの もり ゆき'),
    // めじるし
    prop('stone_tablet', 23, 13, { script: beaconStone }),
    prop('fog_bell', 11, 24, { solid: true, script: fogBell }),
    prop('sign_board', 31, 5, { script: cape }),
    prop('sign_board', 25, 10, { script: lightRoad }),
    // けいじばん（きょうの 大量発生）
    prop('sign_board', 30, 26, { script: newsBoard('ノロシ') }),
    // ひかりの みち（ゆうがた〜よる。のろしの 火が 霧の うみに ひく）。霧の あいだ（C8）は きえ、霧の主が しずまると もどる
    ...Array.from({ length: 17 }, (_, i) => prop('light_road', i, 10, { solid: false, when: night, hideIf: CL.noroshiFog, light: { r: 30, color: '#ffd27a' } })),
    ...Array.from({ length: 17 }, (_, i) => prop('light_road', i, 10, { solid: false, when: night, showIf: CL.kiriCalmed, light: { r: 30, color: '#ffd27a' } })),
    // まちの あかり・にぎわい
    prop('lamp', 27, 18), prop('lamp', 30, 22), prop('lamp', 27, 32), prop('lamp', 30, 44),
    prop('bench', 22, 18), prop('bench', 24, 18),
    prop('well', 25, 21), prop('barrel', 37, 33), prop('crate', 38, 33),
    prop('flowerbed', 21, 44), prop('flowerbed', 24, 44),
    // みなと
    prop('net_rack', 9, 22), prop('net_rack', 13, 22),
    prop('bollard', 8, 29), prop('bollard', 8, 32),
    prop('barrel', 15, 23), prop('crate', 16, 23), prop('crate', 15, 44),
    { kind: 'decor', x: 3, y: 41, sprite: 'boat', solid: true },
    { kind: 'decor', x: 3, y: 38, sprite: 'boat', solid: true },
    { kind: 'decor', x: 2, y: 24, sprite: 'buoy', solid: true },
    { kind: 'decor', x: 4, y: 16, sprite: 'buoy', solid: true },
    // C1 の 人（ふだんは いない）
    { kind: 'npc', id: 'hakobe_no', x: 28, y: 45, sprite: CAST.hakobe.char, facing: 'down', move: 'still', showIf: 'mh_no_never' },
    { kind: 'npc', id: 'keeper_no', x: 29, y: 45, sprite: 'oldman', facing: 'down', move: 'still', showIf: 'mh_no_never' },
    // 第3幕の おわり（C6 の ケイ・C8 の ツヅリ・C10 の 岬の トリガー）
    ...NOROSHI_CLIMAX_OBJECTS,
    // まちの 人
    person(30, 4, 'oldman', { facing: 'up', script: capeWatcher }),
    person(14, 38, 'woman', { facing: 'down', script: fisherWife }),
    person(6, 32, 'sailor', { id: 'ferry_sailor', facing: 'up', script: async (s) => {
      const n = 'ていきせんの ふなのり';
      // TODO(Q51 ときの しま): よるの ていきせんで ミシラズの よるの しまへ（ミシラズの うみが とどいたら）
      if (s.time() === 'night') {
        await s.say('よるの ていきせんは のろしの ひかりを\nたよりに でる。 いまは じゅんびちゅう。', n);
        return;
      }
      await s.say('ていきせんは よるに でる。\nのろしの ひが はいって からだ。', n);
    } }),
    person(23, 20, 'girl', { move: 'wander', script: forgetful('おんなのこ', ['ねえ、 ここ なんて まち だっけ？\nずっと すんでる のに……。'],
      said('おんなのこ', 'よるの のろしだい、 きれい なんだよ！\nうみに ひかりの みちが できるの！')) }),
    person(36, 23, 'man', { facing: 'down', script: async (s) => {
      if (fogNow(s)) {
        await s.say('かんばんの もじが よめない。\nうちの みせの なまえ…… なんだっけ。', 'さかなや');
        return;
      }
      await s.say('この きり、 10ねん まえから\nどんどん こく なって いる。', 'さかなや');
      await s.say('おきの さかなも へった。\nきりの せい だと みんな いうがね。', 'さかなや');
    } }),
    person(44, 31, 'boy', { move: 'wander', script: forgetful('おとこのこ', ['まっしろ で なにも みえない。\nぼくの いえ、 どっち だっけ……。'],
      said('おとこのこ', 'トオミじまって ほんとに あったの？\nぼく いちども みた こと ない。')) }),
    person(24, 36, 'oldwoman', { facing: 'right', script: async (s) => {
      if (fogNow(s)) {
        await s.say('この きりは むかしの きりと ちがう。\nおこった きり じゃ。', 'おばあさん');
        await s.say('なまえを ひとつずつ\nもって いかれる きが するよ。', 'おばあさん');
        return;
      }
      await s.say('むかしの そくずたいは ここから\nトオミじまへ わたったんだよ。', 'おばあさん');
      await s.say('かえって こなかった ひとも\nいたって はなし さ。', 'おばあさん');
    } }),
    person(20, 41, 'hiker', { facing: 'left', script: forgetful('やまおとこ', ['かざうけの ほで とべば みなとへ\nおりられる。 …… みなと？ どこの だっけ。'],
      said('やまおとこ', 'かざうけの ほが あれば この だいから\nしたの みなとへ ひとっとび！')) }),
    // トレーナー（みなとの ふなのりの ふうふ）
    { kind: 'trainer', x: 13, y: 44, trainer: 'mh_no_pair', sprite: 'sailor', facing: 'left', sight: 2 },
    { kind: 'trainer', x: 14, y: 44, trainer: 'mh_no_pair', id: 'mh_no_pair_2', sprite: 'lass', facing: 'left', sight: 2 },
    // となりの 区域の 手前（まだ ない ときだけ とめる）
    // 道具
    item(M, 1, 9, 49, 'revive_max', { hidden: true }),
    item(M, 2, 16, 45, 'high_capsule', { count: 3 }),
    item(M, 3, 44, 7, 'pp_spring'),
    item(M, 4, 22, 49, 'drop_max', { hidden: true }),
    item(M, 5, 28, 5, 'net_capsule', { count: 3, hidden: true }),
    item(M, 6, 21, 34, 'dusk_capsule', { count: 2 }),
  ];
}

export const NOROSHI: MapDef = {
  id: M, name: 'ノロシ', theme: 'city', bgm: 'mh_noroshi', bgmNight: 'mh_noroshi_night', area: 'hub3', battleBg: 'beach',
  ambience: [{ id: 'rain_light', weather: ['rain', 'storm'] }, { id: 'waves_shore', volume: 0.7 }, { id: 'wind_plains', volume: 0.3 }],
  fly: { x: 34, y: 34 }, townMap: { x: 0.50, y: 0.22 },
  rows: terrain(),
  objects: objects(),
  onEnter,
  warps: [
    { x: 28, y: H - 1, to: 'sokusen12', tx: 19, ty: 1, entry: 'from_noroshi' },
    { x: 29, y: H - 1, to: 'sokusen12', tx: 20, ty: 1, entry: 'from_noroshi' },
    { x: 42, y: H - 1, to: 'sokusen11', tx: 19, ty: 1, entry: 'from_noroshi' },
    { x: 43, y: H - 1, to: 'sokusen11', tx: 20, ty: 1, entry: 'from_noroshi' },
    // 第3幕 西: ミシラズの うみ（さんばしの はし）
    { x: 0, y: 30, to: 'mishirazu', tx: 110, ty: 48, entry: 'from_noroshi' },
    { x: 0, y: 31, to: 'mishirazu', tx: 110, ty: 49, entry: 'from_noroshi' },
    // 第3幕 東: あまのふち
    { x: W - 1, y: 24, to: 'amanofuchi', tx: 1, ty: 44, entry: 'from_noroshi' },
    { x: W - 1, y: 25, to: 'amanofuchi', tx: 1, ty: 45, entry: 'from_noroshi' },
    // 終章: トオミじま（toomi/field.ts。C10 で みさきの 霧が はれる まで とどかない）
    { x: 29, y: 0, to: 'toomi', tx: 31, ty: 62, entry: 'from_noroshi' },
    { x: 30, y: 0, to: 'toomi', tx: 32, ty: 62, entry: 'from_noroshi' },
  ],
  entries: {
    from_sokusen12: { x: 28, y: H - 2, facing: 'up' },
    from_sokusen11: { x: 42, y: H - 2, facing: 'up' },
    from_mishirazu: { x: 2, y: 30, facing: 'right' },
    from_amanofuchi: { x: W - 3, y: 24, facing: 'left' },
    from_toomi: { x: 29, y: 1, facing: 'down' },
  },
  glides: [{ x: 19, y: 40, facing: 'left', tx: 12, ty: 40 }],
  fogs: [...HARBOR_FOGS, ...CAPE_FOGS],
  encounters: {
    grass: [
      { species: 'kiriga', min: 42, max: 45, weight: 40 },
      { species: 'moyamushi', min: 40, max: 43, weight: 30 },
      { species: 'ichimatsu', min: 44, max: 46, weight: 5, weather: ['fog'] },
      { species: 'hakuunseki', min: 41, max: 44, weight: 25 },
    ],
    water: [
      { species: 'tobiko', min: 40, max: 44, weight: 30 },
      { species: 'hanegai', min: 41, max: 45, weight: 25 },
      { species: 'namitobi', min: 42, max: 46, weight: 15, time: ['morning', 'day'] },
      { species: 'orifune', min: 42, max: 46, weight: 12, time: ['evening', 'night'] },
      { species: 'minawa', min: 42, max: 46, weight: 18, weather: ['fog'] },
    ],
  },
};

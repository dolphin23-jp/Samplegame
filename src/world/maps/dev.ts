/**
 * 開発用の マップ（ふつうには 行けない。__game.debug.toolTest() で 行く。ALL_MAPS には 入れない）。
 * dev_tools: 調査道具の 地形を ぜんぶ ならべた 試しの 原っぱ（docs/v2/FEATURES.md §5）。
 *   - 南の 囲い（スタート）: とげの しげみ（B）と ひびの いわ（k）の 奥に 道具。北の さくに 内側の 門（M）が 2 つ
 *     （左は 南が 内側＝ここから あく。右は 北が 内側＝南からは 「むこうがわから かんぬき」）
 *   - まんなか: いけ と もぐれる ふち（W → dev_tools_under）、やわらかい すな（d）、ふかい ゆき（N）
 *   - 北の 崖: つたの かべ（Z）、段差の のぼり場（V）、崖の 上の とびだし台（G → 崖を こえて 下の 原っぱへ）
 * dev_tools_under: もぐった 先の 水の底（光の さす 所から うきあがる）。
 */
import type { MapDef } from '../types';

export const DEV_MAPS: MapDef[] = [
  {
    id: 'dev_tools', name: 'どうぐの ためしば', theme: 'field', bgm: 'route1',
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT', // 0
      'T..........................T', // 1
      'T..""""....................T', // 2
      'T..""""......,,,,..........T', // 3
      'T.............,,,,.........T', // 4
      'T..........G...............T', // 5  とびだし台（下へ 滑空）
      'TXXXXZXXXXXXXX.............T', // 6  崖・つた
      'TXXXXZXXXXXXXXvvvVvvvvvvvvvT', // 7  崖・つた／段差・のぼり場
      'T..........................T', // 8
      'T.~~~~~~~....sssssss.nnnnnnT', // 9
      'T.~~www~~....sddddds.nNNNNnT', // 10
      'T.~wwwww~....sddddds.nNNNNnT', // 11
      'T.~~www~~....sddddds.nNNNNnT', // 12
      'T.~~~W~~~....sssssss.nnnnnnT', // 13 もぐれる ふち
      'T..........................T', // 14
      'T..........................T', // 15
      'T..........................T', // 16
      'T###M##################M###T', // 17 内側の 門（左: 南が 内側・右: 北が 内側）
      'T..........................T', // 18
      'T.......#####....#####.....T', // 19
      'T.......#...B....k...#.....T', // 20 とげの しげみ・ひびの いわの 奥に 道具（さくの 囲い）
      'T.......#####....#####.....T', // 21
      'T..........................T', // 22
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT', // 23
    ],
    objects: [
      { kind: 'sign', x: 6, y: 18, style: 'post', text: 'ないがわの もん\nみなみがわから かんぬきを はずせる。' },
      { kind: 'sign', x: 25, y: 18, style: 'post', text: 'こちらの もんは きたがわに かんぬきが ある。' },
      { kind: 'sign', x: 14, y: 22, style: 'post', text: 'とげの しげみは やぶきりナタ、\nひびの いわは いわわりづちで。' },
      { kind: 'sign', x: 10, y: 14, style: 'post', text: 'ふかい ふちは もぐりめんで もぐれる。' },
      { kind: 'sign', x: 20, y: 15, style: 'post', text: 'やわらかい すなと ふかい ゆきは\nのりくらで のって わたろう。' },
      { kind: 'sign', x: 7, y: 8, style: 'post', text: 'つたの かべは よじのぼりづなで のぼれる。' },
      { kind: 'sign', x: 15, y: 8, style: 'post', text: 'のぼり場から だんさの うえへ。' },
      { kind: 'sign', x: 13, y: 5, style: 'post', text: 'とびだしだい\nかざうけの ほで みなみへ とべる。' },
      { kind: 'item', x: 10, y: 20, item: 'drop_m', flag: 'dev_tools_item_thorn' },
      { kind: 'item', x: 19, y: 20, item: 'good_capsule', flag: 'dev_tools_item_rock' },
      { kind: 'item', x: 16, y: 11, item: 'cure_all', flag: 'dev_tools_item_sand' },
      { kind: 'item', x: 24, y: 11, item: 'stay_stone', flag: 'dev_tools_item_snow' },
    ],
    entries: { start: { x: 4, y: 20, facing: 'up' }, dive: { x: 5, y: 13, facing: 'down' } },
    dives: [{ x: 5, y: 13, to: 'dev_tools_under', entry: 'drop' }],
    glides: [{ x: 11, y: 5, facing: 'down', tx: 11, ty: 10 }],
    gates: [{ x: 4, y: 17, inside: 'down' }, { x: 23, y: 17, inside: 'up' }],
  },
  {
    id: 'dev_tools_under', name: 'ふちの そこ', theme: 'cave', bgm: 'sea', underwater: true,
    rows: [
      'XXXXXXXXXXXXXXXXXXXX', // 0
      'XXXXXXXXXXXXXXXXXXXX', // 1
      'XssssssssssssssssssX', // 2
      'XsssssssossssssssssX', // 3
      'XsssssssssssRsssssoX', // 4
      'XsossssssssssssssssX', // 5
      'XssssssssssssssssssX', // 6  光の さす 所（9,6）
      'XsssssssRsssssssossX', // 7
      'XssssosssssssssssssX', // 8
      'XssssssssssssssssssX', // 9
      'XXXXXXXXXXXXXXXXXXXX', // 10
    ],
    objects: [
      { kind: 'sign', x: 3, y: 4, style: 'post', text: 'みずの そこ。\nひかりの さす ところで しらべると うきあがる。' },
      { kind: 'item', x: 16, y: 8, item: 'water_stone', flag: 'dev_tools_under_item' },
    ],
    entries: { drop: { x: 9, y: 6, facing: 'down' } },
    dives: [{ x: 9, y: 6, to: 'dev_tools', entry: 'dive', up: true }],
  },
];

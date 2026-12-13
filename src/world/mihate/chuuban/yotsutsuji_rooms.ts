/**
 * ヨツツジの へや（docs/v2/WORLD.md §4.8）。
 * いこいのいえ・よろずや・いちば（ひがわりの しな）・てあわせじょ（まいしゅう ちがう 5 にん）・院の ぶんしょ・やどや・
 * あずかりや（もうすぐ ひらく。タマゴは まだ ない）・いえ 3 つ。
 */
import type { MapDef, Script, ScriptCtx } from '../../types';
import { restScript } from '../../maps/common';
import { talk } from '../cast';
import { person } from '../hatenashi/common';
import { MH_FLAGS as F } from '../story';
import { mhHeal, mhHouse, mhShop } from './common';
import { YO } from './flags';
import { yotsuDojoLineup } from './trainers';

const M = 'yotsutsuji';

// ------------------------------------------------------------ いちば（ひがわりの しな）
/** 日ごとに かわる 品（day と 店の 番号から きまる。おなじ 日は おなじ 品） */
export function dailyPick(pool: readonly string[], n: number, day: number, seed: number): string[] {
  const out: string[] = [];
  let h = (day * 2654435761 + seed * 40503) >>> 0;
  const rest = [...pool];
  while (out.length < n && rest.length) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    out.push(rest.splice(h % rest.length, 1)[0]);
  }
  return out;
}

const STALLS: { name: string; base: string[]; pool: string[]; n: number }[] = [
  { name: 'くすりの みせ', base: ['drop_m', 'cure_all'], pool: ['cure_brn', 'cure_slp', 'cure_frz', 'repel_m', 'repel_l', 'return_thread', 'pp_drop'], n: 3 },
  { name: 'カプセルの みせ', base: ['good_capsule', 'high_capsule'], pool: ['quick_capsule', 'dusk_capsule', 'net_capsule', 'repeat_capsule', 'timer_capsule', 'heal_capsule'], n: 2 },
  { name: 'めずらしい しなの みせ', base: [], pool: ['bite_berry', 'full_berry', 'clear_berry', 'fire_stone', 'water_stone', 'thunder_stone', 'leaf_stone', 'stay_stone', 'x_atk', 'x_def', 'x_spe'], n: 3 },
];

function stall(i: number): Script {
  return async (s) => {
    const st = STALLS[i];
    const day = s.clock().day;
    await s.say(`いらっしゃい！ ${st.name}だよ。\nきょうの しなは これ！`, st.name);
    await s.shop([...st.base, ...dailyPick(st.pool, st.n, day, i + 1)]);
    await s.say('まいど！ あしたは また\nちがう しなが ならぶよ。', st.name);
  };
}

const ledger: Script = async (s) => {
  await s.say('いちばの ふるい ちょうめん。\nかすれた もじが ならんでいる。');
  await s.say('『そくずたい と しまの いしを\nうる やくそく』…… ？');
  await s.say('その さきは ページが\nやぶりとられている。');
  s.set(YO.ledger);
};

const MARKET: MapDef = {
  id: 'yotsutsuji_market', name: 'ヨツツジ いちば', theme: 'indoor', bgm: 'mh_yotsutsuji', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tKKKttKKKttKKK|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttttttmttttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 3, y: 2, sprite: 'clerk', facing: 'down', move: 'still', script: stall(0) },
    { kind: 'npc', x: 8, y: 2, sprite: 'man', facing: 'down', move: 'still', script: stall(1) },
    { kind: 'npc', x: 13, y: 2, sprite: 'oldwoman', facing: 'down', move: 'still', script: stall(2) },
    { kind: 'decor', x: 5, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'decor', x: 10, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'decor', x: 1, y: 2, sprite: 'shelf_goods', solid: true },
    { kind: 'decor', x: 1, y: 6, sprite: 'desk', solid: true, script: ledger },
    { kind: 'decor', x: 14, y: 7, sprite: 'crate', solid: true },
    { kind: 'decor', x: 14, y: 8, sprite: 'barrel', solid: true },
    { kind: 'npc', id: 'ichiba_lady', x: 5, y: 6, sprite: 'woman', facing: 'right', move: 'still', script: async (s) => {
      await s.say('いちばは まいにち しなが かわるの。\nたのしいでしょ？', 'いちばの おばさん');
    } },
    person(11, 6, 'boy', { move: 'wander', text: 'きょうの めずらしい しな、\nなにかな！' }),
  ],
  warps: [{ x: 7, y: 9, to: M, tx: 44, ty: 18, facing: 'down' }],
};

// ------------------------------------------------------------ てあわせじょ
const DOJO_WEEK = 'mh_yo_dojo_week';

const dojoMaster: Script = async (s) => {
  const n = 'つじの しはん';
  const week = Math.floor(s.clock().day / 7) + 1;
  if (s.getVar(DOJO_WEEK) === week) {
    await s.say('こんしゅうの 5にんは もう ぬいたな。\nらいしゅう また こい。', n);
    return;
  }
  await s.say('ここは つじの てあわせじょ。\nよっつの みちの つわものが あつまる。', n);
  await s.say('まいしゅう ちがう 5にん。\nぬいたら しるしを やろう。', n);
  if (!(await s.yesno('てあわせ しますか？'))) { await s.say('いつでも まって いるぞ。', n); return; }
  const lineup = yotsuDojoLineup(week);
  for (let i = 0; i < lineup.length; i++) {
    await s.say(`${i + 1}にんめ！`, n);
    const won = await s.battle(lineup[i], { canLose: true });
    if (!won) { await s.say('まだまだ！ からだを やすめて\nまた いどめ。', n); return; }
    if (i < lineup.length - 1) await s.heal();
  }
  s.setVar(DOJO_WEEK, week);
  await s.say('みごと！ つじの 5にん ぬき！\nこれは しるしの しな。', n);
  await s.give('high_capsule', 3);
};

const DOJO: MapDef = {
  id: 'yotsutsuji_dojo', name: 'つじの てあわせじょ', theme: 'indoor', bgm: 'mh_dojo', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|ttfffffffffftt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttmtttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', x: 7, y: 3, sprite: 'ace_m', facing: 'down', move: 'still', script: dojoMaster },
    { kind: 'sign', x: 7, y: 1, style: 'none', text: 'かけじく。\n『よっつの みち いずれも つよし』' },
    { kind: 'decor', x: 1, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 14, y: 2, sprite: 'vase', solid: true },
    { kind: 'decor', x: 1, y: 11, sprite: 'plant', solid: true },
    { kind: 'decor', x: 14, y: 11, sprite: 'plant', solid: true },
    person(12, 9, 'girl', { facing: 'left', text: 'こんしゅうの 5にん、\nみんな たびの ひと なんだって！' }),
  ],
  warps: [{ x: 7, y: 12, to: M, tx: 10, ty: 40, facing: 'down' }],
};

// ------------------------------------------------------------ 院の ぶんしょ
const BRANCH: MapDef = {
  id: 'yotsutsuji_branch', name: 'そくずいん ヨツツジ ぶんしょ', theme: 'indoor', bgm: 'mh_institute', indoor: true,
  rows: [
    '||||||||||||||||',
    '||||||||||||||||',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|tttttttttttttt|',
    '|ttttttmttttttt|',
    '||||||||||||||||',
  ],
  objects: [
    { kind: 'npc', id: 'branch_chief', x: 7, y: 3, sprite: 'scientist', facing: 'down', move: 'still', script: async (s) => {
      const n = 'ぶんしょちょう';
      await s.say('ようこそ、 みならいさん。\nヨツツジ ぶんしょへ。', n);
      await s.say('この まわりの 3くいきは\nにし・ひがし・みなみ。 すきな じゅんで いい。', n);
      await s.say('…… と いいたい ところだが、\nみちは まだ しらべちゅう なんだ。', n);
    } },
    { kind: 'decor', x: 6, y: 4, sprite: 'desk', solid: true },
    { kind: 'decor', x: 7, y: 4, sprite: 'desk', solid: true },
    { kind: 'decor', x: 8, y: 4, sprite: 'desk', solid: true },
    { kind: 'decor', x: 1, y: 2, sprite: 'bookshelf', solid: true, text: '『ヨツツジ ぶんしょ にっし』\nいちばの ねだんまで かいてある。' },
    { kind: 'decor', x: 2, y: 2, sprite: 'bookshelf', solid: true },
    { kind: 'decor', x: 13, y: 2, sprite: 'machine', solid: true, text: 'ミハテの ちほうぎ。 ヨツツジの\nまわりが すこし かきこまれている。' },
    { kind: 'decor', x: 14, y: 8, sprite: 'plant', solid: true },
    { kind: 'npc', id: 'nagame_yo', x: 11, y: 6, sprite: 'mh_nagame', facing: 'left', move: 'still', showIf: F.hub2Arrived, script: async (s) => {
      await talk(s, 'nagame', 'にっこり', '{player}、 よく きたね！\nたかはらの いきもの、 たのしいよ。');
      await talk(s, 'nagame', 'かんがえる', 'きりの なかで きえた こ……\nハコベと いっしょに しらべてるの。');
    } },
    person(3, 7, 'ace_f', { facing: 'right', script: async (s) => {
      await s.say('しるべの すずで モトイへも\nひとっとび。 べんり よね。', 'みならい');
    } }),
  ],
  warps: [{ x: 7, y: 9, to: M, tx: 10, ty: 14, facing: 'down' }],
};

// ------------------------------------------------------------ やどや・あずかりや・いえ
const innkeeper: Script = async (s) => {
  const n = 'やどの おかみ';
  await s.say('たびの おかた、 ようこそ\nつじの やどへ。', n);
  if (!(await s.yesno('やどで やすみますか？'))) { await s.say('また どうぞ。', n); return; }
  await s.fadeOut(16);
  await s.heal();
  await s.fadeIn(16);
  await s.say('ゆっくり おやすみに なれましたか？\nモンスターたちも げんきですよ。', n);
  await restScript(s);
};

const INN: MapDef = mhHouse('yotsutsuji_inn', 'つじの やど', { to: M, x: 19, y: 14 }, [
  { kind: 'npc', id: 'innkeeper', x: 4, y: 2, sprite: 'woman', facing: 'down', move: 'still', script: innkeeper },
  { kind: 'decor', x: 6, y: 2, sprite: 'bed', solid: true },
  { kind: 'decor', x: 8, y: 2, sprite: 'bed', solid: true },
  person(2, 5, 'hiker', { facing: 'right', text: 'にしの かれのみちを ぬけたいんだが\nまだ ひらかないって。 まいったな。' }),
], 'b');

const daycareKeeper: Script = async (s) => {
  const n = 'あずかりやの じいさん';
  s.set(YO.daycare);
  await s.say('ここは あずかりや。 たびの あいだ\nモンスターを あずかる ところ じゃ。', n);
  await s.say('…… と いいたいが、 まだ まきばの\nていれが すんで おらんでな。', n);
  await s.say('もうすぐ ひらくから\nまた きて おくれ。', n);
};

const DAYCARE: MapDef = mhHouse('yotsutsuji_daycare', 'あずかりや', { to: M, x: 42, y: 39 }, [
  { kind: 'npc', id: 'azukari', x: 4, y: 3, sprite: 'oldman', facing: 'down', move: 'still', script: daycareKeeper },
  { kind: 'npc', x: 6, y: 5, sprite: 'oldwoman', facing: 'left', move: 'look', text: 'まきばの さくを なおしてるの。\nじいさんたら はりきっちゃって。' },
  { kind: 'npc', x: 2, y: 4, sprite: 'mon:pettan', facing: 'right', move: 'wander', roam: 1, text: 'ペッタンが のんびり ねころんでいる。' },
]);

async function deliveryNote(s: ScriptCtx, text: string, who: string): Promise<void> {
  await s.say(text, who);
}

const HOUSE1 = mhHouse('yotsutsuji_house1', 'ヨツツジの いえ', { to: M, x: 6, y: 22 }, [
  person(3, 3, 'man', { id: 'yo_carpenter', script: (s) => deliveryNote(s, 'まちの もんは どれも むかしの\nそくずたいが たてた らしいぞ。', 'だいく') }),
  person(6, 5, 'girl', { move: 'wander', text: 'みはりだいから いちばに\nとびおりた ひとが いるって！' }),
]);

const HOUSE2 = mhHouse('yotsutsuji_house2', 'ヨツツジの いえ', { to: M, x: 18, y: 39 }, [
  person(3, 3, 'woman', { id: 'yo_cook', script: (s) => deliveryNote(s, 'たかはらの まめを にると\nほっぺが おちるのよ。', 'りょうりにん') }),
  person(6, 4, 'oldman', { facing: 'left', text: 'てあわせじょの しはんは\nむかし ノロシの ほうから きたそうな。' }),
], 'b');

const HOUSE3 = mhHouse('yotsutsuji_house3', 'ヨツツジの いえ', { to: M, x: 42, y: 50 }, [
  person(3, 3, 'oldwoman', { id: 'yo_weaver', script: (s) => deliveryNote(s, 'ぬのを おるのが しごとでね。\nいちばの テントも わたしが おったの。', 'はたおり') }),
  person(6, 5, 'boy', { move: 'wander', text: 'あずかりやが ひらいたら\nぼくの こを あずけるんだ！' }),
]);

const HEAL = mhHeal('yotsutsuji_heal', 'ヨツツジの いこいのいえ', { to: M, x: 25, y: 53 }, [
  person(9, 6, 'ace_m', { facing: 'left', text: 'だんだんざかで くたくた……。\nここの ソファは さいこう だよ。' }),
]);

const SHOP = mhShop('yotsutsuji_shop', 'ヨツツジの よろずや', { to: M, x: 34, y: 52 },
  ['good_capsule', 'high_capsule', 'drop_m', 'drop_l', 'cure_all', 'revive', 'repel_m', 'return_thread'],
  [{ badges: 5, items: ['drop_max', 'repel_l'] }],
);

export const YOTSUTSUJI_ROOMS: MapDef[] = [HEAL, SHOP, MARKET, DOJO, BRANCH, INN, DAYCARE, HOUSE1, HOUSE2, HOUSE3];

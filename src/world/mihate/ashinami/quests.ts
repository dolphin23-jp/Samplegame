/**
 * アシナミ（第1幕 西）の 依頼（docs/v2/STORY.md §6 の Q15〜Q18・Q28 と あおびの 夜）と つぎの 目あて（§11.29 の アシナミの ぶん）。
 * Q16（にがい くすり）は 物語の 依頼（story）: 受ける・ほうこくは 台本で する（ヒシ・ねつの ひと）。試練は Q16 を またない。
 */
import type { GoalDef, QuestDef } from '../../../game/quests';
import { AF, BADGE_HISHI, Q } from './flags';

export const ASHINAMI_QUESTS: QuestDef[] = [
  {
    id: Q.q15, title: 'にがよもぎ あつめ', kind: 'fetch',
    giver: { map: 'takayuka_kusuri', npc: 'yomogi', name: 'ヨモギ' },
    summary: 'ひきしおの ひがたに はえる にがよもぎを 3つ あつめて ヨモギに わたす。',
    unlock: { flag: AF.asked },
    takes: [['bitter_grass', 3]],
    steps: [{ text: 'にがよもぎを 3つ あつめる', done: { item: ['bitter_grass', 3] }, where: 'ashinami' }],
    reward: { items: [['cure_psn', 5]] },
    lines: {
      offer: [
        'せんせいの どくけしには\nにがよもぎが いるの。',
        'ひきしおの ときだけ ひがたに\nでる くさ。 3つ とって きて！',
      ],
      accept: 'ありがとう！ みずが ひいてる ときに\nあしもとを よく みてね。',
      decline: 'そっかあ。 ひまな ときで いいよ。',
      remind: 'にがよもぎは ひきしおの ひがたの\nどこかに かくれてる。 よく しらべて！',
      thanks: [
        'わあ、 3つも！\nこれで どくけしが つくれる！',
        'おれいに これ。\nせんせいの どくけし だよ！',
      ],
    },
  },
  {
    id: Q.q16, title: 'にがい くすり', kind: 'chain', story: true,
    giver: { map: 'takayuka_kusuri', npc: 'hishi', name: 'ヒシ' },
    summary: 'ねつさましの くすりぐさ 3つを あつめて ヒシに わたし、 できた くすりを ねつの ひとへ とどける。',
    unlock: { flag: AF.asked },
    steps: [
      { text: 'ひきしおの どろの くさを つむ', done: { flag: AF.herbMud }, where: 'ashinami' },
      { text: 'みちしおの あしの はなを つむ', done: { flag: AF.herbReed }, where: 'ashinami' },
      { text: 'よるの ひかりごけを つむ', done: { flag: AF.herbMoss }, where: 'ashinami' },
      { text: 'ヒシに くすりを つくって もらう', done: { any: [{ item: ['fever_medicine', 1] }, { flag: AF.medicine }] }, where: 'takayuka' },
      { text: 'ねつの ひとに くすりを とどける', done: { flag: AF.medicine }, where: 'takayuka' },
    ],
    reward: { items: [['drop_s', 3]] },
  },
  {
    id: Q.q17, title: 'あしかりの うでくらべ', kind: 'battle',
    giver: { map: 'takayuka', npc: 'funedaiku', name: 'ふなだいく' },
    summary: 'しつげんの うきあしで あしを かる 3にんと しょうぶ して うでを たしかめる。',
    unlock: { badge: BADGE_HISHI },
    steps: [{
      text: 'あしかりの 3にんに かつ',
      done: { all: [{ flag: 'trainer_mh_as_ashikari_1' }, { flag: 'trainer_mh_as_ashikari_2' }, { flag: 'trainer_mh_as_ashikari_3' }] },
      where: 'ashinami',
    }],
    reward: { items: [['tm06', 1]] },
    lines: {
      offer: [
        'ヒシの あかしを もらったか！\nなら ひとつ たのまれて くれ。',
        'しつげんの うきあしで あしを かってる\n3にんが いる。 みちしおの ときだ。',
        'あいつらに かったら\nいい あしを わけて もらえる はずさ。',
      ],
      accept: 'たのんだぞ！',
      remind: 'あしかりは みちしおの ときに\nうきあしの うえに でてる。',
      thanks: [
        'みんな まけたって？\nはっは、 いい うでだ！',
        'おれいだ。 みずを きる わざの まきもの。',
      ],
    },
  },
  {
    id: Q.q18, title: 'みはりの にっし', kind: 'fetch',
    giver: { map: 'takayuka_house1', npc: 'okami', name: 'りょうしの おかみ' },
    summary: 'しずみ みはりとうの 2かいに のこる むかしの みはりの にっしを もって くる。',
    unlock: { flag: AF.child },
    takes: [['tower_journal', 1]],
    steps: [{ text: 'しずみ みはりとうの にっしを みつける', done: { item: ['tower_journal', 1] }, where: 'ashinami_tower_2f' }],
    reward: { money: 1200, items: [['dive_capsule', 2]] },
    lines: {
      offer: [
        'しずみ みはりとうの 2かいに\nむかしの にっしが あるんだって。',
        'うちの ひとの ひいじいさんが\nみはり だった らしくてね。',
        'つなが あれば のぼれる そうだよ。\nいつか とって きて くれないかい。',
      ],
      accept: 'たのんだよ。 ひきしおの ときに\nすなの みちで わたれるから。',
      remind: 'みはりとうの 2かい。\nかべの つたを のぼった さき だよ。',
      thanks: [
        '…… ほんとうに あった！\n「しおの きざみ、 けさも かわらず」',
        'まいにち おなじ ことを\nかきつづけてた んだね……。',
        // 伝承 #6（隊員の 日誌 1。STORY §8）
        'さいごの ページだけ ちがう。\n「しまが うごく。 くいで とめよ と たいちょうは いう」',
        'ありがとう。 これは おれい だよ。',
      ],
    },
  },
  {
    id: Q.q28, title: 'おおしおの はこ', kind: 'time',
    giver: { map: 'sokusen3', npc: 'twins_a', name: 'アサリ' },
    summary: 'よるの ひきしおの ときだけ でる ひがたの おくの ふるい はこを しらべる。',
    unlock: { flag: 'trainer_mh_s3_twins' },
    steps: [{ text: 'よるの ひきしおに ひがたの おくの はこを しらべる', done: { flag: AF.oldBox }, where: 'sokusen3' }],
    reward: { items: [['net_capsule', 3]] },
    lines: {
      offer: [
        'ひがたの いちばん にしの おくに\nふるい はこが うまってるの。',
        'よるの ひきしおの ときしか\nでて こないんだ。 みて きて！',
      ],
      accept: 'やったー！ よるの ひきしお だよ！',
      remind: 'よるの ひきしお！ ひがたの\nいちばん にしの おく だよ！',
      thanks: [
        'ちずの きれはし！？\nすごーい、 たからの ちず かも！',
        'これ あげる！ ひがたで ひろった\nあみの カプセル！',
      ],
    },
  },
  {
    id: Q.aobi, title: 'あおびの よる', kind: 'time',
    giver: { map: 'takayuka', npc: 'aobi_ban', name: 'あおびの ばん' },
    summary: 'ゆうがたから よるに しつげんに ともる あおい ひかり 3つを たしかめる。',
    unlock: { flag: AF.asked },
    steps: [
      { text: 'あしの めいろの あおびを みる', done: { flag: AF.aobi1 }, where: 'ashinami' },
      { text: 'みはりとうの しまの あおびを みる', done: { flag: AF.aobi2 }, where: 'ashinami' },
      { text: 'みなみの ぬしの いけの あおびを みる', done: { flag: AF.aobi3 }, where: 'ashinami' },
    ],
    reward: { items: [['dusk_capsule', 2], ['cure_psn', 3]] },
    lines: {
      offer: [
        'ゆうがたから しつげんに\nあおい ひが ともるんだ。',
        'どくの こたちが あつまる しるし。\n3つの ばしょを みて きて くれ。',
        'あしの めいろ、 みはりとうの しま、\nみなみの ぬしの いけ だ。',
      ],
      accept: 'ゆうがたから よるに かぎる。\nきを つけてな。',
      remind: 'あしの めいろ、 みはりとうの しま、\nみなみの ぬしの いけ。 よるに だぞ。',
      thanks: [
        '3つとも ともってたか。\nことしも どくの こは げんきだ。',
        'おれいだ。 よるに つよい カプセルと\nどくけし。',
      ],
    },
  },
];

/**
 * つぎの 目あて（§11.29。アシナミの ぶん。上から 順）。第1幕の 3 区域は 好きな 順に まわるので 組 'mh_act1'。
 * 区域の 中では 1 つ だけ 出るように、それぞれ「ひとつ 前が おわった とき」（when）に する。
 */
const CHAIN: Omit<GoalDef, 'group' | 'when'>[] = [
  { until: { flag: AF.asked }, text: 'にしの つつみみちと しつげんを ぬけて タカユカむらへ', target: 'takayuka' },
  { until: { flag: AF.child }, text: 'なかすの きりの なかの こを さがそう。 はりばこを たよりに', target: 'ashinami' },
  { until: { flag: AF.inc }, text: 'しおみばしらの しるべいしを とりもどそう', target: 'ashinami' },
  { until: { flag: AF.survey }, text: 'アシナミの しるべいし 3つに さわろう（ひきしおと みちしおを よんで）', target: 'ashinami' },
  { until: { badge: BADGE_HISHI }, text: 'タカユカの きたの ぬまぞので ヒシの しれん', target: 'trial_takayuka' },
  { until: { flag: AF.delivered }, text: 'ぬまぞのを でて タカユカの さくの まえへ', target: 'takayuka' },
];
export const ASHINAMI_GOALS: GoalDef[] = CHAIN.map((g, i) => ({
  ...g, group: 'mh_act1', when: i === 0 ? { flag: AF.initiated } : CHAIN[i - 1].until,
}));

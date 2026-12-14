/**
 * 通しプレイ ミハテ 第1幕 西（アシナミ）: つつみみち → アシナミしつげん（ひきしおと みちしお）→ タカユカむら（ヒシの たのみ）
 * → みちしおの うきあしで しるべいし 2・3 と あしの はな → 霧の 中州の 子（はりばこ）→ しおみばしら（ヨハク団・ハコベと タッグ）
 * → よるの ひきしおで どろの くさ・ひかりごけ → しずみ みはりとう 1F（みちしおで 島に のこされて 舟こぎ）→ 水門（ちかみち）
 * → くすりの ぬまぞの（池の ハンドル 4 回）→ ヒシ（ひしの あかし）→ のりくら → ねつの ひとに くすり
 * → ひがたみちを とおって ニイハリへ。
 * start は 書かない（タイトルの まま window.__devMihate({ area: 'ashinami' }) で プロローグ あとの セーブを つくる。src/dev/mihateStart.ts）。
 */
export default async function (pt) {
  const { page, log, shot, sleep, step, pos, settle } = pt;
  /** 霧の 道（'u' 'l' など）を 1 マスずつ */
  const walkSeq = async (seq) => {
    const D = { u: 'up', d: 'down', l: 'left', r: 'right' };
    const V = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
    for (const c of seq) {
      const a = await pos();
      await step(D[c]);
      await settle();
      const b = await pos();
      if (b.x !== a.x + V[c][0] || b.y !== a.y + V[c][1]) {
        if (b.x === a.x && b.y === a.y) { await step(D[c]); await settle(); continue; }
        return b;
      }
    }
    return pos();
  };
  const TEAM = { area: 'ashinami', extra: [['numapyon', 14], ['piichiku', 14], ['kayane', 14]] };

  await pt.stage('つつみみち', async () => {
    await pt.devMihate(TEAM);
    await pt.time(8);
    await pt.weather('clear');
    await pt.boost(23);
    await sleep(400);
    await shot('sokusen2_start');
    await pt.talk('levee_worker');
    await pt.expectFlag('mh_as_levee');
    await shot('sokusen2_levee');
    await pt.go('ashinami');
  });

  await pt.stage('しつげん: ひきしお', async () => {
    await step('left');
    await settle();
    await pt.expectFlag('mh_as_tide_hint');
    await pt.walk(40, 46);
    await sleep(300);
    await shot('marsh_fork_low');
    await pt.walk(40, 30);
    await shot('marsh_flats_low');
    await pt.go('takayuka');
  });

  await pt.stage('タカユカ: たのみ', async () => {
    await step('left');
    await settle();
    await pt.expectFlag('mh_as_arrive');
    await shot('takayuka_arrive');
    await pt.go('takayuka_kusuri');
    await pt.talk('hishi');
    await pt.expectFlag('mh_takayuka_asked');
    await shot('kusuri_asked');
    await pt.go('takayuka');
    await pt.walk(20, 20);
    await shot('takayuka_plaza');
  });

  await pt.stage('しつげん: みちしお（しるべいし 2・3）', async () => {
    await pt.go('ashinami');
    await pt.time(13);
    await pt.walk(40, 46);
    await sleep(1200);
    await shot('marsh_fork_high');
    await pt.inspect(63, 48, 'しるべいし（みおの わかれめ）');
    await pt.expectFlag('mh_st_ashinami_2');
    await shot('fork_stone');
    // あしの めいろ: みちしおの うきあしの 行きどまりに あしの はな
    await pt.walk(36, 25);
    await shot('maze_entrance_high');
    await pt.inspect(21, 34, 'あしの はな');
    await pt.expectFlag('mh_as_herb_reed');
    await pt.inspect(10, 17, 'しるべいし（あしの めいろ）');
    await pt.expectFlag('mh_st_ashinami_3');
    await shot('maze_stone_high');
  });

  await pt.stage('霧の 中州', async () => {
    await pt.walk(45, 64);
    await shot('fog_entrance');
    await step('right');
    await settle();
    await pt.expectFlag('mh_as_fog_seen');
    await shot('fog_inside');
    await walkSeq('rrrr' + 'uu' + 'rrrrr' + 'dddd' + 'rrrr' + 'u' + 'r');
    await shot('fog_clear');
    await pt.talk('fog_child');
    await pt.expectFlag('mh_as_child');
    await shot('fog_child_saved');
  });

  await pt.stage('しおみばしら（ヨハク団）', async () => {
    await pt.walk(58, 20);
    await shot('pillar_approach');
    await step('down');
    await settle();
    await pt.expectFlag('mh_as_grunts_beaten');
    await shot('pillar_grunts_beaten');
    await pt.inspect(61, 23, 'ぬかれた しるべいし');
    await pt.expectFlag('mh_st_ashinami_1');
    await pt.expectFlag('mh_hishi_back');
    await pt.expectFlag('mh_as_survey');
    await pt.inspect(56, 22, 'しおみばしら');
    await shot('pillar_fixed');
  });

  await pt.stage('よるの ひきしお（くすりぐさ・みはりとう）', async () => {
    await pt.time(19);
    await sleep(1200);
    await shot('marsh_evening_low');
    await pt.inspect(50, 30, 'どろの くさ');
    await pt.expectFlag('mh_as_herb_mud');
    await pt.walk(19, 49);
    await shot('sandbar_evening');
    await pt.inspect(8, 44, 'ひかりごけ');
    await pt.expectFlag('mh_as_herb_moss');
    await shot('glow_moss');
    await pt.go('ashinami_tower');
    await pt.walk(9, 9);
    await shot('tower_1f');
    await pt.go('ashinami');
    // 島に いる あいだに みちしお（舟こぎで もどる）
    await pt.time(0);
    await sleep(1500);
    await shot('isle_high_tide');
    await pt.talk('boatman');
    const p = await pos();
    if (p.x !== 40 || p.y !== 50) throw new Error(`舟こぎで もどれない（${p.x},${p.y}）`);
    await shot('boatman_back');
  });

  await pt.stage('水門', async () => {
    await pt.time(9);
    await pt.inspect(42, 38, 'すいもん');
    await pt.expectFlag('mh_as_suimon');
    await sleep(600);
    await shot('suimon_open');
    await pt.time(14);
    await sleep(1200);
    await pt.walk(60, 40);
    await shot('shortcut_dry_high');
  });

  await pt.stage('くすりの ぬまぞの', async () => {
    await pt.go('takayuka');
    await pt.go('trial_takayuka');
    await step('up');
    await settle();
    const entry = await pos();
    await shot('trial_start');
    /** 池の しかけ（ぬまぞのに 入りなおすと 池は もとに もどる。やりなおしの ときも これを くりかえす） */
    const ponds = async (first) => {
      // 池 1: どろの みちで 島へ → みずを あげる → うきあしで 北へ
      await pt.inspect(10, 15, 'いけ 1 の ハンドル');
      await pt.expectFlag('mh_tt_pond1');
      await sleep(800);
      if (first) await shot('trial_pond1_up');
      // 池 2: 岸の ハンドルで あげる → うきあしで 島 → 島の ハンドルで さげる → どろの みちで 北へ
      await pt.inspect(3, 13, 'いけ 2 の きしの ハンドル');
      await pt.expectFlag('mh_tt_pond2');
      await pt.inspect(8, 10, 'いけ 2 の しまの ハンドル');
      await pt.expectFlag('mh_tt_pond2', false);
      await sleep(800);
      if (first) await shot('trial_pond2_down');
      // 池 3: どろの みちで 島へ → みずを あげる → うきあしで おんしつへ
      await pt.inspect(22, 6, 'いけ 3 の ハンドル');
      await pt.expectFlag('mh_tt_pond3');
      await sleep(800);
      if (first) await shot('trial_pond3_up');
    };
    await ponds(true);
    // くすりぐさが そろって いれば 先に くすりを つくって くれる（たたかいは その つぎ）
    const herbs = await page.evaluate(() => ['herb_mud', 'reed_flower', 'glow_moss'].every((k) => (window.__game.save.bag[k] ?? 0) > 0));
    if (herbs) {
      await pt.talk('hishi_tr');
      if ((await page.evaluate(() => window.__game.save.bag.fever_medicine ?? 0)) > 0) log('  ねつさましの くすりを うけとった');
    }
    if (!(await pt.flags()).mh_trial_takayuka_done) {
      // まけたら ぬまぞのの 入口から 池を やりなおして もう いちど
      await pt.winWithRetry('ヒシ', 'mh_trial_takayuka_done', async (i) => {
        if (i > 1) { await pt.setState(entry); await ponds(false); }
        await pt.talk('hishi_tr');
      });
    }
    await pt.expectFlag('mh_trial_takayuka_done');
    await shot('trial_badge');
    await sleep(800);
    await shot('trial_drained');
  });

  await pt.stage('のりくら', async () => {
    await pt.go('takayuka');
    await step('down');
    await settle();
    await pt.expectFlag('mh_tool_norikura');
    await shot('norikura_given');
  });

  await pt.stage('ねつの ひと', async () => {
    await pt.go('takayuka_house2');
    await pt.talk('fever_patient');
    await pt.expectFlag('mh_as_medicine');
    await shot('patient_cured');
    await pt.go('takayuka');
  });

  await pt.stage('ひがたみち → ニイハリ', async () => {
    await pt.go('ashinami');
    await pt.time(8);
    await pt.go('sokusen3');
    await sleep(600);
    await shot('sokusen3_low');
    await pt.walk(30, 24);
    await shot('sokusen3_flats');
    await pt.go('niihari');
    await pt.expectFlag('mh_as_south');
    await shot('niihari_from_west');
    await pt.summary();
  });
}

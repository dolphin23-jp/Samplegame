/**
 * 通しプレイ ミハテ 終章: トオミじま → ヨハク団の 本拠 → 天測の塔 → てっぺん → エンディング
 * （src/world/mihate/toomi/・tensoku/。STORY.md §2.6・§2.7・§3.10）:
 * ノロシの きたの みさき → トオミじま（野営・ナガメ）→ 南の 門（ぬりてが よける）→ 遠見台 1〜3 かい（カスレ F1・ウスズミ F2）
 * → 北の はなの 霧が ひく（F3）→ 塔 1F（ケイ 5・院長・のろしの あかり・コチ）→ 2F（ほしかご・ヒザカリ）
 * → 3F（かね。まちがえて やりなおし・イリヒ）→ 4F（星の いし・ホクシン）→ 5F（院長クガ）
 * → てっぺん（刻みの主: いちど にげて、もう いちど たおす）→ よはくの しるべ → エンディング → 見習い寮の 机。
 * start は 書かない（window.__devMihate({ area: 'toomi' }) で 第3幕を おえた セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, settle, step } = pt;
  const TEAM = { extra: [['hanekoma', 75], ['piichiku', 75], ['kayane', 75], ['ichimatsu', 75], ['raiun', 75]], level: 75 };
  /** 話しかけて たたかう ボス（四方守）。乱数で まける ことが ある → 回復して 3 かいまで やりなおす（流れを みる ため） */
  const talkWin = async (npc, flag, label) => {
    const at = await pt.pos();
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: at.map, x: at.x, y: at.y, facing: at.facing });
      await pt.talk(npc);
      if ((await pt.flags())[flag] || tries >= 3) break;
      log(`  [retry] ${label}（${tries} かいめ まけ）`);
    }
    await pt.expectFlag(flag);
  };

  /** にげる（刻みの主の 1 かいめ。主たちの 戦いは シンボル あつかいで ふだんは 戦うので） */
  const flee = async (t) => {
    if (t.mode === 'command') { await pt.press('ArrowDown', 30); await pt.press('ArrowRight', 30); await pt.press('z', 120); }
    else await pt.press('z', 70);
  };
  /** 戦う（にげない）。刻みの主の 2 かいめ に つかう */
  const fight = (t) => pt.fight(t);

  // エンディング（MihateCreditsScene）: 場面ごとに 1 まい、さいごの 机で 1 まい
  const creditShots = new Set();
  pt.handle('MihateCreditsScene', async () => {
    const c = await page.evaluate(() => { const s = window.__game.scenes.top; return { t: s.t, phase: s.phase, endT: s.endT }; });
    if (c.phase === 'roll') {
      const idx = Math.floor(c.t / 420);
      if (c.t % 420 > 210 && !creditShots.has(idx)) { creditShots.add(idx); await shot(`credits_${idx}`); }
      await pt.sleep(120);
      return;
    }
    if (c.phase === 'end' && c.endT > 100 && !creditShots.has('desk')) { creditShots.add('desk'); await shot('credits_desk'); }
    if (c.phase === 'end' && c.endT > 100) await pt.press('z', 200);
    else await pt.sleep(120);
  });

  await pt.stage('ノロシの きたの みさきから トオミじまへ', async () => {
    await pt.devMihate({ ...TEAM, area: 'toomi' });
    await pt.time(10);
    await pt.weather('clear');
    await shot('noroshi_cape_clear');
    await pt.go('toomi');
    await pt.walk(31, 57);
    await pt.expectFlag('mh_to_arrive');
    await shot('toomi_arrive');
  });

  await pt.stage('院の 野営', async () => {
    await pt.talk('nagame_to');
    await pt.expectFlag('mh_to_camp_talk');
    await pt.talk('hakobe_to');
    await shot('toomi_camp');
  });

  await pt.stage('南の 門: ぬりてが みちを あける', async () => {
    await pt.walk(31, 52);
    await step('up');
    await settle();
    await pt.expectFlag('mh_to_grunt_pass');
    await shot('toomi_gate_aside');
    await pt.walk(31, 40);
    await shot('toomi_middle');
    await pt.walk(31, 31);
    await shot('toomi_base_front');
  });

  await pt.stage('北の はなの 霧（F3 まで とおれない）', async () => {
    await pt.walk(31, 16);
    // 霧の 絵を みる（開発用の 天気の 上書きを はずす）
    await pt.weather(null);
    await shot('toomi_north_fog');
    await pt.inspect(34, 14, 'しろい ランタン');
    await pt.expectFlag('mh_to_north_fog');
    await step('up');
    await step('up');
    await step('up');
    await settle();
    const p = await pt.pos();
    if (p.y < 13) throw new Error(`霧を ぬけて しまった (${p.x},${p.y})`);
    await shot('toomi_north_fog_back');
    await pt.weather('clear');
  });

  await pt.stage('遠見台 1 かい・2 かい（カスレ F1）', async () => {
    await pt.heal();
    await pt.go('toomi_base_1f');
    await step('up');
    await settle();
    await pt.expectFlag('mh_to_base_enter');
    await shot('base_1f_walls');
    // オートの たたかいは 乱数で まける ことが ある → 回復して 3 かいまで やりなおす（流れを みる ため）
    // devMihate の 手持ちは 努力値 0。カスレ（ボスの 型つき）の まえに ふつうの チームの レベルで 努力値を つける
    await pt.boost(76);
    await pt.go('toomi_base_2f');
    for (let tries = 1; ; tries++) {
      await pt.heal();
      // まけると 島の みなみに もどされる → その場に もどる
      if (tries > 1) await pt.setState({ map: 'toomi_base_2f', x: 8, y: 16, facing: 'up' });
      else await pt.walk(8, 16);
      await step('up');
      await settle();
      if ((await pt.flags()).mh_kasure_last || tries >= 3) break;
      log(`  [retry] カスレ（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_kasure_last');
    await shot('base_2f_after_kasure');
  });

  await pt.stage('遠見台 3 かい（ウスズミ F2・F3）', async () => {
    await pt.heal();
    await pt.go('toomi_base_3f');
    await pt.inspect(5, 21, 'ウスズミの うら にっし');
    await pt.expectFlag('mh_to_lore27');
    await pt.heal();
    // ウスズミ（エース 77）に あわせて きたえる。乱数で まける ことが ある → 3 かいまで やりなおす
    await pt.boost(79);
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: 'toomi_base_3f', x: 16, y: 10, facing: 'up' });
      else { await pt.walk(16, 10); await shot('base_3f_before'); }
      await step('up');
      await settle();
      if ((await pt.flags()).mh_usuzumi_defeated || tries >= 3) break;
      log(`  [retry] ウスズミ（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_usuzumi_defeated');
    await pt.expectFlag('mh_tensoku_open');
    await shot('base_3f_after');
    await pt.talk('usuzumi_after');
    await pt.expectMap('toomi');
    await shot('toomi_after_base');
  });

  await pt.stage('北の はな: 塔が あらわれる', async () => {
    await pt.walk(31, 16);
    await shot('toomi_tower_revealed');
    await pt.talk('nagame_n');
    await pt.walk(32, 10);
    await shot('toomi_tower_door');
    await pt.go('tensoku_1f');
  });

  await pt.stage('塔 1F: ケイ 5・院長・のろしの あかり・コチ', async () => {
    await pt.boost(80);
    // ケイ 5 は 乱数で まける ことが ある → 回復して 3 かいまで やりなおす
    const atKei = await pt.pos();
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: atKei.map, x: atKei.x, y: atKei.y, facing: 'up' });
      await step('up');
      await settle();
      if ((await pt.flags()).mh_kei5_done || tries >= 3) break;
      log(`  [retry] ケイ 5（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_kei5_done');
    await pt.expectFlag('mh_te_kuga_arrive');
    await shot('tensoku_1f_kuga');
    await pt.inspect(3, 13, 'あかり 1');
    await pt.inspect(20, 13, 'あかり 2');
    await shot('tensoku_1f_lamps');
    await pt.inspect(6, 19, 'あかり 3');
    await pt.expectFlag('mh_te_shutter_e');
    await shot('tensoku_1f_open');
    await talkWin('kochi', 'mh_shiho_e', 'コチ');
    await pt.expectFlag('mh_shiho_e');
    await pt.go('tensoku_2f');
  });

  await pt.stage('塔 2F: ほしかご・ヒザカリ', async () => {
    await pt.inspect(3, 7, 'ほしかご 1');
    await pt.inspect(20, 11, 'ほしかご 2');
    await pt.inspect(4, 18, 'ほしかご 3');
    await talkWin('hizakari', 'mh_shiho_s', 'ヒザカリ');
    await pt.expectFlag('mh_te_pot');
    await pt.expectFlag('mh_shiho_s');
    await shot('tensoku_2f_after');
    await pt.go('tensoku_3f');
  });

  await pt.stage('塔 3F: ゆうひの かね・イリヒ', async () => {
    await shot('tensoku_3f_glass');
    // まちがえる（きいろ → むらさき）と はじめから
    await pt.inspect(19, 15, 'かね きいろ');
    await pt.inspect(12, 19, 'かね むらさき');
    await pt.expectFlag('mh_te_bells', false);
    await pt.inspect(19, 15, 'かね きいろ');
    await pt.inspect(4, 15, 'かね だいだい');
    await pt.inspect(12, 19, 'かね むらさき');
    await pt.expectFlag('mh_te_bells');
    await talkWin('irihi', 'mh_shiho_w', 'イリヒ');
    await pt.expectFlag('mh_shiho_w');
    await pt.go('tensoku_4f');
  });

  await pt.stage('塔 4F: 星の いし・ホクシン', async () => {
    await shot('tensoku_4f_dark');
    await pt.inspect(5, 19, 'ほし 3');
    await pt.inspect(2, 20, 'よみさしの ノート');
    await pt.inspect(18, 19, 'ほし 4');
    await pt.inspect(18, 12, 'ほし 2');
    await pt.inspect(5, 12, 'ほし 1');
    await pt.expectFlag('mh_te_stars');
    await shot('tensoku_4f_lit');
    await talkWin('hokushin', 'mh_shiho_n', 'ホクシン');
    await pt.expectFlag('mh_shiho_n');
    await pt.go('tensoku_5f');
  });

  await pt.stage('塔 5F: 院長クガ', async () => {
    await pt.boost(82);
    for (let tries = 1; ; tries++) {
      await pt.heal();
      if (tries > 1) await pt.setState({ map: 'tensoku_5f', x: 12, y: 10, facing: 'up' });
      else { await pt.walk(12, 10); await shot('tensoku_5f_before'); }
      await step('up');
      await settle();
      if ((await pt.flags()).mh_kuga_defeated || tries >= 3) break;
      log(`  [retry] クガ（${tries} かいめ まけ）`);
    }
    await pt.expectFlag('mh_kuga_defeated');
    await shot('tensoku_5f_after');
    await pt.go('tensoku_top');
  });

  await pt.stage('てっぺん: 刻みの主（いちど にげる）', async () => {
    await pt.heal();
    await pt.walk(12, 14);
    await shot('tensoku_top');
    pt.handle('BattleScene', flee);
    await step('up');
    await settle();
    pt.handle('BattleScene', null);
    await pt.expectFlag('mh_kizami_done', false);
    await pt.expectFlag('mh_game_clear', false);
    await pt.expectMap('tensoku_top');
    await shot('tensoku_top_ran');
  });

  await pt.stage('てっぺん: 刻みの主 → エンディング', async () => {
    await pt.heal();
    pt.handle('BattleScene', fight);
    const p = await pt.pos();
    await pt.walk(p.x, 14);
    await step('up');
    await settle(6000);
    pt.handle('BattleScene', null);
    await pt.expectFlag('mh_kizami_done');
    await pt.expectFlag('mh_game_clear');
    await pt.expectMap('motoi_dorm');
    await shot('dorm_after_clear');
    await pt.inspect(6, 2, 'つくえ');
    await shot('dorm_desk');
    // エンディングの あとの セーブ（writeSave）は 画面の「じどうで レポートを かいた」と 寮の 机の 絵で みる
  });

  await pt.stage('クリアの あと: ねむる イシブミ', async () => {
    const caught = (await pt.flags()).mh_kizami_caught;
    if (caught) { log('  (つかまえたので ねむる イシブミは いない)'); return; }
    await pt.setState({ map: 'tensoku_top', x: 12, y: 12, facing: 'up' });
    await shot('tensoku_top_rest');
  });
}

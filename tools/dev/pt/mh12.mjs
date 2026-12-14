/**
 * 通しプレイ ミハテ クリア後 A（src/world/mihate/postgame/。STORY.md §5.7 Z1〜Z3、WORLD.md §4.16）:
 * てんそくぎの まの くもの かべ（ゆるしぶみ まえ）→ モトイの いんちょうしつで クガから くうろの ゆるしぶみ
 * → てんそくぎの ま の 北から 雲の通い路（滑空で ひがしの くもじま → もどって また とぶ → 北の くもはら → 門の こじま）
 * → 空路の門: 門番アマノセキの ためし（カプセルは はじかれる）→ つかまえる 戦いで いちど にげる → もう いちど → つかまえる
 * → そらの みなと（ソラツギ地方。何年も あと）→ アマツシマ → きょうどう けんきゅうじょ（ツクモはかせ）
 * → しれんの やかた（おさななじみ）→ てんくうの とう おくじょう（そらの おうじゃ。体験版の セーブ なし → あり）
 * → てんの はし → ルーンの さいだん（ユウナギ）→ みなとの そらの ふねで モトイへ かえる。
 * start は 書かない（window.__devMihate({ area: 'postgame' }) で クリアした セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, settle, step } = pt;
  const TEAM = { extra: [['hanekoma', 85], ['piichiku', 85], ['kayane', 85], ['ichimatsu', 85]], level: 86 };

  const at = async (x, y, label = '') => {
    const p = await pt.pos();
    if (p.x !== x || p.y !== y) throw new Error(`${label} (${x},${y}) の はずが (${p.x},${p.y}) ${p.map}`);
  };
  /** オートの たたかいは 乱数で まける ことが ある → 回復して 3 かいまで やりなおす（流れを みる ため） */
  const winWithRetry = async (map, npc, flag) => {
    for (let tries = 1; ; tries++) {
      await pt.talk(npc);
      if ((await pt.flags())[flag]) break;
      if (tries >= 3) break;
      log(`  [retry] ${npc}（${tries} かいめ まけ）`);
      await pt.heal();
      if ((await pt.pos()).map !== map) await pt.go(map);
    }
    await pt.expectFlag(flag);
  };
  /** とびだし台 (x,y) で dir を むいて しらべる → (tx,ty) に おりる */
  const glide = async (x, y, dir, tx, ty) => {
    await pt.walk(x, y);
    await settle();
    await pt.face(dir);
    log(`🪂 ${x},${y} ${dir}`);
    await pt.press('z', 200);
    await settle();
    await at(tx, ty, `滑空 ${x},${y}`);
  };

  // 戦いの すすめかた: plan で 門番の ときだけ かえる（ふだんは 野生は にげ、トレーナー・シンボルは たたかう）
  let plan = null;
  let shotKey = null;
  const fight = async (t) => {
    if (t.mode === 'command') { await pt.press('ArrowUp', 30); await pt.press('ArrowLeft', 30); await pt.press('z', 120); }
    else if (t.mode === 'moves') { await page.evaluate(() => window.__pt.bestMove()); await pt.press('z', 120); }
    else if (t.mode === 'target') { await page.evaluate(() => window.__pt.bestTarget()); await pt.press('z', 120); }
    else await pt.press('z', 70);
  };
  const flee = async (t) => {
    if (t.mode === 'command') { await pt.press('ArrowDown', 30); await pt.press('ArrowRight', 30); await pt.press('z', 120); }
    else await pt.press('z', 70);
  };
  /** カプセルを なげる（バッグの 画面を とばして 戦いに じかに わたす。ルーンカプセルは かならず つかまる） */
  const ball = async (name) => {
    await page.evaluate(() => { const s = window.__game.scenes.top; s.mode = 'steps'; s.submit({ kind: 'ball', item: 'rune_capsule' }); });
    for (let k = 0; k < 12; k++) { await pt.sleep(250); await pt.press('z', 60); }
    await shot(name);
  };
  pt.handle('BattleScene', async (t) => {
    const k = `${t.kind}:${t.trainer}:${plan}`;
    if (shotKey !== k) {
      shotKey = k;
      log(`  ⚔ ${t.trainer ?? (t.symbol ? 'シンボル' : '野生')} ${plan ?? ''}`);
      await pt.sleep(1200);
      await shot(`battle_${t.trainer ? 'trainer' : t.symbol ? 'symbol' : 'wild'}${plan ? `_${plan}` : ''}`);
    }
    if (t.mode === 'command' && plan === 'try_ball') { plan = 'fight'; await ball('gate_trial_capsule_bounced'); return; }
    if (t.mode === 'command' && plan === 'catch') { plan = null; await ball('gate_caught'); return; }
    // ためしに かったら つぎの つかまえる 戦いは いちど にげる（もう 1 ど いどめる ことを みる）
    if (plan === 'fight' && (await pt.flags()).mh_pg_gate_trial) plan = 'flee';
    if (plan === 'flee' || (!plan && t.kind === 'wild' && !t.symbol)) { await flee(t); return; }
    await fight(t);
  });

  await pt.stage('クリアの あと: てんそくぎの まの くもの かべ', async () => {
    await pt.devMihate({ ...TEAM, area: 'postgame' });
    await pt.time(10);
    await pt.weather('clear');
    await pt.expectFlag('mh_game_clear');
    await pt.setState({ map: 'tensoku_top', x: 12, y: 20, facing: 'up' });
    await pt.walk(12, 4);
    await shot('tensoku_top_veil');
    await pt.inspect(12, 3, 'くもの かべ');
    await step('up');
    await settle();
    await pt.expectMap('tensoku_top');
  });

  await pt.stage('Z1 いんちょうしつ: くうろの ゆるしぶみ', async () => {
    await pt.setState({ map: 'motoi_institute_2f', x: 12, y: 5, facing: 'up' });
    await shot('institute_2f');
    await pt.talk('kuga');
    await pt.expectFlag('mh_kuuro_pass');
    const n = await page.evaluate(() => window.__game.save.bag.kuuro_pass ?? 0);
    if (n !== 1) throw new Error('くうろの ゆるしぶみ が ない');
    await shot('institute_2f_pass');
  });

  await pt.stage('Z2 雲の通い路（滑空と のぼりかぜ）', async () => {
    await pt.setState({ map: 'tensoku_top', x: 12, y: 20, facing: 'up' });
    await shot('tensoku_top_open');
    await pt.go('kumo_kayoiji');
    await pt.expectFlag('mh_pg_road_arrive');
    await shot('kayoiji_south');
    await glide(22, 64, 'right', 32, 64);
    await shot('kayoiji_east_isle');
    // もどりの 台（にしへ）も ためして、また ひがしへ
    await glide(30, 60, 'left', 20, 60);
    await glide(22, 64, 'right', 32, 64);
    await pt.inspect(38, 50, 'くもの かよいじの 立て札');
    await pt.walk(36, 30);
    await shot('kayoiji_north_field');
    await glide(24, 14, 'up', 24, 9);
    await shot('kayoiji_gate_isle');
    await pt.heal();
    await pt.go('kayoiji_gate');
  });

  await pt.stage('Z2 空路の門: 門番アマノセキ（ためし → にげる → つかまえる）', async () => {
    await pt.heal();
    await shot('gate_before');
    plan = 'try_ball';
    await pt.walk(12, 12);
    await step('up');
    await settle();
    // ためしに かち、つかまえる 戦いで にげた（フラグは ためしの しるし だけ）
    await pt.expectFlag('mh_pg_gate_trial');
    if ((await pt.flags()).mh_gatekeeper_done) throw new Error('にげる まえに 門が ひらいた');
    await shot('gate_after_flee');
    await pt.heal();
    plan = 'catch';
    await pt.walk(12, 12);
    await step('up');
    await settle();
    await pt.expectFlag('mh_gatekeeper_done');
    await pt.expectFlag('mh_amanoseki_caught');
    await shot('gate_open');
    await pt.go('sora_no_minato');
  });

  await pt.stage('Z3 そらの みなと（何年も あと）', async () => {
    await pt.expectFlag('mh_soratsugi_arrived');
    await shot('minato_arrive');
    await pt.walk(20, 12);
    await shot('minato_ship');
    await pt.go('sg_amatsushima');
    await pt.walk(34, 9);
    await shot('amatsushima_lab_front');
  });

  await pt.stage('Z3 きょうどう けんきゅうじょ（ツクモはかせ）', async () => {
    await pt.go('sg_amatsushima_lab');
    await pt.talk('tsukumo');
    await pt.expectFlag('mh_pg_tsukumo_met');
    await pt.expectFlag('mh_pg_tsukumo_gift');
    await shot('lab_tsukumo');
    await pt.inspect(8, 5, 'ナガメからの てがみ');
    await pt.go('sg_amatsushima');
  });

  await pt.stage('Z3 しれんの やかた（おさななじみ）', async () => {
    await pt.boost(92);
    await pt.go('sg_trial_hall');
    await shot('trial_hall');
    await winWithRetry('sg_trial_hall', 'pg_friend', 'mh_pg_friend_won');
    await pt.heal();
    await pt.go('sg_amatsushima');
  });

  await pt.stage('Z3 そらの おうじゃ（体験版の セーブ なし → あり）', async () => {
    // 流れを みる ため（オートの たたかいは おうじゃに まける ことが ある）
    await pt.boost(100);
    await pt.go('sg_sky_tower_top');
    await shot('tower_top');
    await winWithRetry('sg_sky_tower_top', 'pg_ouja', 'mh_pg_ouja_won');
    await pt.heal();
    // 体験版の セーブを スロット 3 に おく（よむ だけ。名前と 手持ちが かわる）
    await page.evaluate(async (base) => {
      const { newSave, writeSave } = await import(/* @vite-ignore */ `${base}src/save/save.ts`);
      const { createMonster } = await import(/* @vite-ignore */ `${base}src/game/monster.ts`);
      const s = newSave('soratsugi');
      s.started = true;
      s.name = 'ツバサ';
      s.rival = 'ハルト';
      s.vars.starter = 1;
      s.flags.game_clear = true;
      s.party = [createMonster('hibanagiri', 72), createMonster('amakakeru', 75), createMonster('kazamidori', 70)];
      const slot = window.__game.slot;
      await writeSave(s, 3);
      window.__game.slot = slot;
    }, new URL(page.url()).pathname);
    await pt.talk('pg_ouja');
    await shot('tower_top_trial_save');
    await pt.heal();
    await pt.go('sg_amatsushima');
  });

  await pt.stage('Z3 てんの はし → ルーンの さいだん（ユウナギ）', async () => {
    await pt.go('sg_sky_bridge');
    await pt.go('sg_ruins_3f');
    await pt.talk('pg_yunagi');
    await pt.expectFlag('mh_pg_yunagi_guide');
    await shot('ruins_yunagi');
    await pt.go('sg_sky_bridge');
    await pt.go('sg_amatsushima');
  });

  await pt.stage('そらの ふねで ミハテへ かえる', async () => {
    await pt.go('sora_no_minato');
    pt.choose(/どこへ いく/, 'ミハテ モトイ');
    await pt.inspect(27, 11, 'そらの ふなのり');
    await settle();
    await pt.expectMap('motoi');
    await shot('back_to_motoi');
  });
}

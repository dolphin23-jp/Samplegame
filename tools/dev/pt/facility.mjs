/**
 * 通しプレイ クリア後: バトル施設「かざしるべの やかた」。
 * アマツシマの にしの はしから こじまへ → ロビー（きろくの いた）→ うけつけで 3 匹えらんで ちょうせん
 * → 1 しょうぶ かって「やすむ」（レポートを かいて タイトルへ）→ つづきから → ロビーで つづける
 * → もう 1 しょうぶ → リタイア → こうかんがかりで BP を どうぐに かえる → トレーナーカード。
 * 手持ちには わざと でられない モンスター（アマカケル）・おなじ しゅるい・おなじ もちものを まぜて、
 * えらぶ 画面の しるしも 撮る。
 *
 * 使い方: node tools/dev/playthrough.mjs facility [--ipad]
 */
export const start = {
  map: 'amatsushima', x: 4, y: 19, facing: 'left',
  flags: [
    'intro_done', 'got_starter', 'got_dex', 'rival1_done', 'got_tide_board', 'got_wind_feather', 'volcano_base_cleared',
    'rival2_done', 'trial4_done', 'trial5_done', 'trial6_done', 'visited_satoyama', 'ch3_yunagi_met', 'ch3_rival3_done',
    'ch3_b7', 'ch3_rune_door', 'bridge_open', 'ch3_b8', 'yunagi_defeated', 'sym_amakakeru', 'ch3_amaka_judged',
    'ch3_tower_gate', 'ch3_rival4_done', 'game_clear',
  ],
  badges: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'],
  // 0: でられない / 1・3: おなじ もちもの / 1・5: おなじ しゅるい
  party: [['amakakeru', 70], ['unryu', 62], ['oboromusha', 60], ['shinkaiou', 60], ['enzan', 60], ['unryu', 58]],
  items: { dex: 1, tide_board: 1, wind_feather: 1, town_map: 1 },
  money: 50000,
  vars: { starter: 1 },
};

/** 画面に いる シーンの 中身（えらぶ 画面・こうかん 画面） */
const sceneState = (pt) => pt.page.evaluate(() => {
  const t = window.__game.scenes.top;
  const r = { cursor: t.cursor };
  if (t.constructor.name === 'TeamSelectScene') {
    r.picked = [...t.picked];
    r.issues = t.party.map((_, i) => t.issue(i));
  }
  if (t.constructor.name === 'ExchangeScene') {
    r.qty = !!t.qty;
    r.tab = t.tab;
    r.rows = t.rows().length;
  }
  return r;
});

const facilityState = (pt) => pt.page.evaluate(() => {
  const s = window.__game.save;
  const f = s.facility;
  return {
    points: f?.points ?? 0, earned: f?.earned ?? 0, best: f?.records.single.best ?? 0, last: f?.records.single.last ?? 0,
    challenge: f?.challenge ? { wins: f.challenge.wins, status: f.challenge.status } : null,
    levels: s.party.map((m) => m.level),
  };
});

export default async function (pt) {
  const { page, log, shot, sleep, press } = pt;
  const before = await facilityState(pt);

  // ------------------------------------------------------------ 画面ごとの 進めかた
  // 3 匹を えらぶ: えらべる 枠を 上から じゅんに。3 匹 そろったら 撮って けってい
  let teamShots = 0;
  pt.handle('TeamSelectScene', async () => {
    const st = await sceneState(pt);
    if (teamShots === 0) { await sleep(300); await shot('team_select'); teamShots++; }
    if (st.picked.length >= 3) {
      if (teamShots === 1) { await sleep(200); await shot('team_select_ready'); teamShots++; }
      log(`  [team] ${st.picked.join(',')}（しるし: ${st.issues.map((x) => x ?? '-').join(',')}）`);
      await press('z', 300);
      return;
    }
    const want = st.issues.findIndex((x, i) => x === null && !st.picked.includes(i));
    if (want < 0) throw new Error(`えらべる 枠が ない（${JSON.stringify(st)}）`);
    const c = st.cursor;
    if (c === want) { await press('z', 150); return; }
    const [cr, cc, wr, wc] = [Math.floor(c / 2), c % 2, Math.floor(want / 2), want % 2];
    if (c >= 6) await press('ArrowUp', 80);
    else if (cr < wr) await press('ArrowDown', 80);
    else if (cr > wr) await press('ArrowUp', 80);
    else await press(cc < wc ? 'ArrowRight' : 'ArrowLeft', 80);
  });

  // きろくの いた: 撮って とじる
  pt.handle('RecordScene', async () => {
    await sleep(300);
    await shot('record_board');
    await press('z', 250);
  });

  // こうかん: さいしょの たなの いちばん 下（やすい きのみ）を 1 こ。数の 窓も 撮る
  let exStep = 0;
  pt.handle('ExchangeScene', async () => {
    const st = await sceneState(pt);
    if (exStep >= 2) { await press('x', 250); return; }
    if (st.qty) { await sleep(200); await shot('exchange_qty'); exStep = 2; await press('z', 300); return; }
    if (exStep === 0) { await sleep(300); await shot('exchange'); exStep = 1; }
    if (st.cursor !== st.rows - 1) { await press('ArrowUp', 80); return; }
    await press('z', 250);
    // 数の 窓が 出なければ（BP が たりない など）おしまい
    if (!(await sceneState(pt)).qty) exStep = 2;
  });

  // バトルルーム: あいてが 歩いて きて あいさつ する ところを 1 まい
  let hallShot = false;
  pt.handle('MessageScene', async () => {
    if (!hallShot) {
      const p = await pt.pos();
      const foe = await page.evaluate(() => window.__pt.actor('foe'));
      if (p?.map === 'kazashirube_hall' && foe?.visible && !p.moving) { hallShot = true; await sleep(300); await shot('battle_room'); }
    }
    await press('z', 50);
  });

  // かった あと: 1 回目は やすむ（タイトルへ）、2 回目は リタイア
  let after = 0;
  pt.choose(/れんしょう ちゅう。 どうする/, () => (after++ === 0 ? 'やすむ' : 'リタイア'));
  // レポートの 問いは ふだん「いいえ」なので、やかたの ものは「はい」
  pt.choose(/ちょうせん しますか|ゲームを おわります/, 'はい');

  // ------------------------------------------------------------ 道すじ
  await pt.stage('こじまへ', async () => {
    // そだてた チーム（どりょくち）に して おく
    await page.evaluate(async () => {
      const { maxHp } = await import(/* @vite-ignore */ `${location.pathname}src/game/monster.ts`);
      const p = window.__game.save.party;
      p[1].item = 'one_band';
      p[3].item = 'one_band';
      p[4].item = 'moss';
      for (const m of p) {
        m.evs = { hp: 4, atk: 128, def: 0, spa: 124, spd: 0, spe: 252 };
        m.hp = maxHp(m);
      }
    });
    await pt.go('kazashirube');
    await pt.go('kazashirube_lobby');
  });

  await pt.stage('きろくの いた', async () => {
    await pt.inspect(7, 2, 'きろくの いた');
  });

  await pt.stage('ちょうせん（かつ → やすむ → つづき → かつ → リタイア）', async () => {
    // あいては ときの シードで かわるので、まけたら もう いちど（2 かい かって やすむ・つづき・リタイアを とおすまで）
    for (let tries = 1; after < 2; tries++) {
      if (tries > 5) throw new Error(`5 かい ちょうせんしても 2 しょう できない（かった あとの 選択 ${after} 回）`);
      await pt.talk('desk');
      await pt.expectMap('kazashirube_lobby');
      const st = await facilityState(pt);
      log(`  [facility] ${tries} かいめ: BP ${st.points}（ごうけい ${st.earned}）/ さいこう ${st.best} / まえ ${st.last} / ちょうせん ${JSON.stringify(st.challenge)} / Lv ${st.levels.join(',')}`);
      if (st.challenge) throw new Error('ちょうせんが のこっている');
      if (JSON.stringify(st.levels) !== JSON.stringify(before.levels)) throw new Error(`レベルが もどっていない（${before.levels} → ${st.levels}）`);
    }
    const st = await facilityState(pt);
    if (st.earned < before.earned + 2 || st.best < 1) throw new Error('BP・きろくが ふえていない');
  });

  await pt.stage('こうかん', async () => {
    const bag0 = await page.evaluate(() => ({ ...window.__game.save.bag }));
    const bp0 = (await facilityState(pt)).points;
    await pt.talk('clerk');
    const bag1 = await page.evaluate(() => ({ ...window.__game.save.bag }));
    const bp1 = (await facilityState(pt)).points;
    const got = Object.keys(bag1).filter((k) => (bag1[k] ?? 0) > (bag0[k] ?? 0));
    log(`  [exchange] BP ${bp0} → ${bp1} / もらった: ${got.join(',') || 'なし'}`);
    if (!got.length || bp1 >= bp0) throw new Error('こうかん できていない');
  });

  await pt.stage('トレーナーカード', async () => {
    // しるしが 出る ところを 見るため、あるじに かった ことに する（流れは テストで みる）
    await page.evaluate(async () => {
      const g = window.__game;
      g.save.facility.master.silver.wins = 1;
      const { TrainerCardScene } = await import(/* @vite-ignore */ `${location.pathname}src/ui/trainerCard.ts`);
      g.scenes.push(new TrainerCardScene(g));
    });
    await sleep(500);
    await shot('trainer_card_symbol');
    await press('z', 300);
    await page.evaluate(() => { window.__game.save.facility.master.silver.wins = 0; });
    await pt.settle();
  });
}

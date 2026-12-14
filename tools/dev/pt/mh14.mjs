/**
 * 通しプレイ ミハテ クリア後 B（src/world/mihate/postgame2/。STORY.md §5.7、FEATURES.md §16）:
 * しるべ守の 本気（ハニ）→ スミナワ ちずてんの ケイ（毎週）→ モトイの 手合わせ所（5 にん ＋ でし頭）
 * → ヨツツジの いちばの ニジミ（なぞなぞ）→ ノロシの ウスズミ（依頼 ぬりての けじめ）
 * → けいじばんの よぞらの うわさ → はれた 夜の ホシヨミ（さいしょは にげる → うつった 場所で もう いちど → つかまえる）。
 * start は 書かない（window.__devMihate({ area: 'postgame' }) で クリアした セーブを つくる）。
 */
export default async function (pt) {
  const { page, log, shot, settle } = pt;
  const TEAM = { extra: [['hanekoma', 90], ['piichiku', 90], ['kayane', 90], ['ichimatsu', 90]], level: 92 };
  const base = new URL(page.url()).pathname;

  const vars = () => page.evaluate(() => ({ ...window.__game.save.vars }));
  const expectVar = async (k, want) => {
    const v = (await vars())[k] ?? 0;
    if (typeof want === 'function' ? !want(v) : v !== want) throw new Error(`変数 ${k} = ${v}`);
    log(`  ✓ ${k} = ${v}`);
  };
  /** ゲームの モジュールを ページで よむ */
  const inPage = (fn, arg) => page.evaluate(fn, { base, arg });

  // 戦いの すすめかた: plan が 'hoshi_fight' なら 1 ターン たたかう、'hoshi_catch' なら ルーンカプセル。ほかは たたかう
  let plan = null;
  let shotKey = null;
  const fight = async (t) => {
    if (t.mode === 'command') { await pt.press('ArrowUp', 30); await pt.press('ArrowLeft', 30); await pt.press('z', 120); }
    else if (t.mode === 'moves') { await page.evaluate(() => window.__pt.bestMove()); await pt.press('z', 120); }
    else if (t.mode === 'target') { await page.evaluate(() => window.__pt.bestTarget()); await pt.press('z', 120); }
    else await pt.press('z', 70);
  };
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
      await shot(`battle_${t.trainer ? t.trainer : t.symbol ? 'symbol' : 'wild'}${plan ? `_${plan}` : ''}`);
    }
    if (t.mode === 'command' && plan === 'hoshi_catch') { plan = null; await ball('hoshiyomi_caught'); return; }
    await fight(t);
  });

  await pt.stage('クリアの あと: しるべ守の 本気（ハニ）', async () => {
    await pt.devMihate({ ...TEAM, area: 'postgame' });
    await pt.time(10);
    await pt.weather('clear');
    await pt.expectFlag('mh_game_clear');
    // 試練の 道の でしは とばして しるべ守の まえから（流れを みる ため 手持ちは つよめ）
    await pt.setState({ map: 'trial_benigara', x: 11, y: 3, facing: 'up' });
    await pt.boost(100);
    await pt.heal();
    await shot('leader_hani_before');
    await pt.talk('hani_tr');
    await pt.expectFlag('mh_pg_leader_hani');
    await expectVar('mh_pg2_lw_hani', (v) => v > 0);
    await shot('leader_hani_after');
    // おなじ 週は もう いちど できない（ことばだけ）
    await pt.talk('hani_tr');
    await pt.heal();
  });

  await pt.stage('スミナワ ちずてん: ケイ（毎週）', async () => {
    await pt.setState({ map: 'motoi_suminawa', x: 5, y: 7, facing: 'up' });
    await shot('suminawa_kei');
    await pt.talk('pg2_kei');
    await pt.expectFlag('mh_pg_kei_weekly');
    await expectVar('mh_pg2_kei_week', (v) => v > 0);
    await pt.talk('pg2_tsuzuri');
    await shot('suminawa_after');
    await pt.heal();
  });

  await pt.stage('モトイの 手合わせ所（5 にん ＋ でし頭）', async () => {
    await pt.setState({ map: 'motoi_dojo', x: 7, y: 10, facing: 'up' });
    await pt.inspect(7, 3, 'しはん');
    await expectVar('mh_dojo_week', (v) => v > 0);
    await shot('dojo_after');
    await pt.heal();
  });

  await pt.stage('ヨツツジの いちば: ニジミの なぞなぞ', async () => {
    // その 日の もんだいの こたえを えらぶ
    const ans = await inPage(async ({ base: b }) => {
      const { RIDDLES, riddleOfDay } = await import(/* @vite-ignore */ `${b}src/world/mihate/postgame2/riddles.ts`);
      const { currentClock } = await import(/* @vite-ignore */ `${b}src/game/clock.ts`);
      const r = RIDDLES[riddleOfDay(currentClock(window.__game.save).day)];
      return r.choices[r.answer];
    });
    log(`  こたえ: ${ans}`);
    pt.choose(/こたえは どれ/, ans);
    await pt.setState({ map: 'yotsutsuji_market', x: 7, y: 8, facing: 'up' });
    await shot('market_nijimi');
    await pt.talk('pg2_nijimi');
    await expectVar('mh_pg2_riddle_wins', 1);
    await expectVar('mh_pg2_riddle_day', (v) => v > 0);
  });

  await pt.stage('ノロシ: 霧守ウスズミの 依頼（ぬりての けじめ）', async () => {
    await pt.weather('clear');
    await pt.setState({ map: 'noroshi', x: 23, y: 15, facing: 'left' });
    await shot('noroshi_usuzumi');
    await pt.talk('pg2_usuzumi');
    const st = async () => inPage(() => window.__game.save.quests?.mh_q59a?.state ?? null);
    if ((await st()) !== 'active') throw new Error(`依頼 mh_q59a が ${await st()}`);
    await pt.setState({ map: 'sokusen11', x: 26, y: 33, facing: 'right' });
    await shot('sokusen11_holdout');
    await pt.talk('trainer_mh_pg2_holdout');
    await pt.expectFlag('trainer_mh_pg2_holdout');
    await pt.heal();
    await pt.setState({ map: 'noroshi', x: 23, y: 15, facing: 'left' });
    await pt.talk('pg2_usuzumi');
    if ((await st()) !== 'claimed') throw new Error(`依頼 mh_q59a が ${await st()}`);
    log('  ✓ mh_q59a claimed');
    await shot('noroshi_usuzumi_done');
  });

  /** きょうの ホシヨミの 場所（いなければ 日を すすめる） */
  const hoshiSpot = async () => {
    for (let k = 0; k < 20; k++) {
      const p = await inPage(async ({ base: b }) => {
        const { hoshiyomiToday, HOSHI_SPOTS } = await import(/* @vite-ignore */ `${b}src/world/mihate/postgame2/hoshiyomi.ts`);
        const { currentClock } = await import(/* @vite-ignore */ `${b}src/game/clock.ts`);
        const sv = window.__game.save;
        const day = currentClock(sv).day;
        const s = hoshiyomiToday(sv, day);
        return s ? { ...s, i: HOSHI_SPOTS.indexOf(s), day } : { day };
      });
      if (p.map) return p;
      log(`  （日 ${p.day} は はれた ところが ない → つぎの 日）`);
      await page.evaluate((d) => window.__game.debug.setDay(d + 1), p.day);
    }
    throw new Error('ホシヨミの 場所が みつからない');
  };
  const meetHoshi = async (label) => {
    const p = await hoshiSpot();
    log(`  ホシヨミ: ${p.map} (${p.x},${p.y}) ${p.name}`);
    await pt.time(22);
    await pt.weather('clear');
    await pt.setState({ map: p.map, x: p.x, y: p.y + 1, facing: 'up' });
    await pt.time(22);
    await pt.weather('clear');
    await shot(`hoshiyomi_${label}`);
    await pt.talk(`pg2_hoshiyomi_${p.i}`);
    return p;
  };

  await pt.stage('けいじばんの よぞらの うわさ', async () => {
    const p = await hoshiSpot();
    const rumor = await inPage(async ({ base: b, arg }) => {
      const { hoshiyomiRumor } = await import(/* @vite-ignore */ `${b}src/world/mihate/postgame2/hoshiyomi.ts`);
      return hoshiyomiRumor(window.__game.save, arg);
    }, p.day);
    if (!rumor || !rumor.includes(p.name)) throw new Error(`うわさ: ${rumor}`);
    log(`  うわさ: ${rumor.replace(/\n/g, ' ')}`);
  });

  await pt.stage('ホシヨミ: さいしょは にげる → うつった 場所で つかまえる', async () => {
    await pt.heal();
    plan = 'hoshi_fight';
    // さきに うごく ホシヨミが にげる ところを みる ため、先頭に おそい 1 匹を おく（あとで もどす）
    await inPage(async ({ base: b }) => {
      const { createMonster } = await import(/* @vite-ignore */ `${b}src/game/monster.ts`);
      window.__game.save.party.unshift(createMonster('kayane', 20));
    });
    const first = await meetHoshi('first');
    await page.evaluate(() => { window.__game.save.party.shift(); });
    await pt.expectFlag('mh_pg_hoshiyomi_met');
    const v = await vars();
    log(`  にげた 回数 ${v.mh_pg2_hoshi_n ?? 0} / のこり HP ${v.mh_pg2_hoshi_hp ?? 0} / たおした 日 ${v.mh_pg2_hoshi_rest ?? 0}`);
    if (v.mh_pg2_hoshi_n !== 1) throw new Error('ホシヨミが さいしょの ターンに にげて いない');
    if ((await pt.flags()).mh_hoshiyomi_caught) throw new Error('まだ つかまえて いない はず');
    // にげた あとは ほかの 場所（はれた ところが 1 つしか ない 日は おなじ 場所）
    const after = await hoshiSpot();
    log(`  にげた あとの 場所: ${after.map}`);
    await pt.heal();
    plan = 'hoshi_catch';
    const second = await meetHoshi('second');
    log(`  1 かいめ ${first.map} → 2 かいめ ${second.map}`);
    await pt.expectFlag('mh_hoshiyomi_caught');
    const n = await page.evaluate(() => window.__game.save.party.concat(window.__game.save.box?.flat?.() ?? []).some((m) => m?.species === 'hoshiyomi'));
    log(`  手持ち・あずかりに ホシヨミ: ${n}`);
    await shot('hoshiyomi_after');
  });
}

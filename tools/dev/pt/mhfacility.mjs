/**
 * 通しプレイ ミハテ クリア後: 何年も あとの アマツシマの かざしるべの やかた「ミハテの ルール」の へや。
 * アマツシマの にしの はしから こじまへ → ロビー → 左の うけつけ（desk_mihate）で シングルを えらぶ
 * （手持ちに ソラツギの モンスターを まぜて、えらぶ 画面の「でられない」しるしと 下の よびなを 撮る）
 * → 3 匹で 1 しょうぶ かって リタイア → ミハテの ルールの きろくだけ ふえる（かざしるべの ルールの きろくは そのまま）
 * → きろくの いた（ミハテの ルール）→ トレーナーカード（称号）。
 * start は 書かない（window.__devMihate({ area: 'postgame' }) で クリアした セーブを つくる）。
 *
 * 使い方: node tools/dev/playthrough.mjs mhfacility [--ipad]
 */
export default async function (pt) {
  const { page, log, shot, sleep, press } = pt;
  // 0: ソラツギの モンスター（でられない）、ほかは ミハテの モンスター
  const TEAM = { extra: [['hanekoma', 60], ['piichiku', 60], ['kayane', 60], ['ichimatsu', 60]], level: 60 };

  const facilityState = () => page.evaluate(() => {
    const f = window.__game.save.facility;
    const rec = (r) => ({ best: r?.best ?? 0, last: r?.last ?? 0 });
    return {
      points: f?.points ?? 0,
      open: rec(f?.records?.single),
      mihate: rec(f?.mihate?.single),
      challenge: f?.challenge ? { ruleset: f.challenge.ruleset ?? 'open', wins: f.challenge.wins, status: f.challenge.status } : null,
    };
  });

  // えらぶ 画面: でられる 枠を 上から じゅんに 3 つ
  let teamShot = false;
  pt.handle('TeamSelectScene', async () => {
    const st = await page.evaluate(() => {
      const t = window.__game.scenes.top;
      return { cursor: t.cursor, size: t.rules.teamSize, label: t.rules.label ?? '', picked: [...t.picked], issues: t.party.map((_, i) => t.issue(i)) };
    });
    if (!st.label.includes('ミハテの ルール')) throw new Error(`えらぶ 画面の ルールが ちがう（${st.label}）`);
    if (!teamShot) {
      teamShot = true;
      if (!st.issues.includes('outside')) throw new Error(`ソラツギの モンスターに しるしが ない（${st.issues}）`);
      await sleep(300);
      await shot('mihate_team_select');
    }
    if (st.picked.length >= st.size) {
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

  let recordShot = false;
  pt.handle('RecordScene', async () => {
    await sleep(300);
    if (!recordShot) { recordShot = true; await shot('mihate_record_board'); }
    await press('z', 250);
  });

  // かったら リタイア。シングルを えらぶ。きろくの いたは ミハテの ルール
  pt.choose(/れんしょう ちゅう。 どうする/, 'リタイア');
  pt.choose(/どちらに ちょうせん/, (_q, options) => options.find((o) => o.startsWith('シングル')));
  pt.choose(/どちらの きろく/, (_q, options) => options.find((o) => o.includes('ミハテ')));
  pt.choose(/ちょうせん しますか|ゲームを おわります|リタイア すると/, 'はい');

  await pt.stage('クリアの あと: アマツシマの やかたへ', async () => {
    await pt.devMihate({ ...TEAM, area: 'postgame' });
    await pt.expectFlag('mh_game_clear');
    // 手持ちの さいしょに ソラツギの モンスター（でられない）。もちものは みな ちがう
    await page.evaluate(async () => {
      const { createMonster, maxHp } = await import(/* @vite-ignore */ `${location.pathname}src/game/monster.ts`);
      const s = window.__game.save;
      // えらぶのは 上から 3 匹（でられる もの）。しんかした ミハテの モンスターを 先に ならべる
      const strong = ['raiun', 'shiokaze', 'raiseki'].map((sp) => createMonster(sp, 60, { shinyChance: 0 }));
      s.party = [createMonster('unryu', 60, { shinyChance: 0 }), ...strong, ...s.party].slice(0, 6);
      const items = ['one_band', 'moss', 'power_orb', 'wide_lens', 'charm_rock', 'clear_berry'];
      s.party.forEach((m, i) => { m.item = items[i]; m.hp = maxHp(m); });
      s.flags.mh_soratsugi_arrived = true;
    });
    await pt.setState({ map: 'sg_amatsushima', x: 2, y: 19, facing: 'left' });
    await pt.go('sg_kazashirube');
    await shot('mihate_islet');
    await pt.go('sg_kazashirube_lobby');
    await shot('mihate_lobby');
  });

  await pt.stage('「ミハテの ルール」シングル（かつ → リタイア）', async () => {
    const before = await facilityState();
    for (let tries = 1; ; tries++) {
      if (tries > 5) throw new Error('5 かい ちょうせんしても 1 しょう できない');
      await pt.talk('desk_mihate');
      await pt.expectMap('sg_kazashirube_lobby');
      const st = await facilityState();
      log(`  [mihate] ${tries} かいめ: BP ${st.points} / ミハテ ${JSON.stringify(st.mihate)} / かざしるべ ${JSON.stringify(st.open)} / ちょうせん ${JSON.stringify(st.challenge)}`);
      if (st.challenge) throw new Error('ちょうせんが のこっている');
      if (st.mihate.best >= 1) break;
    }
    const after = await facilityState();
    if (JSON.stringify(after.open) !== JSON.stringify(before.open)) throw new Error('かざしるべの ルールの きろくが かわった');
    if (after.points <= before.points) throw new Error('BP が ふえていない');
  });

  await pt.stage('きろくの いた・トレーナーカード（称号）', async () => {
    await pt.inspect(7, 2, 'きろくの いた');
    if (!recordShot) throw new Error('きろくの いたが ひらかない');
    await page.evaluate(async () => {
      const g = window.__game;
      g.save.title = 'うつろいの たんけんか';
      const { TrainerCardScene } = await import(/* @vite-ignore */ `${location.pathname}src/ui/trainerCard.ts`);
      g.scenes.push(new TrainerCardScene(g));
    });
    await sleep(500);
    await shot('trainer_card_title');
    await press('z', 300);
    await pt.settle();
  });
}

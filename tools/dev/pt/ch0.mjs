/**
 * 通しプレイ 序章: タイトル → なまえ → 研究所で 相棒 → 1ばんどうろで ライバル → カザミし
 * start が無いので タイトルから はじまる。
 */
export default async function (pt) {
  pt.choose(/むずかしさ/, 'むずかしい'); // ちょうせいの きほん
  await pt.stage('title', async () => {
    await pt.sleep(1200);
    await pt.shot('title');
    await pt.press('z', 600); // タップで メニュー
    await pt.shot('title_menu');
    await pt.press('z', 300); // はじめから
    for (let i = 0; i < 200 && (await pt.top()).name !== 'FieldScene'; i++) await pt.sleep(50);
    await pt.page.evaluate(() => { window.__game.save.settings.textSpeed = 2; window.__game.save.settings.battleSpeed = 2; });
    await pt.settle();
    await pt.shot('after_intro');
    await pt.expectFlag('intro_done');
  });
  await pt.stage('home', async () => {
    await pt.goPath('home_1f', 'satoyama');
  });
  await pt.stage('lab', async () => {
    await pt.go('lab_in');
    await pt.talk('prof');
    await pt.expectFlag('got_starter');
    await pt.summary();
  });
  await pt.stage('route1', async () => {
    await pt.goPath('satoyama', 'route1');
  });
  await pt.stage('kazami', async () => {
    await pt.go('kazami');
    await pt.expectFlag('rival1_done');
    await pt.summary();
  });
}

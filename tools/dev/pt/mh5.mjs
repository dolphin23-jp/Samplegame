/**
 * 通しプレイ ミハテ 第2幕 西（イサゴの うみ。src/world/mihate/isago/）:
 * ヨツツジの にしもん → かれのみち → すなの うみ（ひる: とけいだいの かげ・しんきろう・しるべいし 1・ほねの いわ）
 * → フイゴ（ヤスリ・おおばり・依頼）→ よるの すなの うみ（すなてつの すじ・さてつ 5・しるべいし 2）
 * → うもれた かんそくじょ（ハコベと タッグで ニジミ・きたさしいし・ふるい にっし）→ しるべいし 3
 * → すなあらし（せまい 視界）→ あらしの あとの うもれた とびら → 雨の みずうみ → いわわりづちの くぼみ
 * → おおばりの わ → はりの とけいだい（はり・おひさまと かげ・ヤスリ）→ 道具の 届け → すなぞこみち の 東の はし（ソコゾラ いりぐちどうの にしぐちへ 出入り）。
 * start は 書かない（window.__devMihate で area: 'isago'・証 4 つ（第1幕 3 ＋ ほかの 第2幕 1）の セーブ。
 * できごとの 数が 4 なので かんそくじょは ハコベと タッグ）。
 */
export default async function (pt) {
  const { page, log, shot, step, pos, settle } = pt;
  const TEAM = { extra: [['hanekoma', 46], ['piichiku', 46], ['kayane', 46], ['ichimatsu', 46], ['raiun', 46]], level: 46 };
  const I = 'isago';
  pt.choose(/なかへ はいりますか|ひきますか|もどしますか/, 'はい');

  const look = async (x, y, label) => { await pt.inspect(x, y, label); await settle(); };

  await pt.stage('ヨツツジの にしもん → かれのみち', async () => {
    await pt.devMihate({ ...TEAM, area: 'isago', badges: 4 });
    await pt.time(10);
    await pt.boost(47);
    await shot('yotsutsuji_west_gate');
    await pt.go('sokusen8');
    await pt.talk('r8_nomad');
    await pt.expectFlag('mh_is_route_talk');
    await pt.walk(24, 20);
    await shot('sokusen8_mid');
    await pt.go(I);
    await pt.walk(90, 40);
    await settle();
    await pt.expectFlag('mh_is_arrive');
  });

  await pt.stage('ひるの すなの うみ', async () => {
    await shot('isago_day_east');
    await look(57, 44, 'かげの いしぶみ');
    await shot('isago_day_shadow');
    await look(87, 49, 'しるべいし 1');
    await pt.expectFlag('mh_st_isago_1');
    await look(80, 32, 'ほねの いわ');
    // しんきろうの いわ（さわると きえる）
    await look(80, 57, 'しんきろうの いわ');
    await pt.expectFlag('mh_is_mirage4');
    await shot('isago_mirage_gone');
    await look(84, 64, 'いずみ');
    await pt.expectFlag('mh_is_spring_found');
    await shot('isago_spring_day');
    await pt.go('fuigo');
    await pt.walk(34, 24);
    await settle();
    await pt.expectFlag('mh_is_fuigo_arrive');
  });

  await pt.stage('フイゴ: ヤスリと 依頼', async () => {
    await pt.talk('yasuri');
    await pt.expectFlag('mh_is_asked');
    await shot('fuigo_compass_spin');
    await pt.talk('kaji_deshi');
    await pt.talk('idomori');
    await pt.talk('sunawatari');
    await shot('fuigo_town');
  });

  await pt.stage('よるの すなの うみ（すなてつ）', async () => {
    await pt.time(22);
    await pt.go(I);
    for (const [i, [x, y]] of [[58, 47], [41, 53], [57, 50], [32, 12], [47, 11]].entries()) {
      await look(x, y, `さてつ ${i + 1}`);
      if (i === 0) await shot('isago_night_iron');
    }
    await pt.expectFlag('mh_is_satetsu5');
    await look(26, 78, 'しるべいし 2');
    await pt.expectFlag('mh_st_isago_2');
  });

  await pt.stage('うもれた かんそくじょ', async () => {
    await pt.boost(50);
    await pt.go('isago_obs_1f');
    await shot('obs_1f');
    await pt.go('isago_obs_b1');
    await pt.heal();
    await pt.walk(10, 16);
    await settle();
    await pt.expectFlag('mh_is_nijimi_beaten');
    await pt.expectFlag('mh_tag2_done');
    await shot('obs_after_nijimi');
    await look(16, 4, 'きたさしいし');
    await pt.expectFlag('mh_is_lodestone');
    await look(26, 24, 'ふるい にっし');
    await pt.expectFlag('mh_is_journal');
    await pt.go('isago_obs_1f');
    await pt.go(I);
  });

  await pt.stage('しるべいし 3（あらまし図）', async () => {
    await look(62, 7, 'しるべいし 3');
    await pt.expectFlag('mh_is_survey');
    await shot('isago_survey');
  });

  await pt.stage('すなあらし と うもれた とびら', async () => {
    await pt.time(11);
    await pt.weather('sand');
    await pt.go('fuigo');
    await pt.go(I);
    await pt.expectFlag('mh_is_storm_seen');
    await shot('isago_sandstorm');
    await pt.walk(70, 46);
    await shot('isago_sandstorm_walk');
    await pt.weather('clear');
    await pt.go('fuigo');
    await pt.go(I);
    await look(64, 79, 'うもれた とびら');
    await pt.expectMap('isago_buried');
    await pt.expectFlag('mh_is_buried_visited');
    await shot('buried_room');
    await pt.go(I);
  });

  await pt.stage('雨の みずうみ と いわわりづち', async () => {
    await pt.weather('rain');
    await pt.go('fuigo');
    await pt.go(I);
    await look(15, 67, 'みずうみの いしぶみ');
    await shot('isago_rain_lake');
    await pt.weather('clear');
    await look(5, 32, 'ひびの いわ');
    await look(4, 30, 'くぼみの どうぐ');
    await pt.expectFlag('item_isago_13');
    await pt.go('fuigo');
  });

  await pt.stage('依頼の ほうこく と おおばりの わ', async () => {
    await pt.talk('kaji_deshi');
    await pt.talk('idomori');
    await pt.talk('sunawatari');
    await pt.talk('yasuri');
    await look(17, 18, 'いちの わ');
    await look(19, 18, 'にの わ');
    await pt.expectFlag('mh_is_compass_fixed');
    await shot('fuigo_compass_fixed');
  });

  await pt.stage('はりの とけいだい 1F（はり）', async () => {
    await pt.boost(53);
    await pt.go('trial_fuigo_1f');
    await pt.expectFlag('mh_is_trial_guide');
    await shot('trial_1f');
    await look(7, 18, 'みじかい はりの レバー');
    await shot('trial_1f_hand');
    await pt.heal();
    await pt.go('trial_fuigo_2f');
  });

  await pt.stage('はりの とけいだい 2F（おひさまと かげ）', async () => {
    await shot('trial_2f');
    await pt.walk(4, 15);
    await look(5, 14, 'おひさまの レバー 1');
    await look(5, 14, 'おひさまの レバー 2');
    await shot('trial_2f_evening');
    await pt.walk(18, 10);
    await look(16, 9, 'おひさまの レバー 3');
    await pt.walk(9, 6);
    await pt.heal();
    await pt.winWithRetry('ヤスリ', 'mh_trial_isago_done', () => pt.talk('yasuri_tr'));
    await pt.expectFlag('mh_trial_isago_done');
    const s = await pt.summary();
    if (!s.badges.includes('mb_hari')) throw new Error('はりの あかし が ない');
    await shot('trial_badge');
  });

  await pt.stage('道具の 届け', async () => {
    await pt.expectMap('fuigo');
    await step('down');
    await settle();
    await pt.expectFlag('mh_is_delivered');
    await shot('fuigo_delivery');
  });

  await pt.stage('すなぞこみち', async () => {
    await pt.go(I);
    await pt.go('sokusen9');
    await shot('sokusen9_north');
    await pt.walk(37, 40);
    await shot('sokusen9_east_end');
    const p = await pos();
    if (!(p.map === 'sokusen9' && p.x === 37)) throw new Error(`すなぞこみちの 東の はしに いない（${JSON.stringify(p)}）`);
    // ソコゾラ いりぐちどうの にしぐちへ 入って、また もどる
    await pt.go('sokozora_gate');
    await settle();
    await shot('sokozora_gate_west');
    await pt.go('sokusen9');
    await pt.expectMap('sokusen9');
    await pt.summary();
  });
  await page.evaluate(() => 0);
  log('  イサゴ おわり');
}

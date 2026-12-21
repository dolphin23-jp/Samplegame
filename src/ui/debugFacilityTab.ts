/**
 * デバッグオーバーレイ内の「施設バトル検証」タブ。
 * - 施設連戦（5ルール × シングル／ダブル、1〜49戦目＋銀・金あるじ）、PWT 全24名、ダブル構築 全8種を
 *   相手チーム構成を事前確認しながら 1 クリックで実戦 Lv50 テストできる。
 * - 手持ちから出場メンバーを選ぶか、レンタルバトルの 6 匹ドラフトを抽選してそのまま試せる。
 * - ストーリー中から「かざしるべの館ロビー」へ直行ワープ／元の場所へ帰還、BP +500 にも対応。
 */
import { ABILITIES } from '../data/abilities';
import { AI4_CHALLENGES, resolveAiChallenge, type AiChallengeCategory } from '../data/aiChallenges';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import { ALL_RANKED_TEAMS, RANKED_LADDER_POOL, RANKED_SAMPLE_PARTIES, RANKED_TEAMS } from '../data/rankedTeams';
import { SPECIES } from '../data/species';
import { TOURNAMENT_CUPS, type CupId } from '../data/tournament';
import { TYPE_COLORS, TYPE_NAMES } from '../data/types';
import { url } from '../engine/assets';
import type { Game } from '../engine/scene';
import {
  allDoublesArchetypes,
  BATTLE_NO_PRESETS,
  buildDebugFacilityOpponent,
  buildDebugFacilityTeam,
  buildDebugRentalPool,
  grantDebugBp,
  hasFacilityReturnSpot,
  returnFromFacilityLobby,
  runDebugFacilityBattle,
  warpToFacilityLobby,
  type DebugFacilityMode,
  type DebugFacilityOpponentSpec,
} from '../game/debugFacility';
import {
  FORMAT_NAME,
  getFacility,
  RULESET_NAME,
  type FacilityFormat,
  type FacilityRuleset,
} from '../game/facility';
import { copyRentalToBattleTeam, firstEmptyBattleTeamSlot } from '../game/battleTeams';
import { displayName, isEgg, type Monster } from '../game/monster';
import { buildSampleRoster, getRanked, loadSamplePartyIntoSave, rankTierOf } from '../game/ranked';
import { spriteOf } from '../data/forms';
import { writeSave } from '../save/save';
import { BattleTeamsScene } from './battleTeams';

export interface FacilityTabContext {
  game: Game;
  close: () => void;
  setStatus: (msg: string, isError?: boolean) => void;
}

type TabBattleMode = DebugFacilityMode | 'ranked' | 'ai_challenge';

interface FacilityTabState {
  mode: TabBattleMode;
  ruleset: FacilityRuleset;
  format: FacilityFormat;
  battleNo: number;
  seed: number;
  cup: CupId;
  entrantId: string;
  archetypeId: string;
  /** 自軍に使う公式サンプル 6 体構築 ID（'' = 現在の手持ちを使用） */
  samplePartyId: string;
  rankedTeamId: string; // '' = auto matchmaking
  rankedRated: boolean;
  challengeCategory: 'all' | AiChallengeCategory;
  challengeId: string;
  useRental: boolean;
  rentalPool: Monster[];
  selectedPartyIdx: number[];
  selectedRentalIdx: number[];
}

/** テスト戦のあとに F9 で開き直しても直前の設定を引き継げるように保持 */
let persisted: FacilityTabState | null = null;

function initState(game: Game): FacilityTabState {
  if (persisted) return persisted;
  const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const nonEgg = game.save.party.map((m, i) => (isEgg(m) ? -1 : i)).filter((i) => i >= 0);
  persisted = {
    mode: 'ranked',
    ruleset: 'open',
    format: 'single',
    battleNo: 21,
    seed,
    cup: 'champions',
    entrantId: TOURNAMENT_CUPS[2].entrants[0].id,
    archetypeId: allDoublesArchetypes()[0].id,
    samplePartyId: RANKED_SAMPLE_PARTIES[0].id,
    rankedTeamId: '',
    rankedRated: false,
    challengeCategory: 'all',
    challengeId: AI4_CHALLENGES[0].id,
    useRental: false,
    rentalPool: buildDebugRentalPool(seed, 21, 'single'),
    selectedPartyIdx: nonEgg.slice(0, 3),
    selectedRentalIdx: [0, 1, 2],
  };
  return persisted;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function spriteUrl(id: string): string {
  return url(`sprites/monsters/${id}_front.png`);
}

/** 施設バトル検証タブを container に描画する */
export function renderFacilityTab(container: HTMLElement, ctx: FacilityTabContext): void {
  const { game, close, setStatus } = ctx;
  const st = initState(game);

  const rerollRental = () => {
    const fmt: FacilityFormat = st.mode === 'archetype' ? 'double' : st.format;
    st.rentalPool = buildDebugRentalPool(st.seed, st.battleNo, fmt);
    const want = fmt === 'double' ? 4 : 3;
    st.selectedRentalIdx = st.rentalPool.slice(0, want).map((_, i) => i);
  };

  const currentSpec = (): DebugFacilityOpponentSpec => {
    if (st.mode === 'pwt') {
      return { kind: 'pwt', cup: st.cup, entrantId: st.entrantId, format: st.format };
    }
    if (st.mode === 'archetype') {
      return { kind: 'archetype', archetypeId: st.archetypeId };
    }
    return {
      kind: 'tower',
      ruleset: st.ruleset,
      format: st.format,
      battleNo: st.battleNo,
      seed: st.seed,
    };
  };

  const syncSelectionSize = (want: number) => {
    const validParty = game.save.party.map((m, i) => (isEgg(m) ? -1 : i)).filter((i) => i >= 0);
    st.selectedPartyIdx = st.selectedPartyIdx.filter((i) => validParty.includes(i));
    if (!st.selectedPartyIdx.length && validParty.length) {
      st.selectedPartyIdx = validParty.slice(0, want);
    }
  };

  const render = () => {
    container.innerHTML = '';
    const preview = buildDebugFacilityOpponent(currentSpec());
    const want = preview.rules.teamSize;
    syncSelectionSize(want);

    const grid = el('div', 'dbg-fac-grid');
    const leftCol = el('div', 'dbg-fac-col');
    const rightCol = el('div', 'dbg-fac-col');
    grid.append(leftCol, rightCol);
    container.appendChild(grid);

    // ============================================================ 左カラム: 出場チーム + ロビー操作
    const teamSec = el('div', 'dbg-sec');
    teamSec.appendChild(el('div', 'dbg-sec-title', `出場チーム（自動 Lv50・規定 ${want} 匹 / 元の手持ちは無傷）`));

    const sourceTabs = el('div', 'dbg-chips');
    const mkSrcBtn = (label: string, rental: boolean) => {
      const b = el('button', 'dbg-chip' + (st.useRental === rental ? ' on' : ''), label);
      b.type = 'button';
      b.onclick = () => {
        st.useRental = rental;
        if (rental && !st.rentalPool.length) rerollRental();
        render();
      };
      sourceTabs.appendChild(b);
    };
    mkSrcBtn('現在の手持ちから選ぶ', false);
    mkSrcBtn('レンタル6匹ドラフトを使う', true);
    if (st.useRental) {
      const rerollBtn = el('button', 'dbg-mini-btn', 'レンタル再抽選');
      rerollBtn.type = 'button';
      rerollBtn.onclick = () => {
        st.seed = ((st.seed + 1013904223) >>> 0) || 1;
        rerollRental();
        render();
      };
      sourceTabs.appendChild(rerollBtn);
    }
    teamSec.appendChild(sourceTabs);

    const pool = st.useRental ? st.rentalPool : game.save.party;
    const selList = st.useRental ? st.selectedRentalIdx : st.selectedPartyIdx;
    const teamList = el('div', 'dbg-fac-team');

    if (!pool.length) {
      teamList.appendChild(el('div', 'dbg-empty', '手持ちが空です。「モンスター生成」タブで生成するか、レンタルドラフトを使用してください。'));
    } else {
      pool.forEach((m, idx) => {
        const pickedPos = selList.indexOf(idx);
        const picked = pickedPos >= 0;
        const card = el('button', 'dbg-fac-mon' + (picked ? ' on' : ''));
        card.type = 'button';
        card.disabled = isEgg(m);

        const img = el('img', 'dbg-chip-img');
        img.src = spriteUrl(spriteOf(m));
        img.alt = '';
        img.onerror = () => { img.style.visibility = 'hidden'; };

        const info = el('div', 'dbg-fac-mon-info');
        const itemLabel = m.item && ITEMS[m.item] ? ITEMS[m.item].name : 'もちものなし';
        const top = el('div', 'dbg-fac-mon-top');
        top.append(
          el('span', 'dbg-fac-order', picked ? `${pickedPos + 1}番手` : '控え'),
          el('span', 'dbg-chip-name', `${displayName(m)}`),
          el('span', 'dbg-chip-sub', `Lv.${m.level}→50`),
        );
        const movesTxt = m.moves.map((x) => MOVES[x.id]?.name ?? x.id).join(' / ');
        info.append(
          top,
          el('div', 'dbg-chip-sub', `${ABILITIES[m.ability]?.name ?? m.ability} ・ ${itemLabel}`),
          el('div', 'dbg-chip-sub', movesTxt),
        );

        card.append(img, info);
        card.onclick = () => {
          if (picked) {
            selList.splice(pickedPos, 1);
          } else {
            if (selList.length >= want) selList.shift();
            selList.push(idx);
          }
          render();
        };
        teamList.appendChild(card);
      });
    }
    teamSec.appendChild(teamList);

    const built = buildDebugFacilityTeam(pool, selList, preview.rules);
    const ruleBanner = el(
      'div',
      'dbg-rule-badge ' + (built.ruleOk ? 'ok' : 'warn'),
      built.ruleOk
        ? `✓ ${preview.rules.label ?? FORMAT_NAME[preview.format]} の本番ルールに適合`
        : `⚠ 本番ルール差異: ${built.issueLabels.join(' / ')}（デバッグ戦はそのまま実行可能）`,
    );
    teamSec.appendChild(ruleBanner);
    leftCol.appendChild(teamSec);

    // ロビー直行＆BP 操作
    const lobbySec = el('div', 'dbg-sec');
    const bpNow = getFacility(game.save).points;
    lobbySec.appendChild(el('div', 'dbg-sec-title', `施設ロビー直行・BP 操作（現在 ${bpNow} BP）`));
    lobbySec.appendChild(
      el('div', 'dbg-hint', 'ストーリー中でも「かざしるべの館ロビー」へ直接移動し、きたえや・チーム保存・本番受付・PWT受付・BP交換を検証できます。'),
    );
    const lobbyBtns = el('div', 'dbg-chips');

    const warpBtn = el('button', 'dbg-btn', 'かざしるべの館ロビーへワープ');
    warpBtn.type = 'button';
    warpBtn.onclick = () => {
      close();
      void warpToFacilityLobby(game).then((ok) => {
        if (ok) game.toast('かざしるべの やかた ロビーへ 移動しました');
        else game.toast('フィールド画面で じっこうしてください');
      });
    };
    lobbyBtns.appendChild(warpBtn);

    if (hasFacilityReturnSpot()) {
      const retBtn = el('button', 'dbg-btn', '元のストーリー地点へ戻る');
      retBtn.type = 'button';
      retBtn.onclick = () => {
        close();
        void returnFromFacilityLobby(game).then((ok) => {
          if (ok) game.toast('もとの ばしょへ もどりました');
        });
      };
      lobbyBtns.appendChild(retBtn);
    }

    const bpBtn = el('button', 'dbg-btn', 'BP +500');
    bpBtn.type = 'button';
    bpBtn.onclick = () => {
      const next = grantDebugBp(game.save, 500);
      setStatus(`BP を +500 加算しました（現在 ${next} BP）。`);
      render();
    };
    lobbyBtns.appendChild(bpBtn);

    lobbySec.appendChild(lobbyBtns);
    leftCol.appendChild(lobbySec);

    // ============================================================ 右カラム: 対戦相手選択・プレビュー・開始
    const cfgSec = el('div', 'dbg-sec');
    cfgSec.appendChild(el('div', 'dbg-sec-title', '対戦モード・相手設定'));

    // モード切替
    const modeChips = el('div', 'dbg-chips');
    for (const [m, label] of [
      ['ranked', `ランク戦 6→3 (${ALL_RANKED_TEAMS.length}構築)`],
      ['ai_challenge', `AI4 攻略チャレンジ (${AI4_CHALLENGES.length}問)`],
      ['tower', '施設連戦 (1〜49戦目)'],
      ['pwt', 'PWT オールスター (24名)'],
      ['archetype', 'ダブル構築 (全8種)'],
    ] as [TabBattleMode, string][]) {
      const b = el('button', 'dbg-chip' + (st.mode === m ? ' on' : ''), label);
      b.type = 'button';
      b.onclick = () => {
        st.mode = m;
        if (m === 'archetype') st.format = 'double';
        if (m === 'ranked' || m === 'ai_challenge') st.format = 'single';
        render();
      };
      modeChips.appendChild(b);
    }
    cfgSec.appendChild(modeChips);

    // ---- AI4 攻略チャレンジモード（AI4 が 0 勝の難関対面に完全ブラインドで挑戦）
    if (st.mode === 'ai_challenge') {
      cfgSec.appendChild(
        el(
          'div',
          'dbg-hint',
          '強化版 AI4 が 12〜16 戦テストして 0 勝だった難関対面です。相手 6 体の型・もちもの・技は試合終了後の「こたえあわせ画面」まで完全非公開。勝利時はそのまま 1 戦ログ JSON を書き出して AI4 改善に活用できます（レート非変動）。',
        ),
      );

      // 部門フィルタ
      const catChips = el('div', 'dbg-chips');
      const selCount = AI4_CHALLENGES.filter((c) => c.category === 'selection').length;
      const batCount = AI4_CHALLENGES.filter((c) => c.category === 'battle').length;
      for (const [cat, label] of [
        ['all', `すべて (${AI4_CHALLENGES.length})`],
        ['selection', `部門A: 6→3 選出攻略 (${selCount})`],
        ['battle', `部門B: 3v3 純バトル攻略 (${batCount})`],
      ] as ['all' | AiChallengeCategory, string][]) {
        const b = el('button', 'dbg-chip' + (st.challengeCategory === cat ? ' on' : ''), label);
        b.type = 'button';
        b.onclick = () => {
          st.challengeCategory = cat;
          const nextList = cat === 'all' ? AI4_CHALLENGES : AI4_CHALLENGES.filter((c) => c.category === cat);
          if (!nextList.some((c) => c.id === st.challengeId) && nextList[0]) {
            st.challengeId = nextList[0].id;
          }
          render();
        };
        catChips.appendChild(b);
      }
      cfgSec.appendChild(catChips);

      const filtered = st.challengeCategory === 'all'
        ? AI4_CHALLENGES
        : AI4_CHALLENGES.filter((c) => c.category === st.challengeCategory);
      const activeEntry = filtered.find((c) => c.id === st.challengeId) ?? filtered[0] ?? AI4_CHALLENGES[0];
      st.challengeId = activeEntry.id;

      cfgSec.appendChild(el('div', 'dbg-label', '挑戦する難関対面'));
      const chSel = el('select', 'dbg-select dbg-full');
      for (const c of filtered) {
        const prefix = c.category === 'selection' ? '[選出]' : '[3v3]';
        const o = el('option', undefined, `${prefix} ${c.title}`);
        o.value = c.id;
        if (c.id === activeEntry.id) o.selected = true;
        chSel.appendChild(o);
      }
      chSel.onchange = () => { st.challengeId = chSel.value; render(); };
      cfgSec.appendChild(chSel);

      const recBadge = el('div', 'dbg-rule-badge warn', `${activeEntry.ai4Record}`);
      cfgSec.appendChild(recBadge);
      cfgSec.appendChild(el('div', 'dbg-hint', activeEntry.summary));
      rightCol.appendChild(cfgSec);

      const resolved = resolveAiChallenge(activeEntry);
      if (resolved) {
        const { playerTeam, oppTeam } = resolved;
        const fixedPick = activeEntry.fixedPlayerPick;

        // 自軍 6 体カード（自分の持ち物・技・努力値は完全表示、3v3 固定時は選出順を明示）
        const mySec = el('div', 'dbg-sec');
        mySec.appendChild(
          el(
            'div',
            'dbg-sec-title',
            fixedPick
              ? `自軍 6 体（3v3 固定選出あり）: ${playerTeam.archetype}`
              : `自軍 6 体（6→3 選出自由）: ${playerTeam.archetype}`,
          ),
        );
        const myGrid = el('div', 'dbg-opp-grid');
        playerTeam.team.forEach((s, idx) => {
          const sp = SPECIES[s.species];
          const card = el('div', 'dbg-opp-card');
          const img = el('img', 'dbg-chip-img');
          img.src = spriteUrl(s.species);
          img.alt = '';
          img.onerror = () => { img.style.visibility = 'hidden'; };
          const info = el('div', 'dbg-opp-info');
          const head = el('div', 'dbg-opp-head');
          if (fixedPick) {
            const ord = fixedPick.indexOf(idx);
            const tag = ord === 0 ? '先発' : ord > 0 ? `${ord + 1}番手` : '控え';
            head.appendChild(el('span', 'dbg-fac-order', tag));
          }
          head.appendChild(el('span', 'dbg-chip-name', sp?.name ?? s.species));
          for (const t of sp?.types ?? []) {
            const badge = el('span', 'dbg-type', TYPE_NAMES[t]);
            badge.style.background = TYPE_COLORS[t];
            head.appendChild(badge);
          }
          const abName = ABILITIES[s.ability]?.name ?? s.ability;
          const itName = ITEMS[s.item]?.name ?? s.item;
          const detail = el('div', 'dbg-chip-sub', `${abName} / ${itName} / ${s.nature} (${s.ev})`);
          const moves = el('div', 'dbg-opp-moves', s.moves.map((id) => MOVES[id]?.name ?? id).join('・'));
          info.append(head, detail, moves);
          card.append(img, info);
          myGrid.appendChild(card);
        });
        mySec.appendChild(myGrid);
        rightCol.appendChild(mySec);

        // 相手 6 体カード（完全ブラインド：種族とタイプのみ表示、型・もちもの・技・選出は一切非公開）
        const oppSec = el('div', 'dbg-sec');
        oppSec.appendChild(
          el(
            'div',
            'dbg-sec-title',
            `相手 6 体（ネタバレなし・AI4 / R${oppTeam.rating}）`,
          ),
        );
        const oppGrid = el('div', 'dbg-opp-grid');
        for (const s of oppTeam.team) {
          const sp = SPECIES[s.species];
          const card = el('div', 'dbg-opp-card');
          const img = el('img', 'dbg-chip-img');
          img.src = spriteUrl(s.species);
          img.alt = '';
          img.onerror = () => { img.style.visibility = 'hidden'; };
          const info = el('div', 'dbg-opp-info');
          const head = el('div', 'dbg-opp-head');
          head.appendChild(el('span', 'dbg-chip-name', sp?.name ?? s.species));
          for (const t of sp?.types ?? []) {
            const badge = el('span', 'dbg-type', TYPE_NAMES[t]);
            badge.style.background = TYPE_COLORS[t];
            head.appendChild(badge);
          }
          info.append(head, el('div', 'dbg-chip-sub', 'とくせい・もちもの・わざ 非公開（試合後に答え合わせ）'));
          card.append(img, info);
          oppGrid.appendChild(card);
        }
        oppSec.appendChild(oppGrid);
        rightCol.appendChild(oppSec);

        const startChBtn = el(
          'button',
          'dbg-btn dbg-btn-primary',
          activeEntry.category === 'selection'
            ? `6→3 選出からこの難関対面に挑戦（AI4・ネタバレなし・ログ記録）`
            : `固定 3v3 パズルに挑戦（先発固定・AI4・ネタバレなし・ログ記録）`,
        );
        startChBtn.type = 'button';
        startChBtn.onclick = () => {
          const roster = buildSampleRoster(playerTeam, Date.now() >>> 0);
          close();
          void import('../script/ranked').then(({ runRankedMatch }) =>
            runRankedMatch(game, {
              opponent: oppTeam,
              playerRoster: roster,
              isRental: true,
              rated: false,
              recordLog: true,
              aiRating: 1900,
              fixedPlayerPick: activeEntry.fixedPlayerPick,
              fixedCpuPick: activeEntry.fixedCpuPick,
              allowRelaxedRoster: true,
              showReviewAfter: true,
            }),
          ).then((out) => {
            if (out.error) game.toast(out.error);
            else if (out.cancelled) return;
            else if (out.won) {
              game.toast(`AI4攻略チャレンジ突破！（${activeEntry.title}）`);
            } else {
              game.toast(`AI4攻略チャレンジ敗北… 答え合わせ画面で振り返り＆再挑戦できます`);
            }
          });
        };
        rightCol.appendChild(startChBtn);
      }
      return;
    }

    // ---- 6→3 見せ合いランク戦モード
    if (st.mode === 'ranked') {
      const rk = getRanked(game.save);
      const tier = rankTierOf(rk.rating);
      cfgSec.appendChild(
        el('div', 'dbg-hint', `現在ランク: ${tier.name} R${rk.rating}（最高 R${rk.peakRating} / ${rk.wins}勝${rk.losses}敗）`),
      );

      // 自軍チーム選択（8 種の公式サンプル 6 体構築 or 現在の手持ち）
      cfgSec.appendChild(el('div', 'dbg-label', '自軍 6 体セット（サンプル構築を即テスト / 手持ちにロード）'));
      const sampleSel = el('select', 'dbg-select dbg-full');
      const ownOpt = el('option', undefined, '現在の手持ちをそのまま使う');
      ownOpt.value = '';
      if (st.samplePartyId === '') ownOpt.selected = true;
      sampleSel.appendChild(ownOpt);
      RANKED_SAMPLE_PARTIES.forEach((t, idx) => {
        const o = el('option', undefined, `サンプル${idx + 1}: ${t.archetype}`);
        o.value = t.id;
        if (t.id === st.samplePartyId) o.selected = true;
        sampleSel.appendChild(o);
      });
      sampleSel.onchange = () => { st.samplePartyId = sampleSel.value; render(); };
      cfgSec.appendChild(sampleSel);

      const chosenSample = st.samplePartyId ? RANKED_SAMPLE_PARTIES.find((t) => t.id === st.samplePartyId) : undefined;
      if (chosenSample) {
        if (chosenSample.concept) cfgSec.appendChild(el('div', 'dbg-hint', chosenSample.concept));
        const sampleActions = el('div', 'dbg-chips');
        const copyTeamBtn = el('button', 'dbg-btn', 'バトルチーム枠へコピー保存（改変可）');
        copyTeamBtn.type = 'button';
        copyTeamBtn.onclick = () => {
          const empty = firstEmptyBattleTeamSlot(game.save);
          const slot = empty >= 0 ? empty : 0;
          const saved = copyRentalToBattleTeam(game.save, chosenSample, slot);
          if (!saved) {
            setStatus('バトルチーム枠へコピー保存できませんでした。', true);
            return;
          }
          void writeSave(game.save, game.slot).catch(() => {});
          setStatus(`「${saved.name}」をバトルチーム枠 ${slot + 1} へコピー保存しました（「チーム管理＆改変」で編集可能）。`);
          render();
        };
        const openMgrBtn = el('button', 'dbg-btn', 'チーム管理＆改変を開く');
        openMgrBtn.type = 'button';
        openMgrBtn.onclick = () => {
          close();
          game.scenes.push(new BattleTeamsScene(game, 'manage'));
        };
        const loadBtn = el('button', 'dbg-btn', 'この 6 体を手持ちにロード（元の手持ちはボックス退避）');
        loadBtn.type = 'button';
        loadBtn.onclick = () => {
          const res = loadSamplePartyIntoSave(game.save, chosenSample);
          if (!res.ok) {
            setStatus(res.error ?? '手持ちにロードできませんでした。', true);
            return;
          }
          st.selectedPartyIdx = [0, 1, 2];
          setStatus(`「${chosenSample.archetype}」の 6 体を手持ちにロードしました（元の ${res.stashedCount ?? 0} 匹はボックスへ退避）。`);
          render();
        };
        sampleActions.append(copyTeamBtn, openMgrBtn, loadBtn);
        cfgSec.appendChild(sampleActions);
      }

      // 対戦相手選択（自動マッチング or 全 36 構築）
      cfgSec.appendChild(el('div', 'dbg-label', '対戦相手 6 体構築（AI レベル 4）'));
      const rkSel = el('select', 'dbg-select dbg-full');
      const autoOpt = el('option', undefined, `自動マッチング（現在レート帯に応じて全${ALL_RANKED_TEAMS.length}構築から抽選）`);
      autoOpt.value = '';
      if (st.rankedTeamId === '') autoOpt.selected = true;
      rkSel.appendChild(autoOpt);

      const grpSample = el('optgroup');
      grpSample.label = `公式サンプル・環境＆新鋭構築（${RANKED_SAMPLE_PARTIES.length}構築）`;
      for (const t of RANKED_SAMPLE_PARTIES) {
        const o = el('option', undefined, `${t.name}：${t.archetype}（R${t.rating}）`);
        o.value = t.id;
        if (t.id === st.rankedTeamId) o.selected = true;
        grpSample.appendChild(o);
      }
      rkSel.appendChild(grpSample);

      const grpBase = el('optgroup');
      grpBase.label = `代表ラダー構築（${RANKED_TEAMS.length}構築）`;
      for (const t of RANKED_TEAMS) {
        const o = el('option', undefined, `${t.name}：${t.archetype}（R${t.rating}）`);
        o.value = t.id;
        if (t.id === st.rankedTeamId) o.selected = true;
        grpBase.appendChild(o);
      }
      rkSel.appendChild(grpBase);

      const grpPool = el('optgroup');
      grpPool.label = `多様化ラダープール（${RANKED_LADDER_POOL.length}構築）`;
      for (const t of RANKED_LADDER_POOL) {
        const o = el('option', undefined, `${t.name}：${t.archetype}（R${t.rating}）`);
        o.value = t.id;
        if (t.id === st.rankedTeamId) o.selected = true;
        grpPool.appendChild(o);
      }
      rkSel.appendChild(grpPool);

      rkSel.onchange = () => { st.rankedTeamId = rkSel.value; render(); };
      cfgSec.appendChild(rkSel);

      const ratedLbl = el('label', 'dbg-check');
      const ratedChk = el('input');
      ratedChk.type = 'checkbox';
      ratedChk.checked = st.rankedRated;
      ratedChk.onchange = () => { st.rankedRated = ratedChk.checked; render(); };
      ratedLbl.append(ratedChk, document.createTextNode('レート＆BP をセーブに反映する（OFF＝フリー練習戦）'));
      cfgSec.appendChild(ratedLbl);
      rightCol.appendChild(cfgSec);

      const renderTeamCards = (title: string, team: typeof RANKED_SAMPLE_PARTIES[number]['team']) => {
        const sec = el('div', 'dbg-sec');
        sec.appendChild(el('div', 'dbg-sec-title', title));
        const grid6 = el('div', 'dbg-opp-grid');
        for (const s of team) {
          const sp = SPECIES[s.species];
          const card = el('div', 'dbg-opp-card');
          const img = el('img', 'dbg-chip-img');
          img.src = spriteUrl(s.species);
          img.alt = '';
          img.onerror = () => { img.style.visibility = 'hidden'; };
          const info = el('div', 'dbg-opp-info');
          const head = el('div', 'dbg-opp-head');
          head.appendChild(el('span', 'dbg-chip-name', sp?.name ?? s.species));
          for (const t of sp?.types ?? []) {
            const badge = el('span', 'dbg-type', TYPE_NAMES[t]);
            badge.style.background = TYPE_COLORS[t];
            head.appendChild(badge);
          }
          const abName = ABILITIES[s.ability]?.name ?? s.ability;
          const itName = ITEMS[s.item]?.name ?? s.item;
          const detail = el('div', 'dbg-chip-sub', `${abName} / ${itName} / ${s.nature} (${s.ev})`);
          const moves = el('div', 'dbg-opp-moves', s.moves.map((id) => MOVES[id]?.name ?? id).join('・'));
          info.append(head, detail, moves);
          card.append(img, info);
          grid6.appendChild(card);
        }
        sec.appendChild(grid6);
        rightCol.appendChild(sec);
      };

      if (chosenSample) {
        renderTeamCards(`自軍サンプル 6 体: ${chosenSample.archetype}`, chosenSample.team);
      }

      const chosenTeam = st.rankedTeamId ? ALL_RANKED_TEAMS.find((t) => t.id === st.rankedTeamId) : undefined;
      if (chosenTeam) {
        renderTeamCards(`相手 6 体構築: ${chosenTeam.cls} ${chosenTeam.name} — ${chosenTeam.archetype} (R${chosenTeam.rating})`, chosenTeam.team);
      }

      const aliveCount = game.save.party.filter((m) => !isEgg(m)).length;
      const canStart = !!chosenSample || aliveCount >= 3;
      const selfLabel = chosenSample ? `サンプル「${chosenSample.archetype}」` : `手持ち ${Math.min(6, aliveCount)}匹`;
      const startRkBtn = el(
        'button',
        'dbg-btn dbg-btn-primary',
        canStart
          ? `6→3 見せ合い対戦を開始（${selfLabel} / ${st.rankedRated ? 'レート戦' : '練習戦'}）`
          : 'サンプル構築を選ぶか、手持ちに 3 匹以上用意してください',
      );
      startRkBtn.type = 'button';
      startRkBtn.disabled = !canStart;
      startRkBtn.onclick = () => {
        const oppTeam = chosenTeam;
        const rated = st.rankedRated;
        const playerRoster = chosenSample ? buildSampleRoster(chosenSample, Date.now() >>> 0) : undefined;
        close();
        void import('../script/ranked').then(({ runRankedMatch }) =>
          runRankedMatch(game, { opponent: oppTeam, playerRoster, isRental: !!chosenSample, rated, allowRelaxedRoster: true, showReviewAfter: true }),
        ).then((out) => {
          if (out.error) game.toast(out.error);
          else if (out.cancelled) return;
          else if (out.result) {
            const r = out.result;
            const sign = r.delta >= 0 ? `+${r.delta}` : `${r.delta}`;
            game.toast(`ランク戦 ${r.won ? 'しょうり！' : 'はいぼく…'} R${r.ratingAfter} (${sign}) / +${r.bp}BP`);
          } else if (out.opponent) {
            game.toast(`6→3練習戦（${out.opponent.name}）: ${out.won ? 'しょうり！' : 'はいぼく…'}`);
          }
        });
      };
      rightCol.appendChild(startRkBtn);
      return;
    }

    // 形式（シングル／ダブル）
    if (st.mode !== 'archetype') {
      const fmtChips = el('div', 'dbg-chips');
      for (const f of ['single', 'double'] as FacilityFormat[]) {
        const b = el('button', 'dbg-chip' + (st.format === f ? ' on' : ''), `${FORMAT_NAME[f]}（${f === 'double' ? 4 : 3}匹）`);
        b.type = 'button';
        b.onclick = () => {
          st.format = f;
          const nextWant = f === 'double' ? 4 : 3;
          const validParty = game.save.party.map((m, i) => (isEgg(m) ? -1 : i)).filter((i) => i >= 0);
          if (st.selectedPartyIdx.length > nextWant) st.selectedPartyIdx = st.selectedPartyIdx.slice(0, nextWant);
          else if (st.selectedPartyIdx.length < nextWant) {
            for (const idx of validParty) {
              if (!st.selectedPartyIdx.includes(idx) && st.selectedPartyIdx.length < nextWant) st.selectedPartyIdx.push(idx);
            }
          }
          if (st.useRental) rerollRental();
          render();
        };
        fmtChips.appendChild(b);
      }
      cfgSec.appendChild(fmtChips);
    }

    // モード別詳細コントロール
    if (st.mode === 'tower') {
      const rulesRow = el('div', 'dbg-chips');
      for (const rs of ['open', 'standard', 'mihate', 'ubers', 'factory'] as FacilityRuleset[]) {
        const b = el('button', 'dbg-chip' + (st.ruleset === rs ? ' on' : ''), RULESET_NAME[rs]);
        b.type = 'button';
        b.onclick = () => {
          st.ruleset = rs;
          if (rs === 'factory' && !st.useRental) {
            st.useRental = true;
            rerollRental();
          }
          render();
        };
        rulesRow.appendChild(b);
      }
      cfgSec.appendChild(rulesRow);

      const battleRow = el('div', 'dbg-lv-row');
      battleRow.appendChild(el('span', 'dbg-label', '通算戦数'));
      const numInp = el('input', 'dbg-num');
      numInp.type = 'number';
      numInp.min = '1';
      numInp.max = '999';
      numInp.value = String(st.battleNo);
      numInp.onchange = () => {
        st.battleNo = Math.max(1, Math.min(999, Math.floor(Number(numInp.value)) || 1));
        render();
      };

      const rerollOpp = el('button', 'dbg-btn', '別の相手を抽選');
      rerollOpp.type = 'button';
      rerollOpp.onclick = () => {
        st.seed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;
        render();
      };
      battleRow.append(numInp, rerollOpp);
      cfgSec.appendChild(battleRow);

      const bPresets = el('div', 'dbg-chips');
      for (const p of BATTLE_NO_PRESETS) {
        const b = el('button', 'dbg-chip' + (st.battleNo === p.battleNo ? ' on' : ''), p.label);
        b.type = 'button';
        b.onclick = () => { st.battleNo = p.battleNo; render(); };
        bPresets.appendChild(b);
      }
      cfgSec.appendChild(bPresets);
    } else if (st.mode === 'pwt') {
      const cupChips = el('div', 'dbg-chips');
      for (const cup of TOURNAMENT_CUPS) {
        const b = el('button', 'dbg-chip' + (st.cup === cup.id ? ' on' : ''), cup.name);
        b.type = 'button';
        b.onclick = () => {
          st.cup = cup.id;
          st.entrantId = cup.entrants[0].id;
          render();
        };
        cupChips.appendChild(b);
      }
      cfgSec.appendChild(cupChips);

      const curCup = TOURNAMENT_CUPS.find((c) => c.id === st.cup) ?? TOURNAMENT_CUPS[0];
      const entSel = el('select', 'dbg-select dbg-full');
      for (const e of curCup.entrants) {
        const o = el('option', undefined, `${e.cls} ${e.name} — ${e.hint}`);
        o.value = e.id;
        if (e.id === st.entrantId) o.selected = true;
        entSel.appendChild(o);
      }
      entSel.onchange = () => { st.entrantId = entSel.value; render(); };
      cfgSec.appendChild(entSel);
    } else {
      const archSel = el('select', 'dbg-select dbg-full');
      for (const a of allDoublesArchetypes()) {
        const o = el('option', undefined, `[Tier ${a.tier}] ${a.name} (${a.id})`);
        o.value = a.id;
        if (a.id === st.archetypeId) o.selected = true;
        archSel.appendChild(o);
      }
      archSel.onchange = () => { st.archetypeId = archSel.value; render(); };
      cfgSec.appendChild(archSel);
    }
    rightCol.appendChild(cfgSec);

    // 相手チームプレビュー
    const oppSec = el('div', 'dbg-sec');
    const tr = preview.opponent.trainer;
    oppSec.appendChild(el('div', 'dbg-sec-title', `対戦相手: ${tr.cls} ${tr.name}（${preview.subtitle}）`));
    const oppGrid = el('div', 'dbg-opp-grid');
    for (const s of preview.opponent.sets) {
      const sp = SPECIES[s.species];
      const card = el('div', 'dbg-opp-card');
      const img = el('img', 'dbg-chip-img');
      img.src = spriteUrl(s.species);
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };

      const info = el('div', 'dbg-opp-info');
      const head = el('div', 'dbg-opp-head');
      head.appendChild(el('span', 'dbg-chip-name', sp?.name ?? s.species));
      for (const t of sp?.types ?? []) {
        const badge = el('span', 'dbg-type', TYPE_NAMES[t]);
        badge.style.background = TYPE_COLORS[t];
        head.appendChild(badge);
      }
      const abName = ABILITIES[s.ability]?.name ?? s.ability;
      const itName = ITEMS[s.item]?.name ?? s.item;
      const detail = el('div', 'dbg-chip-sub', `${abName} / ${itName} / ${s.nature} (${s.ev})`);
      const moves = el('div', 'dbg-opp-moves', s.moves.map((id) => MOVES[id]?.name ?? id).join('・'));
      info.append(head, detail, moves);
      card.append(img, info);
      oppGrid.appendChild(card);
    }
    oppSec.appendChild(oppGrid);
    rightCol.appendChild(oppSec);

    // テスト戦開始ボタン
    const startBtn = el(
      'button',
      'dbg-btn dbg-btn-primary',
      built.team.length
        ? `この施設バトルを開始（${FORMAT_NAME[preview.format]} / 自軍 ${built.team.length}匹 vs ${tr.name}）`
        : '出場モンスターを 1 匹以上選んでください',
    );
    startBtn.type = 'button';
    startBtn.disabled = built.team.length === 0 || (preview.format === 'double' && built.team.length < 2);
    if (preview.format === 'double' && built.team.length === 1) {
      startBtn.textContent = 'ダブルバトルには 2 匹以上選んでください';
    }
    startBtn.onclick = () => {
      const opp = preview.opponent;
      const team = built.team;
      const fmt = preview.format;
      close();
      void runDebugFacilityBattle(game, opp, team, fmt).then(
        (res) => game.toast(res === 'win' ? `施設テスト戦（${tr.name}）: しょうり！` : `施設テスト戦（${tr.name}）: はいぼく…`),
        (err) => game.toast(`テスト戦エラー: ${(err as Error).message}`),
      );
    };
    rightCol.appendChild(startBtn);
  };

  render();
}

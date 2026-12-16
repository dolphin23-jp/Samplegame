/**
 * ストーリー中デバッグ検証用「モンスター生成」オーバーレイ UI。
 * - PC（キーボード・マウス）と iPad／スマホ（タッチスクロール）の両方で軽快に操作できる HTML パネル。
 * - 開いている間は空のオーバーレイ Scene を積んで下のゲーム画面への誤入力を遮断する。
 * - 全 410 種＋姿の検索・絞り込み、ストーリー実戦準拠（手持ち平均Lv・現在Lv習得技・努力値0）から
 *   対戦育成済み（努力値振り・夢特性・自由技・持ち物）まで即座に生成・入れ替え・レベル調整できる。
 */
import { formOf, spriteIdOf, spriteOf, withForm } from '../data/forms';
import { MAX_LEVEL } from '../data/growth';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import { NATURES } from '../data/natures';
import type { SpeciesData, StatKey, StatKeyHp } from '../data/schema';
import { ALL_SPECIES_LIST, SPECIES } from '../data/species';
import { TYPE_COLORS, TYPE_NAMES, TYPES, type TypeId } from '../data/types';
import { url } from '../engine/assets';
import { Scene, type Game } from '../engine/scene';
import {
  abilitiesForSpecies,
  allSelectableMoves,
  bstOf,
  buildDebugMonster,
  filterSpecies,
  holdableItems,
  learnableMovesFor,
  makePartyLead,
  partyReferenceLevel,
  recommendedMovesFor,
  REGION_LABELS,
  regionOfSpecies,
  sendPartySlotToBox,
  setMonsterLevel,
  spawnDebugMonster,
  type MovePresetKey,
  type SpeciesRegion,
  type SpeciesSortKey,
  type SpawnDestination,
} from '../game/debugSpawn';
import { calcStats, displayName, isEgg, maxHp, speciesOf, STAT_KEYS } from '../game/monster';
import { healParty } from '../game/state';
import { renderFacilityTab } from './debugFacilityTab';
import { EV_PRESETS, type EvPresetKey } from './trainingDesk';

const STAT_SHORT: Record<StatKeyHp, string> = {
  hp: 'HP', atk: '攻撃', def: '防御', spa: '特攻', spd: '特防', spe: '素早',
};
const STAT_CODE: Record<StatKey, string> = {
  atk: 'A', def: 'B', spa: 'C', spd: 'D', spe: 'S',
};
const CAT_LABEL: Record<string, string> = { phys: '物', spec: '特', status: '変' };

/** HTML オーバーレイ表示中、下のゲームシーンへ入力が抜けないようにする待機シーン */
class DebugSpawnerWait extends Scene {
  constructor(game: Game) {
    super(game);
    this.overlay = true;
  }
  update(): void { /* DOM 側で操作 */ }
  render(): void { /* 下のシーンをそのまま描画 */ }
}

interface SpawnerState {
  query: string;
  region: 'all' | SpeciesRegion;
  type: 'all' | TypeId;
  stage: 'all' | 'final' | 'unevolved';
  sort: SpeciesSortKey;
  selectedId: string;
  formKey: string;
  level: number;
  ability: string;
  nature: string;
  evPreset: EvPresetKey;
  atkZero: boolean;
  speZero: boolean;
  shiny: boolean;
  movePreset: MovePresetKey;
  customMoves: [string, string, string, string];
  unlockAllMoves: boolean;
  item: string;
  destMode: string; // 'party' | 'box' | 'replace:0'..'replace:5'
  registerDex: boolean;
  activePartySlot: number | null;
}

export type DebugPanelTab = 'spawn' | 'facility';
let activeClose: (() => void) | null = null;
let lastTab: DebugPanelTab = 'spawn';

/** 現在開いているデバッグ生成オーバーレイを閉じる */
export function closeDebugSpawner(): void {
  activeClose?.();
}

/** デバッグ生成オーバーレイが開いているか */
export function isDebugSpawnerOpen(): boolean {
  return activeClose !== null;
}

function spriteUrl(spriteId: string): string {
  return url(`sprites/monsters/${spriteId}_front.png`);
}

function natureLabel(id: string): string {
  if (id === 'random') return 'ランダム';
  const n = NATURES.find((x) => x.id === id);
  if (!n) return id;
  if (!n.up || !n.down) return `${n.name}（無補正）`;
  return `${n.name}（+${STAT_CODE[n.up]} / -${STAT_CODE[n.down]}）`;
}

function typeBadgeEl(type: TypeId): HTMLSpanElement {
  const span = document.createElement('span');
  span.className = 'dbg-type';
  span.textContent = TYPE_NAMES[type];
  span.style.background = TYPE_COLORS[type];
  return span;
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

/** デバッグ検証パネルを開く（モンスター生成 / 施設バトル検証） */
export function openDebugSpawner(game: Game, initialTab?: DebugPanelTab): Promise<void> {
  if (activeClose) {
    activeClose();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const wait = new DebugSpawnerWait(game);
    game.scenes.push(wait);
    game.input.clear();

    const firstSpecies = ALL_SPECIES_LIST[0];
    const initialLv = partyReferenceLevel(game.save, 'avg');
    const state: SpawnerState = {
      query: '',
      region: 'all',
      type: 'all',
      stage: 'all',
      sort: 'num',
      selectedId: firstSpecies.id,
      formKey: '',
      level: initialLv,
      ability: firstSpecies.abilities[0] ?? '',
      nature: 'まじめ',
      evPreset: 'ZERO',
      atkZero: false,
      speZero: false,
      shiny: false,
      movePreset: 'level',
      customMoves: ['', '', '', ''],
      unlockAllMoves: false,
      item: '',
      destMode: 'party',
      registerDex: false,
      activePartySlot: game.save.party.length ? 0 : null,
    };

    const effectiveSpecies = (): SpeciesData => {
      const base = SPECIES[state.selectedId] ?? firstSpecies;
      return state.formKey && formOf(base, state.formKey) ? withForm(base, state.formKey) : base;
    };

    const syncCustomMovesFromPreset = () => {
      const eff = effectiveSpecies();
      const preview = buildDebugMonster({
        speciesId: state.selectedId,
        formKey: state.formKey || undefined,
        level: state.level,
        movePreset: state.movePreset === 'strongest' ? 'strongest' : 'level',
      }, game.save);
      const ids = preview.moves.map((m) => m.id);
      if (!ids.length) ids.push(...recommendedMovesFor(eff, state.level));
      state.customMoves = [ids[0] ?? '', ids[1] ?? '', ids[2] ?? '', ids[3] ?? ''];
    };

    const selectSpecies = (id: string, keepForm = false) => {
      const sp = SPECIES[id];
      if (!sp) return;
      state.selectedId = sp.id;
      if (!keepForm) state.formKey = '';
      const eff = effectiveSpecies();
      const abs = abilitiesForSpecies(eff);
      state.ability = abs[0]?.id ?? '';
      syncCustomMovesFromPreset();
    };

    syncCustomMovesFromPreset();

    // ---- ルート DOM 構築
    const wrap = el('div', 'dbg-wrap');
    const panel = el('div', 'dbg-panel');
    wrap.appendChild(panel);

    // ヘッダ
    const header = el('div', 'dbg-header');
    const titleWrap = el('div', 'dbg-title-wrap');
    const tabsWrap = el('div', 'dbg-tabs');
    const tabSpawnBtn = el('button', 'dbg-tab', 'モンスター生成');
    tabSpawnBtn.type = 'button';
    const tabFacBtn = el('button', 'dbg-tab', '施設バトル検証');
    tabFacBtn.type = 'button';
    tabsWrap.append(tabSpawnBtn, tabFacBtn);
    titleWrap.append(
      el('span', 'dbg-title', 'デバッグ検証'),
      el('span', 'dbg-badge', `全 ${ALL_SPECIES_LIST.length} 種`),
      tabsWrap,
    );
    const headerActions = el('div', 'dbg-header-actions');
    const healBtn = el('button', 'dbg-btn', '手持ち全回復');
    healBtn.type = 'button';
    const closeBtn = el('button', 'dbg-btn dbg-btn-close', '閉じる (Esc)');
    closeBtn.type = 'button';
    headerActions.append(healBtn, closeBtn);
    header.append(titleWrap, headerActions);

    // ステータスメッセージ帯
    const statusBar = el('div', 'dbg-status', 'ストーリー検証用: 左から種族を選び、レベルや技を設定して生成できます。');
    const setStatus = (msg: string, isError = false) => {
      statusBar.textContent = msg;
      statusBar.classList.toggle('is-error', isError);
    };

    // 現在の手持ちベンチバー
    const benchSection = el('div', 'dbg-bench');
    const benchSlots = el('div', 'dbg-bench-slots');
    const benchTools = el('div', 'dbg-bench-tools');
    benchSection.append(benchSlots, benchTools);

    // 本体（モンスター生成 2 カラム）＋ 施設バトル検証ペイン
    const body = el('div', 'dbg-body');
    const leftPane = el('div', 'dbg-left');
    const rightPane = el('div', 'dbg-right');
    body.append(leftPane, rightPane);
    const facilityPane = el('div', 'dbg-fac-pane');

    // 左ペイン: 検索とフィルタ
    const filterBox = el('div', 'dbg-filters');
    const searchInput = el('input', 'dbg-search');
    searchInput.type = 'search';
    searchInput.placeholder = '名前・かな・ID・特性・図鑑Noで検索…';
    searchInput.autocomplete = 'off';

    const filterRow = el('div', 'dbg-filter-row');
    const regionSel = el('select', 'dbg-select');
    for (const [k, label] of Object.entries(REGION_LABELS)) {
      const opt = el('option', undefined, label);
      opt.value = k;
      regionSel.appendChild(opt);
    }

    const typeSel = el('select', 'dbg-select');
    const allTypeOpt = el('option', undefined, '全タイプ');
    allTypeOpt.value = 'all';
    typeSel.appendChild(allTypeOpt);
    for (const t of TYPES) {
      const opt = el('option', undefined, TYPE_NAMES[t]);
      opt.value = t;
      typeSel.appendChild(opt);
    }

    const stageSel = el('select', 'dbg-select');
    for (const [v, l] of [['all', '全段階'], ['final', '最終進化'], ['unevolved', '進化前']] as const) {
      const opt = el('option', undefined, l);
      opt.value = v;
      stageSel.appendChild(opt);
    }

    const sortSel = el('select', 'dbg-select');
    for (const [v, l] of [
      ['num', '図鑑順'],
      ['bst_desc', '種族値 ↓'],
      ['bst_asc', '種族値 ↑'],
      ['atk_desc', '攻撃 ↓'],
      ['spa_desc', '特攻 ↓'],
      ['spe_desc', '素早 ↓'],
      ['name', '名前順'],
    ] as const) {
      const opt = el('option', undefined, l);
      opt.value = v;
      sortSel.appendChild(opt);
    }

    filterRow.append(regionSel, typeSel, stageSel, sortSel);
    const listCount = el('div', 'dbg-list-count');
    filterBox.append(searchInput, filterRow, listCount);

    const speciesListEl = el('div', 'dbg-list');
    leftPane.append(filterBox, speciesListEl);

    panel.append(header, benchSection, body, facilityPane, statusBar);
    document.body.appendChild(wrap);

    // ---- 閉じる処理
    let closed = false;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    const close = () => {
      if (closed) return;
      closed = true;
      activeClose = null;
      window.removeEventListener('keydown', onKeyDown, true);
      wrap.remove();
      if (game.scenes.top === wait) game.scenes.pop();
      game.input.clear();
      resolve();
    };
    activeClose = close;

    closeBtn.onclick = () => close();
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close();
    });

    let currentTab: DebugPanelTab = initialTab ?? lastTab;
    const applyTab = (tab: DebugPanelTab) => {
      currentTab = tab;
      lastTab = tab;
      tabSpawnBtn.classList.toggle('on', tab === 'spawn');
      tabFacBtn.classList.toggle('on', tab === 'facility');
      const isSpawn = tab === 'spawn';
      benchSection.style.display = isSpawn ? '' : 'none';
      body.style.display = isSpawn ? '' : 'none';
      facilityPane.style.display = isSpawn ? 'none' : '';
      if (isSpawn) {
        renderBench();
        renderRight();
        setStatus('ストーリー検証用: 左から種族を選び、レベルや技を設定して生成できます。');
      } else {
        renderFacilityTab(facilityPane, { game, close, setStatus });
        setStatus('施設バトル検証: 1〜49戦目（銀・金あるじ）・PWT全24名・ダブル構築を即座にテストできます。');
      }
    };
    tabSpawnBtn.onclick = () => applyTab('spawn');
    tabFacBtn.onclick = () => applyTab('facility');

    healBtn.onclick = () => {
      healParty(game.save);
      if (currentTab === 'spawn') renderBench();
      else renderFacilityTab(facilityPane, { game, close, setStatus });
      setStatus('手持ち全員の HP・状態異常・PP を全回復しました。');
    };

    // ---- レンダリング関数群
    const renderBench = () => {
      benchSlots.innerHTML = '';
      benchTools.innerHTML = '';
      const party = game.save.party;
      if (!party.length) {
        benchSlots.appendChild(el('div', 'dbg-bench-empty', '手持ちが空です（下の「モンスターを生成する」で追加できます）'));
        state.activePartySlot = null;
        return;
      }
      if (state.activePartySlot === null || state.activePartySlot >= party.length) {
        state.activePartySlot = 0;
      }

      party.forEach((m, idx) => {
        const card = el('button', 'dbg-party-chip' + (state.activePartySlot === idx ? ' active' : ''));
        card.type = 'button';
        const img = el('img', 'dbg-chip-img');
        img.src = spriteUrl(spriteOf(m));
        img.alt = '';
        img.onerror = () => { img.style.visibility = 'hidden'; };

        const info = el('div', 'dbg-chip-info');
        const top = el('div', 'dbg-chip-name', `${idx + 1}. ${displayName(m)}`);
        const sub = el('div', 'dbg-chip-sub', isEgg(m) ? 'タマゴ' : `Lv.${m.level}  HP ${m.hp}/${maxHp(m)}`);
        info.append(top, sub);
        card.append(img, info);
        card.onclick = () => {
          state.activePartySlot = idx;
          renderBench();
        };
        benchSlots.appendChild(card);
      });

      const slot = state.activePartySlot;
      if (slot === null || !party[slot]) return;
      const mon = party[slot];
      const sp = speciesOf(mon);

      benchTools.appendChild(el('span', 'dbg-bench-label', `選択中: ${slot + 1}枠目 ${displayName(mon)} Lv.${mon.level}`));

      const mkTool = (label: string, onClick: () => void, disabled = false) => {
        const b = el('button', 'dbg-mini-btn', label);
        b.type = 'button';
        b.disabled = disabled;
        b.onclick = onClick;
        benchTools.appendChild(b);
      };

      mkTool('先頭にする', () => {
        if (makePartyLead(game.save, slot)) {
          state.activePartySlot = 0;
          renderBench();
          setStatus(`${displayName(mon)} を手持ちの先頭にしました。`);
        }
      }, slot === 0);

      for (const delta of [-5, -1, +1, +5]) {
        const txt = delta > 0 ? `Lv+${delta}` : `Lv${delta}`;
        mkTool(txt, () => {
          setMonsterLevel(mon, mon.level + delta, false);
          renderBench();
          setStatus(`${displayName(mon)} を Lv.${mon.level} に変更しました。`);
        }, isEgg(mon) || (delta < 0 && mon.level <= 1) || (delta > 0 && mon.level >= MAX_LEVEL));
      }

      mkTool('技を現Lv標準に', () => {
        setMonsterLevel(mon, mon.level, true);
        renderBench();
        setStatus(`${displayName(mon)} の技を Lv.${mon.level} 習得標準に更新しました。`);
      }, isEgg(mon));

      mkTool('この枠を入替先に', () => {
        state.destMode = `replace:${slot}`;
        renderRight();
        setStatus(`生成先を「手持ち ${slot + 1}枠目 (${sp.name}) と入替」に設定しました。`);
      });

      mkTool('ボックスへ', () => {
        const res = sendPartySlotToBox(game.save, slot);
        if (!res.ok) {
          setStatus(res.error ?? 'ボックスへ送れませんでした。', true);
          return;
        }
        state.activePartySlot = Math.min(slot, game.save.party.length - 1);
        renderBench();
        renderRight();
        setStatus(`${displayName(mon)} をボックス ${(res.box ?? 0) + 1} へ送りました。`);
      }, party.length <= 1);
    };

    const renderList = () => {
      const list = filterSpecies({
        query: state.query,
        region: state.region,
        type: state.type,
        stage: state.stage,
        sort: state.sort,
      });
      listCount.textContent = `該当: ${list.length} / ${ALL_SPECIES_LIST.length} 種`;
      speciesListEl.innerHTML = '';

      if (!list.length) {
        speciesListEl.appendChild(el('div', 'dbg-empty', '条件に合うモンスターが見つかりません'));
        return;
      }

      const frag = document.createDocumentFragment();
      for (const s of list) {
        const row = el('button', 'dbg-row' + (s.id === state.selectedId ? ' selected' : ''));
        row.type = 'button';

        const img = el('img', 'dbg-row-img');
        img.loading = 'lazy';
        img.src = spriteUrl(s.id);
        img.alt = '';
        img.onerror = () => { img.style.visibility = 'hidden'; };

        const main = el('div', 'dbg-row-main');
        const head = el('div', 'dbg-row-head');
        head.append(
          el('span', 'dbg-row-num', `#${String(s.num).padStart(3, '0')}`),
          el('span', 'dbg-row-name', s.name),
          el('span', 'dbg-row-region', REGION_LABELS[regionOfSpecies(s)]),
        );
        const sub = el('div', 'dbg-row-sub');
        for (const t of s.types) sub.appendChild(typeBadgeEl(t));
        sub.appendChild(el('span', 'dbg-row-bst', `計${bstOf(s)} (${s.base.join('/')})`));

        main.append(head, sub);
        row.append(img, main);
        row.onclick = () => {
          selectSpecies(s.id);
          renderList();
          renderRight();
        };
        frag.appendChild(row);
      }
      speciesListEl.appendChild(frag);
    };

    const buildCurrentPreview = () => {
      const custom = state.movePreset === 'custom'
        ? state.customMoves.filter((id) => !!id && !!MOVES[id])
        : undefined;
      return buildDebugMonster({
        speciesId: state.selectedId,
        formKey: state.formKey || undefined,
        level: state.level,
        ability: state.ability || undefined,
        nature: state.nature === 'random' ? 'まじめ' : state.nature,
        evPreset: state.evPreset,
        ivZero: { atk: state.atkZero, spe: state.speZero },
        movePreset: state.movePreset,
        moves: custom?.length ? custom : undefined,
        item: state.item || null,
        shiny: state.shiny,
      }, game.save);
    };

    const renderRight = () => {
      rightPane.innerHTML = '';
      const base = SPECIES[state.selectedId] ?? firstSpecies;
      const eff = effectiveSpecies();
      const preview = buildCurrentPreview();
      const realStats = calcStats(preview);

      // 1. 選択モンスターカード
      const card = el('div', 'dbg-card');
      const spriteBox = el('div', 'dbg-sprite-box');
      const spr = el('img', 'dbg-preview-img');
      spr.src = spriteUrl(spriteIdOf(base.id, state.formKey || undefined));
      spr.alt = base.name;
      if (state.shiny) spr.style.filter = 'hue-rotate(155deg) saturate(1.25)';
      spr.onerror = () => { spr.style.opacity = '0.25'; };
      spriteBox.appendChild(spr);

      const meta = el('div', 'dbg-meta');
      const nameRow = el('div', 'dbg-meta-name');
      nameRow.append(
        el('span', 'dbg-sp-name', base.name),
        el('span', 'dbg-sp-id', `${base.id} / #${base.num} / ${REGION_LABELS[regionOfSpecies(base)]}`),
      );
      const typesRow = el('div', 'dbg-meta-types');
      for (const t of eff.types) typesRow.appendChild(typeBadgeEl(t));
      typesRow.appendChild(el('span', 'dbg-bst-tag', `種族値合計 ${bstOf(eff)}`));

      // 種族値 & 実数値グリッド
      const statsTable = el('div', 'dbg-stats-grid');
      STAT_KEYS.forEach((k, i) => {
        const cell = el('div', 'dbg-stat-cell');
        cell.append(
          el('div', 'dbg-stat-k', STAT_SHORT[k]),
          el('div', 'dbg-stat-base', `${eff.base[i]}`),
          el('div', 'dbg-stat-real', `実${realStats[k]}`),
        );
        statsTable.appendChild(cell);
      });

      meta.append(nameRow, typesRow, statsTable);
      card.append(spriteBox, meta);
      rightPane.appendChild(card);

      // 2. 姿セレクト（姿がある種族のみ）
      if (base.forms && base.forms.length > 1) {
        const sec = el('div', 'dbg-sec');
        sec.appendChild(el('div', 'dbg-sec-title', 'すがた（フォーム）'));
        const sel = el('select', 'dbg-select dbg-full');
        base.forms.forEach((f, idx) => {
          const opt = el('option', undefined, idx === 0 ? `${f.name}（通常）` : f.name);
          opt.value = idx === 0 ? '' : (f.key ?? '');
          if (opt.value === state.formKey) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.onchange = () => {
          state.formKey = sel.value;
          const nextEff = effectiveSpecies();
          const abs = abilitiesForSpecies(nextEff);
          if (!abs.some((a) => a.id === state.ability)) state.ability = abs[0]?.id ?? '';
          syncCustomMovesFromPreset();
          renderRight();
        };
        sec.appendChild(sel);
        rightPane.appendChild(sec);
      }

      // 3. レベル設定
      const lvSec = el('div', 'dbg-sec');
      lvSec.appendChild(el('div', 'dbg-sec-title', 'レベル（ストーリー進行に合わせる）'));
      const lvRow = el('div', 'dbg-lv-row');
      const lvNum = el('input', 'dbg-num');
      lvNum.type = 'number';
      lvNum.min = '1';
      lvNum.max = String(MAX_LEVEL);
      lvNum.value = String(state.level);
      const lvRange = el('input', 'dbg-range');
      lvRange.type = 'range';
      lvRange.min = '1';
      lvRange.max = String(MAX_LEVEL);
      lvRange.value = String(state.level);

      const applyLevel = (lv: number) => {
        state.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(lv) || 1));
        if (state.movePreset !== 'custom') syncCustomMovesFromPreset();
        renderRight();
      };
      lvNum.onchange = () => applyLevel(Number(lvNum.value));
      lvRange.oninput = () => {
        state.level = Number(lvRange.value);
        lvNum.value = String(state.level);
      };
      lvRange.onchange = () => applyLevel(Number(lvRange.value));
      lvRow.append(lvNum, lvRange);

      const presetsRow = el('div', 'dbg-chips');
      const avgLv = partyReferenceLevel(game.save, 'avg');
      const maxLv = partyReferenceLevel(game.save, 'max');
      const lvPresets: [string, number][] = [
        [`手持ち平均(${avgLv})`, avgLv],
        [`手持ち最高(${maxLv})`, maxLv],
        ['Lv5', 5],
        ['Lv15', 15],
        ['Lv25', 25],
        ['Lv35', 35],
        ['Lv50', 50],
        ['Lv75', 75],
        ['Lv100', 100],
      ];
      for (const [label, lv] of lvPresets) {
        const btn = el('button', 'dbg-chip' + (state.level === lv ? ' on' : ''), label);
        btn.type = 'button';
        btn.onclick = () => applyLevel(lv);
        presetsRow.appendChild(btn);
      }
      lvSec.append(lvRow, presetsRow);
      rightPane.appendChild(lvSec);

      // 4. 特性・性格・努力値・オプション
      const traitSec = el('div', 'dbg-sec');
      traitSec.appendChild(el('div', 'dbg-sec-title', '特性・性格・努力値'));
      const traitGrid = el('div', 'dbg-two-col');

      // 特性
      const abWrap = el('div', 'dbg-field');
      abWrap.appendChild(el('label', 'dbg-label', '特性'));
      const abSel = el('select', 'dbg-select dbg-full');
      const abs = abilitiesForSpecies(eff);
      for (const a of abs) {
        const opt = el('option', undefined, a.hidden ? `[夢] ${a.name}` : a.name);
        opt.value = a.id;
        if (a.id === state.ability) opt.selected = true;
        abSel.appendChild(opt);
      }
      abSel.onchange = () => { state.ability = abSel.value; renderRight(); };
      const curAb = abs.find((a) => a.id === state.ability) ?? abs[0];
      abWrap.append(abSel, el('div', 'dbg-hint', curAb?.desc ?? ''));

      // 性格
      const natWrap = el('div', 'dbg-field');
      natWrap.appendChild(el('label', 'dbg-label', '性格'));
      const natSel = el('select', 'dbg-select dbg-full');
      const randOpt = el('option', undefined, 'ランダム');
      randOpt.value = 'random';
      if (state.nature === 'random') randOpt.selected = true;
      natSel.appendChild(randOpt);
      for (const n of NATURES) {
        const opt = el('option', undefined, natureLabel(n.id));
        opt.value = n.id;
        if (n.id === state.nature) opt.selected = true;
        natSel.appendChild(opt);
      }
      natSel.onchange = () => { state.nature = natSel.value; renderRight(); };
      natWrap.append(natSel, el('div', 'dbg-hint', state.nature === 'random' ? '生成時に 25 種からランダム決定' : natureLabel(state.nature)));

      traitGrid.append(abWrap, natWrap);
      traitSec.appendChild(traitGrid);

      // 努力値プリセット
      const evRow = el('div', 'dbg-chips');
      for (const p of EV_PRESETS) {
        const label = p.key === 'ZERO' ? '努力値0 (ストーリー標準)' : p.label;
        const b = el('button', 'dbg-chip' + (state.evPreset === p.key ? ' on' : ''), label);
        b.type = 'button';
        b.onclick = () => { state.evPreset = p.key; renderRight(); };
        evRow.appendChild(b);
      }
      traitSec.appendChild(evRow);

      // A0 / S0 / 色違い
      const checksRow = el('div', 'dbg-checks');
      const mkCheck = (label: string, checked: boolean, onChange: (v: boolean) => void) => {
        const lbl = el('label', 'dbg-check');
        const inp = el('input');
        inp.type = 'checkbox';
        inp.checked = checked;
        inp.onchange = () => onChange(inp.checked);
        lbl.append(inp, document.createTextNode(label));
        checksRow.appendChild(lbl);
      };
      mkCheck('攻撃個体値 0', state.atkZero, (v) => { state.atkZero = v; renderRight(); });
      mkCheck('素早さ個体値 0', state.speZero, (v) => { state.speZero = v; renderRight(); });
      mkCheck('色違い', state.shiny, (v) => { state.shiny = v; renderRight(); });
      traitSec.appendChild(checksRow);
      rightPane.appendChild(traitSec);

      // 5. 技構成
      const moveSec = el('div', 'dbg-sec');
      moveSec.appendChild(el('div', 'dbg-sec-title', '技構成'));
      const moveTabs = el('div', 'dbg-chips');
      for (const [k, l] of [
        ['level', 'Lv標準 (ストーリー)'],
        ['strongest', 'おすすめ育成'],
        ['custom', 'カスタム選択'],
      ] as [MovePresetKey, string][]) {
        const b = el('button', 'dbg-chip' + (state.movePreset === k ? ' on' : ''), l);
        b.type = 'button';
        b.onclick = () => {
          state.movePreset = k;
          if (k !== 'custom') syncCustomMovesFromPreset();
          renderRight();
        };
        moveTabs.appendChild(b);
      }
      moveSec.appendChild(moveTabs);

      if (state.movePreset !== 'custom') {
        const mvGrid = el('div', 'dbg-moves-preview');
        for (const slot of preview.moves) {
          const mv = MOVES[slot.id];
          if (!mv) continue;
          const item = el('div', 'dbg-move-pill');
          item.append(
            typeBadgeEl(mv.type),
            el('span', 'dbg-move-name', mv.name),
            el('span', 'dbg-move-meta', `${CAT_LABEL[mv.cat] ?? ''} ${mv.power ? `威${mv.power}` : '変化'} 命${mv.acc ?? '-'}`),
          );
          mvGrid.appendChild(item);
        }
        moveSec.appendChild(mvGrid);
      } else {
        const groups = learnableMovesFor(eff, state.level);
        const allMoves = state.unlockAllMoves ? allSelectableMoves() : null;

        const unlockLbl = el('label', 'dbg-check dbg-unlock-all');
        const unlockChk = el('input');
        unlockChk.type = 'checkbox';
        unlockChk.checked = state.unlockAllMoves;
        unlockChk.onchange = () => { state.unlockAllMoves = unlockChk.checked; renderRight(); };
        unlockLbl.append(unlockChk, document.createTextNode('全技を解放（習得外の技も選択可）'));
        moveSec.appendChild(unlockLbl);

        const customGrid = el('div', 'dbg-custom-moves');
        for (let idx = 0; idx < 4; idx++) {
          const sel = el('select', 'dbg-select dbg-full');
          const empty = el('option', undefined, idx === 0 ? '（技1を選択）' : '（なし）');
          empty.value = '';
          sel.appendChild(empty);

          const addOpt = (parent: HTMLElement, id: string, prefix = '') => {
            const mv = MOVES[id];
            if (!mv) return;
            const o = el(
              'option',
              undefined,
              `${prefix}${mv.name} [${TYPE_NAMES[mv.type]}/${CAT_LABEL[mv.cat]}${mv.power ? mv.power : ''}]`,
            );
            o.value = id;
            if (state.customMoves[idx] === id) o.selected = true;
            parent.appendChild(o);
          };

          const addGroup = (label: string, items: { id: string; prefix?: string }[]) => {
            if (!items.length) return;
            const grp = el('optgroup');
            grp.label = label;
            for (const it of items) addOpt(grp, it.id, it.prefix ?? '');
            sel.appendChild(grp);
          };

          addGroup(`Lv${state.level}までに習得`, groups.levelNow.map((x) => ({ id: x.id, prefix: `Lv${x.lv} ` })));
          addGroup('高レベル習得技', groups.levelLater.map((x) => ({ id: x.id, prefix: `Lv${x.lv} ` })));
          addGroup('タマゴ技', groups.egg.map((id) => ({ id })));
          addGroup('わざのまきもの', groups.tm.map((id) => ({ id })));

          if (allMoves) {
            const known = new Set([
              ...groups.levelNow.map((x) => x.id),
              ...groups.levelLater.map((x) => x.id),
              ...groups.egg,
              ...groups.tm,
            ]);
            addGroup('その他すべての技', allMoves.filter((m) => !known.has(m.id)).map((m) => ({ id: m.id })));
          }

          sel.onchange = () => {
            state.customMoves[idx] = sel.value;
            renderRight();
          };
          customGrid.appendChild(sel);
        }
        moveSec.appendChild(customGrid);
      }
      rightPane.appendChild(moveSec);

      // 6. もちもの
      const itemSec = el('div', 'dbg-sec');
      itemSec.appendChild(el('div', 'dbg-sec-title', 'もちもの'));
      const itemSel = el('select', 'dbg-select dbg-full');
      const noneOpt = el('option', undefined, 'なし');
      noneOpt.value = '';
      itemSel.appendChild(noneOpt);

      const heldAll = holdableItems();
      const heldMain = heldAll.filter((it) => it.pocket === 'held' && it.held !== 'type_boost');
      const heldBerries = heldAll.filter((it) => it.pocket === 'berries');
      const heldCharms = heldAll.filter((it) => it.held === 'type_boost');

      const addItemGroup = (label: string, items: typeof heldAll) => {
        if (!items.length) return;
        const grp = el('optgroup');
        grp.label = label;
        for (const it of items) {
          const o = el('option', undefined, it.name);
          o.value = it.id;
          if (it.id === state.item) o.selected = true;
          grp.appendChild(o);
        }
        itemSel.appendChild(grp);
      };
      addItemGroup('対戦・育成もちもの', heldMain);
      addItemGroup('きのみ', heldBerries);
      addItemGroup('タイプ強化おまもり', heldCharms);

      itemSel.onchange = () => { state.item = itemSel.value; renderRight(); };
      itemSec.appendChild(itemSel);
      if (state.item && ITEMS[state.item]) {
        itemSec.appendChild(el('div', 'dbg-hint', ITEMS[state.item].desc));
      }
      rightPane.appendChild(itemSec);

      // 7. 生成先＆実行フッター
      const foot = el('div', 'dbg-footer');
      const destSel = el('select', 'dbg-select');
      const destOptions: [string, string][] = [
        ['party', '手持ちに追加（満員ならボックスへ）'],
        ...game.save.party.map((m, i): [string, string] => [`replace:${i}`, `手持ち ${i + 1}枠目 (${displayName(m)}) と入替`]),
        ['box', 'ボックスに直接送る'],
      ];
      if (!destOptions.some(([v]) => v === state.destMode)) state.destMode = 'party';
      for (const [v, l] of destOptions) {
        const o = el('option', undefined, l);
        o.value = v;
        if (v === state.destMode) o.selected = true;
        destSel.appendChild(o);
      }
      destSel.onchange = () => { state.destMode = destSel.value; };

      const dexLbl = el('label', 'dbg-check');
      const dexChk = el('input');
      dexChk.type = 'checkbox';
      dexChk.checked = state.registerDex;
      dexChk.onchange = () => { state.registerDex = dexChk.checked; };
      dexLbl.append(dexChk, document.createTextNode('図鑑にも登録する'));

      const spawnBtn = el('button', 'dbg-btn dbg-btn-primary', `${base.name} Lv.${state.level} を生成する`);
      spawnBtn.type = 'button';
      spawnBtn.onclick = () => {
        let destination: SpawnDestination = 'party';
        if (state.destMode === 'box') destination = 'box';
        else if (state.destMode.startsWith('replace:')) {
          destination = { replaceSlot: Number(state.destMode.slice('replace:'.length)) };
        }
        const custom = state.movePreset === 'custom'
          ? state.customMoves.filter((id) => !!id && !!MOVES[id])
          : undefined;
        const res = spawnDebugMonster(game.save, {
          speciesId: state.selectedId,
          formKey: state.formKey || undefined,
          level: state.level,
          ability: state.ability || undefined,
          nature: state.nature,
          evPreset: state.evPreset,
          ivZero: { atk: state.atkZero, spe: state.speZero },
          movePreset: state.movePreset,
          moves: custom?.length ? custom : undefined,
          item: state.item || null,
          shiny: state.shiny,
          registerDex: state.registerDex,
          destination,
        });
        if (!res.ok) {
          setStatus(res.error ?? '生成できませんでした。', true);
          return;
        }
        if (res.where === 'party' && res.slot !== undefined) {
          state.activePartySlot = res.slot;
          const extra = res.displaced
            ? `（元の ${displayName(res.displaced)} はボックス ${(res.displacedToBox ?? 0) + 1} へ退避）`
            : '';
          setStatus(`${displayName(res.monster)} Lv.${res.monster.level} を手持ち ${res.slot + 1}枠目に配置しました${extra}`);
        } else {
          setStatus(`${displayName(res.monster)} Lv.${res.monster.level} をボックス ${(res.box ?? 0) + 1} に送りました。`);
        }
        renderBench();
        renderRight();
      };

      const footTop = el('div', 'dbg-footer-row');
      footTop.append(destSel, dexLbl);
      foot.append(footTop, spawnBtn);
      rightPane.appendChild(foot);
    };

    // フィルタ入力イベント
    searchInput.oninput = () => { state.query = searchInput.value; renderList(); };
    regionSel.onchange = () => { state.region = regionSel.value as SpawnerState['region']; renderList(); };
    typeSel.onchange = () => { state.type = typeSel.value as SpawnerState['type']; renderList(); };
    stageSel.onchange = () => { state.stage = stageSel.value as SpawnerState['stage']; renderList(); };
    sortSel.onchange = () => { state.sort = sortSel.value as SpeciesSortKey; renderList(); };

    // 初回描画
    renderList();
    applyTab(currentTab);
  });
}

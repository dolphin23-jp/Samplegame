/**
 * イベントの実行。マップのデータに書いた async 関数（Script）に ScriptCtx を渡して動かす。
 * 会話・選択肢・店などは画面（Scene）を積み、閉じたら Promise を解決する。
 */
import type { Game, Scene } from '../engine/scene';
import { ITEMS } from '../data/items';
import { SPECIES } from '../data/species';
import { createMonster, isFainted } from '../game/monster';
import { addBadge, addItem, addMoney, giveMonster, hasItem, healParty, markSeen, removeItem } from '../game/state';
import { MessageScene } from '../ui/message';
import { ChoiceScene } from '../ui/choice';
import { BoxScene, NameInputScene, PartyScene, RelearnScene, ShopScene } from '../ui/menus';
import { StarterScene } from '../scenes/starter';
import { CreditsScene } from '../scenes/credits';
import type { FieldScene } from '../overworld/field';
import type { Script, ScriptCtx } from '../world/types';
import { TRAINERS } from '../world/trainers';
import { PARTNERS } from '../world/trainers/partners';
import { canDouble, DOUBLE_DECLINE, startTrainerBattle, startWildBattle, whiteout } from '../battle/launch';
import { playCry } from '../audio/cry';
import type { Facing } from '../save/save';
import { autosave, remindExport } from '../ui/exportReminder';
import { clockMode, currentClock, timeOfDay } from '../game/clock';
import { areaWeatherOn } from '../world/weather';
import { setGameClock, syncFieldTime } from '../overworld/fieldTime';

const POCKET_NAME: Record<string, string> = {
  medicine: 'くすり', balls: 'カプセル', battle: 'せんとう', held: 'もちもの', evolution: 'しんか', key: 'だいじなもの',
  tm: 'わざのまきもの', berries: 'きのみ',
};

export class ScriptRunner {
  running = 0;
  readonly ctx: ScriptCtx;
  /** イベントが ぜんぶ おわってから する こと（回復の あとの じどうレポート・バッジの あとの 書き出しの おすすめ） */
  private after = { save: false, remind: false };

  constructor(private game: Game, private field: FieldScene) {
    this.ctx = this.makeCtx();
  }

  async run(script: Script): Promise<void> {
    this.running++;
    try {
      await script(this.ctx);
    } catch (e) {
      console.error('イベントでエラー', e);
    } finally {
      this.running--;
      this.game.input.clear();
      if (this.running === 0) this.afterScripts();
    }
  }

  private afterScripts(): void {
    const { save, remind } = this.after;
    this.after = { save: false, remind: false };
    if (save) void autosave(this.game);
    if (remind) remindExport(this.game);
  }

  /** 画面を積んで、閉じるまで待つ */
  private push<T>(make: (done: (v: T) => void) => Scene): Promise<T> {
    return new Promise((resolve) => this.game.scenes.push(make(resolve)));
  }

  private fill(text: string): string {
    return fillText(this.game, text);
  }

  private makeCtx(): ScriptCtx {
    const g = this.game;
    const f = this.field;
    const save = g.save;
    const say = (text: string, name?: string) =>
      this.push<void>((done) => new MessageScene(g, this.fill(text), () => done(), name ? this.fill(name) : undefined));
    const ctx: ScriptCtx = {
      say,
      yesno: async (text) => (await this.push<number>((done) => new ChoiceScene(g, this.fill(text), ['はい', 'いいえ'], done))) === 0,
      choose: (text, options, cancel = true, start = 0) => this.push<number>((done) => new ChoiceScene(g, this.fill(text), options, done, cancel, start)),
      flag: (k) => !!save.flags[k],
      set: (k, v = true) => { if (v) save.flags[k] = true; else delete save.flags[k]; },
      getVar: (k) => save.vars[k] ?? 0,
      setVar: (k, v) => { save.vars[k] = v; },
      give: async (item, count = 1) => {
        const it = ITEMS[item];
        if (!it) { console.warn('知らない道具', item); return; }
        addItem(save, item, count);
        // がくしゅうのわは もらった時点で オン（バッグで切りかえられる）
        if (item === 'learn_ring') save.flags.learn_ring_on = true;
        void g.audio.jingle('item');
        const n = count > 1 ? `${it.name}を ${count}こ` : `${it.name}を`;
        await say(`${save.name}は ${n} てにいれた！\n${it.name}を ${POCKET_NAME[it.pocket] ?? ''}ポケットに しまった。`);
      },
      has: (item) => hasItem(save, item),
      take: (item, count = 1) => removeItem(save, item, count),
      giveMon: async (species, level, opts = {}) => {
        const m = createMonster(species, level, { moves: opts.moves, item: opts.item ?? null, hidden: opts.hidden, shinyChance: opts.shiny ? 1 : undefined, metMap: f.map.id });
        const where = giveMonster(save, m);
        void g.audio.jingle('catch');
        const name = SPECIES[species]?.name ?? species;
        await say(`${save.name}は ${name}を てにいれた！`);
        if (where?.where === 'box') await say(`てもちが いっぱいなので ${name}は ボックス ${where.box! + 1}に おくられた。`);
      },
      heal: async () => {
        await f.fadeOutAsync(16);
        healParty(save);
        save.respawn = { map: f.map.id, x: f.player.x, y: f.player.y };
        await g.audio.jingle('heal');
        await f.fadeInAsync(16);
        this.after.save = true;
      },
      money: (n) => addMoney(save, n),
      moneyNow: () => save.money,
      badge: async (id) => {
        addBadge(save, id);
        await g.audio.jingle('badge');
        this.after.remind = true;
      },
      badges: () => save.badges.length,
      battle: async (trainerId, opts = {}) => {
        const tr = TRAINERS[trainerId];
        if (!tr) { await say(`（トレーナー ${trainerId} が みつかりません）`); return true; }
        // タッグ（味方トレーナーと 2 対 2）は こちらが 1 体でも たたかえる
        const partner = opts.partner ? PARTNERS[opts.partner] : undefined;
        if (opts.partner && !partner) { await say(`（タッグの みかた ${opts.partner} が みつかりません）`); return true; }
        // ダブル: たたかえる モンスターが 2 体 いなければ ことわる（しょうぶは しない。かったことにも ならない）
        if (tr.format === 'double' && !partner && !canDouble(g)) { await say(tr.decline ?? DOUBLE_DECLINE, `${tr.cls} ${tr.name}`); return false; }
        const r = await startTrainerBattle(g, f, tr, { canLose: opts.canLose, partner });
        if (r === 'win') { save.flags[`trainer_${trainerId}`] = true; if (opts.heal) healParty(save); return true; }
        if (!opts.canLose) await whiteout(g, f);
        else healParty(save);
        return false;
      },
      wild: async (species, level, opts = {}) => {
        markSeen(save, species);
        const r = await startWildBattle(g, f, species, level, { legend: opts.legend, moves: opts.moves, noRun: opts.noRun, symbol: true, build: opts.build });
        return r === 'flee' ? 'run' : r;
      },
      move: (id, path, opts = {}) => f.moveActor(id, path, opts.speed === 1 ? 1 : opts.speed === 2 ? 4 : 2),
      face: (id, dir) => { const a = f.actor(id); if (a) a.facing = dir; },
      show: (id, x, y) => {
        const a = f.actor(id);
        if (!a) return;
        a.visible = true;
        if (x !== undefined && y !== undefined) { a.x = x; a.y = y; a.progress = 0; }
      },
      hide: (id) => { const a = f.actor(id); if (a) a.visible = false; },
      faceToPlayer: (id) => {
        const a = f.actor(id);
        if (!a) return;
        const p = f.player;
        const dx = p.x - a.x;
        const dy = p.y - a.y;
        a.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      },
      exclaim: async (id) => {
        const a = f.actor(id);
        if (!a) return;
        a.exclaim = 40;
        g.audio.sfx('exclaim');
        await g.wait(40);
      },
      warp: (map, x, y, facing) => f.loadMap(map, x, y, facing ?? f.player.facing),
      wait: (n) => g.wait(n),
      fadeOut: (n = 16) => f.fadeOutAsync(n),
      fadeIn: (n = 16) => f.fadeInAsync(n),
      shake: async (n = 30) => { f.shake(n); g.audio.sfx('thud'); await g.wait(n); },
      bgm: (id) => { if (id) void g.audio.playBgm(id, { fadeIn: 0.3 }); else g.audio.stopBgm(0.5); },
      restoreBgm: () => f.playFieldBgm(),
      jingle: async (name) => { await g.audio.jingle(name); },
      sfx: (name) => g.audio.sfx(name as Parameters<typeof g.audio.sfx>[0]),
      cry: async (species) => { await playCry(g, species); await g.wait(30); },
      shop: (stock) => this.push<void>((done) => new ShopScene(g, stock, () => done())),
      pc: () => this.push<void>((done) => new BoxScene(g, () => done())),
      nameInput: (kind) => this.push<void>((done) => new NameInputScene(g, kind === 'player' ? 'あなたの なまえは？' : 'おさななじみの なまえは？',
        kind === 'player' ? save.name : save.rival, 6, (name) => { if (kind === 'player') save.name = name; else save.rival = name; done(); })),
      starter: (choices) => this.push<string>((done) => new StarterScene(g, choices, done)),
      pickMon: (text) => this.push<number>((done) => new PartyScene(g, { mode: 'select', prompt: this.fill(text), onPick: done })),
      get player() { return save.name; },
      get rival() { return save.rival; },
      pos: () => ({ x: f.player.x, y: f.player.y, facing: f.player.facing as Facing, map: f.map.id }),
      partyCount: () => save.party.length,
      caughtCount: () => save.caught.length,
      credits: () => this.push<void>((done) => new CreditsScene(g, () => done())),
      relearn: () => this.push<void>((done) => new RelearnScene(g, () => done())),
      weather: (w) => { f.setWeather(w); syncFieldTime(f); },
      time: () => timeOfDay(currentClock(save).minute),
      clock: () => ({ ...currentClock(save), real: clockMode(save.settings) === 'real' }),
      setClock: (day, minute) => { if (clockMode(save.settings) === 'game') setGameClock(f, { day, minute }); },
      areaWeather: (area) => (area === undefined ? f.weather ?? 'clear' : areaWeatherOn(area, currentClock(save).day)),
      setDifficulty: (d) => { save.settings.difficulty = d; },
      ext: async (fn) => fn({ game: g, field: f }),
    };
    return ctx;
  }
}

/** {player} {rival} {sp:種族id} {item:道具id} を名前に置きかえる */
export function fillText(game: Game, text: string): string {
  const s = game.save;
  return text.replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival)
    .replace(/\{sp:([a-z0-9_]+)\}/g, (_m, id: string) => SPECIES[id]?.name ?? id)
    .replace(/\{item:([a-z0-9_]+)\}/g, (_m, id: string) => ITEMS[id]?.name ?? id);
}

/** 手持ちが全員たおれているか */
export function partyWiped(game: Game): boolean {
  return game.save.party.length > 0 && game.save.party.every(isFainted);
}

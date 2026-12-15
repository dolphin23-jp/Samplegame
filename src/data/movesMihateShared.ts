/**
 * 第 2 幕の 種族も 覚えるが、docs/v2/MONSTERS.md §4 で おもに ほかの 幕の 種族が 覚える 技。
 * ほかの 幕の 技の ファイルに おなじ id が 入ったら、ここの ものを けして そちらに まとめる（id・性能は §4 の まま）。
 * - すなかみなり: スナグモ（大草原・第 1 幕）の 専用級。カナトカゲも 覚える
 * - うきしまのかげ: ヒトヨジマ（霧の群島）が さき。シンキロウも 覚える（霧で 命中を さげやすく なるのは 霧が 入ってから）
 * - くろぬり: TM候補・ハケコ系。ヒゲアカリ・シンキロウも 覚える
 */
import type { MoveData } from './schema';

export const MOVES_MIHATE_SHARED: MoveData[] = [
  { id: 'suna_kaminari', name: 'すなかみなり', type: 'electric', cat: 'spec', power: 90, acc: 90, pp: 10, weatherAcc: { sand: 0 }, status: 'par', statusChance: 10, desc: 'すなの くもから いなずまを おとす。すなあらしなら かならず あたる。' },
  { id: 'ukishima_no_kage', name: 'うきしまのかげ', type: 'psychic', cat: 'spec', power: 85, acc: 100, pp: 10, boosts: { acc: -1 }, boostSelf: false, boostChance: 30, cond: { weather: ['fog'] }, condChance: 60, desc: 'まぼろしの しまの かげで つつむ。ときどき めいちゅうを さげる。きりの なかでは さげやすい。' },
  { id: 'kuronuri', name: 'くろぬり', type: 'dark', cat: 'spec', power: 80, acc: 100, pp: 15, boosts: { acc: -1 }, boostSelf: false, boostChance: 20, desc: 'まっくろに ぬりつぶす。ときどき めいちゅうを さげる。' },
  // フロンティア向け 戦術技（extraOnly なので 既存の レベル技の 自動生成には 入らない）
  { id: 'migawari_ningyou', name: 'みがわり', type: 'normal', cat: 'status', power: 0, acc: 0, pp: 10, target: 'self', special: 'substitute', extraOnly: true, desc: 'HPを 4ぶんの1 けずって じぶんの みがわりを つくる。' },
  { id: 'mouichido', name: 'アンコール', type: 'normal', cat: 'status', power: 0, acc: 100, pp: 5, special: 'encore', extraOnly: true, desc: 'あいてが さいごに だした わざを 3ターン つづけさせる。' },
  { id: 'sutezerifu', name: 'すてゼリフ', type: 'dark', cat: 'status', power: 0, acc: 100, pp: 20, flags: ['sound'], special: 'parting_shot', extraOnly: true, desc: 'あいての こうげきと とくこうを さげて なかまと こうたいする。' },
  { id: 'kuroi_kiri_dama', name: 'クリアスモッグ', type: 'poison', cat: 'spec', power: 50, acc: 0, pp: 15, special: 'clear_smog', extraOnly: true, desc: 'とくしゅな けむりで こうげき。 あいての のうりょくへんかを もどす。' },
  { id: 'nebaneba_ami', name: 'ねばねばネット', type: 'bug', cat: 'status', power: 0, acc: 0, pp: 20, target: 'foeSide', special: 'sticky_web', extraOnly: true, desc: 'あいての あしもとに ネットを はり でてきた あいての すばやさを さげる。' },
];

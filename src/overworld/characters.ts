/**
 * フィールドを歩くキャラクターの絵。AI で描いた歩行シートを tools/pixelize/sheet.py の
 * コマモードで 32×48 ドットのコマに切り出し、12 コマを横 1 列に並べた画像（public/sprites/field/*.png）。
 * 並び順は 下・左・右・上 の各向きに [左足を出す, 立ち, 右足を出す]。
 */
export type Facing = 'up' | 'down' | 'left' | 'right';
export const CHAR_W = 32;
export const CHAR_H = 48;
export const CHAR_FRAMES = 12;

const ROW: Record<Facing, number> = { down: 0, left: 1, right: 2, up: 3 };

/** step: 0 = 立ち、1 = 片足を出す、2 = 反対の足を出す。戻り値はシートの何コマ目か */
export function frameIndex(f: Facing, step: 0 | 1 | 2): number {
  return ROW[f] * 3 + (step === 0 ? 1 : step === 1 ? 0 : 2);
}

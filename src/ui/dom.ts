/**
 * HTML のダイアログ。ファイルの読み込み・書き出しは、Safari ではユーザーが直接タップした要素から
 * 行う必要があるため、ゲーム画面の上に本物のボタンを出す。
 */
export interface DialogButton {
  label: string;
  /** ファイル選択ボタンにする場合に指定。選ばれたファイルを受け取る */
  file?: (f: File) => void;
  onClick?: () => void;
  primary?: boolean;
}

export function showDialog(title: string, body: string, buttons: DialogButton[]): Promise<void> {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'dlg-wrap';
    const box = document.createElement('div');
    box.className = 'dlg';
    const h = document.createElement('div');
    h.className = 'dlg-title';
    h.textContent = title;
    const p = document.createElement('div');
    p.className = 'dlg-body';
    p.textContent = body;
    const row = document.createElement('div');
    row.className = 'dlg-buttons';
    const close = () => { wrap.remove(); resolve(); };
    for (const b of buttons) {
      if (b.file) {
        const label = document.createElement('label');
        label.className = 'dlg-btn' + (b.primary ? ' primary' : '');
        label.textContent = b.label;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.style.display = 'none';
        input.onchange = () => {
          const f = input.files?.[0];
          close();
          if (f) b.file!(f);
        };
        label.appendChild(input);
        row.appendChild(label);
      } else {
        const btn = document.createElement('button');
        btn.className = 'dlg-btn' + (b.primary ? ' primary' : '');
        btn.textContent = b.label;
        btn.onclick = () => { close(); b.onClick?.(); };
        row.appendChild(btn);
      }
    }
    box.append(h, p, row);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
  });
}

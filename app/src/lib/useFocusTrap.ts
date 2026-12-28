import { useEffect, useState, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Options {
  /** Esc が押されたとき（閉じる処理）。日本語入力の変換を取り消す Esc では呼ばない */
  onEscape: () => void;
  /** true の間は Esc を無視する（保存中など）。Tab の閉じ込めは続ける */
  escapeDisabled?: boolean;
  /** false の間はキー操作を受け持たない（上に重ねた別のダイアログに任せるとき）。既定は true */
  active?: boolean;
  /** 開いたときにフォーカスを置く要素。無ければ、中にフォーカスが無いときだけ枠（dialogRef）に置く */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * モーダルのフォーカスの扱いをまとめて受け持つ。
 *  - 開いたら中へフォーカスを移し、閉じたら開く前の要素へ戻す
 *    （その要素が消えていたら main 要素へ。body にフォーカスが落ちないようにする）
 *  - Tab / Shift+Tab のフォーカスを中に閉じ込める
 *  - Esc で onEscape を呼ぶ
 * dialogRef の要素には tabIndex={-1} を付けること。
 */
export function useFocusTrap(
  dialogRef: RefObject<HTMLElement | null>,
  { onEscape, escapeDisabled = false, active = true, initialFocusRef }: Options,
): void {
  // 開く前にフォーカスがあった要素（中の入力欄へ移す前に、最初の描画で覚えておく）
  const [opener] = useState<Element | null>(() => document.activeElement);

  useEffect(() => {
    const dialog = dialogRef.current;
    const initial = initialFocusRef?.current;
    if (initial) initial.focus();
    else if (dialog && !dialog.contains(document.activeElement)) dialog.focus();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) {
        opener.focus();
        return;
      }
      // 戻す先が消えている（開いた行を削除した、など）ときは本文の先頭へ
      const active = document.activeElement;
      if (active && active !== document.body && active.isConnected && !dialog?.contains(active)) return;
      document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
    };
    // ref と opener は描画をまたいで同じものなので、開いたときと閉じたときにだけ動く
  }, [dialogRef, initialFocusRef, opener]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.isComposing || escapeDisabled) return;
        onEscape();
        return;
      }
      if (e.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      // 枠そのもの、または外にフォーカスがあるときは、端の要素へ入れる
      const outside = !dialog.contains(current) || current === dialog;
      if (e.shiftKey && (outside || current === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || current === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [active, dialogRef, escapeDisabled, onEscape]);
}

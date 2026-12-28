import { useCallback, useState } from 'react';

/** タブ（月次・年次・設定）を移っても残す値。ページを読み込み直すと消える */
const store = new Map<string, unknown>();

/**
 * タブを移って戻っても保たれる useState。
 * 値は key ごとに持つ。同じ key を同時に2か所で使うと、片方の変更はもう片方に伝わらない。
 */
export function useStickyState<T>(key: string, initial: T): [T, (value: T) => void] {
  // 値そのものは store に置き、state は描き直しのきっかけにだけ使う（key が変わっても正しい値を返せる）
  const [, rerender] = useState(0);
  const value = store.has(key) ? (store.get(key) as T) : initial;
  const set = useCallback((next: T) => {
    store.set(key, next);
    rerender(n => n + 1);
  }, [key]);
  return [value, set];
}

/** 保った値をすべて捨てる（ログアウト時） */
export function resetStickyState(): void {
  store.clear();
}

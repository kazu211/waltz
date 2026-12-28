import { useMemo, useState, type ReactNode } from 'react';
import { PersonFilterContext, type PersonFilterContextType } from './person-filter-context';

/**
 * 使用者の絞り込みをアプリ全体で1つだけ持つ。
 * 初期値は「全員」（空文字）。再読み込みやログアウトで全員に戻る。
 */
export default function PersonFilterProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState('');
  const value = useMemo<PersonFilterContextType>(() => ({ person, setPerson }), [person]);
  return <PersonFilterContext.Provider value={value}>{children}</PersonFilterContext.Provider>;
}

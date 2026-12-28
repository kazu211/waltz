import { createContext, useContext } from 'react';

export interface PersonFilterContextType {
  /** 絞り込む使用者の名前。空文字は「全員」 */
  person: string;
  setPerson: (person: string) => void;
}

export const PersonFilterContext = createContext<PersonFilterContextType | null>(null);

/** 使用者の絞り込み。画面を移っても保たれる */
export function usePersonFilter(): PersonFilterContextType {
  const ctx = useContext(PersonFilterContext);
  if (!ctx) throw new Error('usePersonFilter must be used within PersonFilterProvider');
  return ctx;
}

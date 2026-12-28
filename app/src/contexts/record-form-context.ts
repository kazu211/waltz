import { createContext, useContext } from 'react';
import type { KakeiboRecord } from '../types';

export interface RecordFormContextType {
  /** 新規作成を開く */
  openCreate: () => void;
  /** 編集を開く */
  openEdit: (record: KakeiboRecord) => void;
}

export const RecordFormContext = createContext<RecordFormContextType | null>(null);

export function useRecordForm(): RecordFormContextType {
  const ctx = useContext(RecordFormContext);
  if (!ctx) throw new Error('useRecordForm must be used within RecordFormProvider');
  return ctx;
}

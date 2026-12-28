import { useCallback, useMemo, useState, type ReactNode } from 'react';
import RecordFormModal from '../components/RecordFormModal';
import { useData } from './data-context';
import { RecordFormContext, type RecordFormContextType } from './record-form-context';
import type { KakeiboRecord, CreateRequest, UpdateRequest } from '../types';

interface FormState {
  /** null = 新規作成 */
  record: KakeiboRecord | null;
  /** 開くたびに変えて、フォームの入力内容を初期化する */
  key: number;
}

/**
 * 入力フォームをアプリ全体で1つだけ持つ。
 * どの画面からも useRecordForm() で開ける。DataProvider の内側に置くこと。
 */
export default function RecordFormProvider({ children }: { children: ReactNode }) {
  const { records, categories, members, createRecord, updateRecord, deleteRecord } = useData();
  const [form, setForm] = useState<FormState | null>(null);

  const openCreate = useCallback(() => {
    setForm(prev => ({ record: null, key: (prev?.key ?? 0) + 1 }));
  }, []);

  const openEdit = useCallback((record: KakeiboRecord) => {
    setForm(prev => ({ record, key: (prev?.key ?? 0) + 1 }));
  }, []);

  const close = useCallback(() => setForm(null), []);

  const value = useMemo<RecordFormContextType>(() => ({ openCreate, openEdit }), [openCreate, openEdit]);

  // 店名の候補: 過去の明細の店名（空を除く、重複なし、登場回数の多い順）
  const storeNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) {
      const name = r.storeName?.trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    // 回数が同じなら records の並び（日付の降順）で先に出たものを優先（sort は安定）
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [records]);

  const handleSave = async (data: CreateRequest | UpdateRequest) => {
    if ('id' in data) {
      await updateRecord(data);
    } else {
      await createRecord(data);
    }
  };

  return (
    <RecordFormContext.Provider value={value}>
      {children}
      {form && (
        <RecordFormModal
          key={form.key}
          record={form.record}
          categories={categories}
          members={members}
          storeNames={storeNames}
          onSave={handleSave}
          onDelete={deleteRecord}
          onClose={close}
        />
      )}
    </RecordFormContext.Provider>
  );
}

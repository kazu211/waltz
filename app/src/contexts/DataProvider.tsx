import { useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { api } from '../lib/api';
import { withKnownType } from '../lib/transactionType';
import { useAuth } from './AuthContext';
import { DataContext } from './data-context';
import type {
  KakeiboRecord,
  CategoryRecord,
  MemberRecord,
  CreateRequest,
  UpdateRequest,
  FixedCost,
  FixedCostCreateRequest,
  FixedCostUpdateRequest,
} from '../types';

const sortByDateDesc = (records: KakeiboRecord[]) => [...records].sort((a, b) => b.date.localeCompare(a.date));

/**
 * 明細・カテゴリ・メンバー・固定費をアプリ起動時に1回だけ取得して保持する。
 * 各画面はここから表示し、画面切り替えでは通信しない。
 * 保持したデータはブラウザを閉じると消える。
 */
export default function DataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [records, setRecords] = useState<KakeiboRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>([]);
  const [fixedCostsError, setFixedCostsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const writeCount = useRef(0); // 保存・削除が成功した回数

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      let recs, cats, mems, fixed, before;
      // 取得中に保存・削除があったら、結果が古いかもしれないので取り直す
      do {
        before = writeCount.current;
        [recs, cats, mems, fixed] = await Promise.all([
          api.list(),
          api.categoryList(),
          api.memberList(),
          // 固定費だけ取得できなくても他の表示は止めない（失敗は null にして下で扱う）
          api.fixedCostList().catch(() => null),
        ]);
      } while (writeCount.current !== before);
      setRecords(sortByDateDesc(recs.map(withKnownType)));
      setCategories(cats.map(withKnownType));
      setMembers(mems);
      // 固定費を取得できなかったときは前の内容を残し、取得できなかったことだけ伝える
      if (fixed) setFixedCosts(fixed.map(withKnownType));
      setFixedCostsError(fixed ? null : '固定費を読み込めませんでした');
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'データの読み込みに失敗しました');
    } finally {
      setRefreshing(false);
    }
  }, []);

  // ログインしたら取得、ログアウトしたら破棄
  useEffect(() => {
    if (isAuthenticated) {
      refresh();
      return;
    }
    setRecords([]);
    setCategories([]);
    setMembers([]);
    setFixedCosts([]);
    setFixedCostsError(null);
    setLastUpdated(null);
    setError(null);
  }, [isAuthenticated, refresh]);

  const createRecord = useCallback(async (data: CreateRequest) => {
    const created = await api.create(data);
    writeCount.current++;
    setRecords(prev => sortByDateDesc([created, ...prev.filter(r => r.id !== created.id)]));
    return created;
  }, []);

  const updateRecord = useCallback(async (data: UpdateRequest) => {
    const updated = await api.update(data);
    writeCount.current++;
    setRecords(prev => sortByDateDesc(prev.map(r => (r.id === updated.id ? updated : r))));
    return updated;
  }, []);

  const deleteRecord = useCallback(async (id: string) => {
    await api.delete(id);
    writeCount.current++;
    setRecords(prev => prev.filter(r => r.id !== id));
  }, []);

  const createFixedCost = useCallback(async (data: FixedCostCreateRequest) => {
    const created = await api.fixedCostCreate(data);
    writeCount.current++;
    setFixedCosts(prev => [...prev.filter(f => f.id !== created.id), created]);
    return created;
  }, []);

  const updateFixedCost = useCallback(async (data: FixedCostUpdateRequest) => {
    const updated = await api.fixedCostUpdate(data);
    writeCount.current++;
    setFixedCosts(prev => prev.map(f => (f.id === updated.id ? updated : f)));
    return updated;
  }, []);

  const deleteFixedCost = useCallback(async (id: string) => {
    await api.fixedCostDelete(id);
    writeCount.current++;
    setFixedCosts(prev => prev.filter(f => f.id !== id));
  }, []);

  return (
    <DataContext.Provider
      value={{
        records,
        categories,
        members,
        fixedCosts,
        fixedCostsError,
        // 初回取得の完了（成功 or 失敗）までは読み込み中として扱う
        initialLoading: isAuthenticated && lastUpdated === null && error === null,
        refreshing,
        lastUpdated,
        error,
        refresh,
        createRecord,
        updateRecord,
        deleteRecord,
        createFixedCost,
        updateFixedCost,
        deleteFixedCost,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

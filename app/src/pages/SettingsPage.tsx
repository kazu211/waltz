import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/data-context';
import FixedCostSettings from '../components/FixedCostSettings';
import { TYPE_LABEL, TYPE_TEXT_CLASS } from '../lib/transactionType';
import type { TransactionType } from '../types';
import { version } from '../../package.json';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export default function SettingsPage() {
  const { logout } = useAuth();
  // カテゴリ・メンバーはアプリ起動時に取得したものを使う
  const { members, categories, initialLoading: loading } = useData();

  // カテゴリを種別→親カテゴリでグループ化
  const grouped = categories.reduce<Partial<Record<TransactionType, Record<string, string[]>>>>((acc, c) => {
    const parents = (acc[c.type] ??= {});
    const children = (parents[c.parentCategory] ??= []);
    if (c.childCategory) children.push(c.childCategory);
    return acc;
  }, {});

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-4">設定</h2>

      {loading ? (
        <div className="text-center py-12 text-gray-500">読み込み中...</div>
      ) : (
        <div className="space-y-6">
          {/* 固定費（毎月くり返す収支） */}
          <FixedCostSettings />

          {/* カテゴリ一覧 */}
          <div className="bg-white rounded-lg shadow p-5">
            <h3 className="text-base font-bold text-gray-800 mb-3">カテゴリ</h3>
            {categories.length === 0 ? (
              <p className="text-sm text-gray-500">カテゴリが登録されていません</p>
            ) : (
              <div className="space-y-4">
                {(Object.entries(grouped) as [TransactionType, Record<string, string[]>][]).map(([type, parents]) => (
                  <div key={type}>
                    <h4 className={`text-sm font-medium mb-2 ${TYPE_TEXT_CLASS[type]}`}>
                      {TYPE_LABEL[type]}
                    </h4>
                    <div className="space-y-1">
                      {Object.entries(parents).map(([parent, children]) => (
                        <div key={parent} className="text-sm">
                          <span className="font-medium text-gray-700">{parent}</span>
                          {children.length > 0 && (
                            <span className="text-gray-500 ml-2">
                              ({children.join(', ')})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-500 mt-3">
              カテゴリの追加・編集・削除はスプレッドシートの「カテゴリ」シートで行ってください。
            </p>
          </div>

          {/* メンバー一覧 */}
          <div className="bg-white rounded-lg shadow p-5">
            <h3 className="text-base font-bold text-gray-800 mb-3">メンバー</h3>
            {members.length === 0 ? (
              <p className="text-sm text-gray-500">メンバーが登録されていません</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {members.map(m => (
                  <span key={m.id} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                    {m.name}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-500 mt-3">
              メンバーの追加・削除はスプレッドシートの「メンバー」シートで行ってください。
            </p>
          </div>

          {/* アプリ情報 */}
          <div className="bg-white rounded-lg shadow p-5">
            <h3 className="text-base font-bold text-gray-800 mb-3">アプリ情報</h3>
            <dl className="text-sm space-y-2">
              <div className="flex justify-between">
                <dt className="text-gray-500">モード</dt>
                <dd className="text-gray-900">
                  {USE_MOCK ? 'モック（デモ）' : '本番'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">バージョン</dt>
                <dd className="text-gray-800">{version}</dd>
              </div>
            </dl>
          </div>

          {/* ログアウト */}
          <div className="bg-white rounded-lg shadow p-5">
            <button
              onClick={logout}
              className="w-full py-2 px-4 text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              ログアウト
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

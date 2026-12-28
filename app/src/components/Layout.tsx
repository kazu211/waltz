import { useEffect, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/data-context';
import PersonFilterProvider from '../contexts/PersonFilterProvider';
import RecordFormProvider from '../contexts/RecordFormProvider';
import SelectedMonthProvider from '../contexts/SelectedMonthProvider';
import { formatTimeJST } from '../lib/date';
import AddRecordFab from './AddRecordFab';

/** ナビ用の線画アイコン（色は文字色に従う） */
function NavIcon({ children, className }: { children: ReactNode; className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const icons = {
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </>
  ),
  trend: (
    <>
      <path d="M4 4v16h16" />
      <path d="M7.5 15l4-4.5 3 2.5 5-6" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
};

const navItems = [
  { to: '/', label: '月次', icon: icons.list },
  { to: '/year', label: '年次', icon: icons.trend },
  { to: '/settings', label: '設定', icon: icons.settings },
];

export default function Layout() {
  const { logout } = useAuth();
  const { refresh, refreshing, lastUpdated, error } = useData();
  const { pathname } = useLocation();

  // 画面を移ったら先頭から見せる（前の画面のスクロール位置を引き継がない）
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // 右下の追加ボタンは月次・年次に出す（設定には出さない）
  const showFab = pathname !== '/settings';

  return (
    <SelectedMonthProvider>
    <PersonFilterProvider>
    <RecordFormProvider>
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}waltz.svg`} alt="Waltz" className="w-7 h-7" />
            Waltz
          </h1>

          {/* 更新ボタン: スプレッドシートから全データを取り直す */}
          <button
            onClick={() => refresh()}
            disabled={refreshing}
            className="md:order-last flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors disabled:opacity-60"
            title="最新のデータを読み込む"
          >
            <span aria-hidden="true" className={`inline-block text-base leading-none ${refreshing ? 'animate-spin' : ''}`}>↻</span>
            <span>{refreshing ? '更新中...' : lastUpdated ? `最終更新 ${formatTimeJST(lastUpdated)}` : '更新'}</span>
          </button>

          {/* PC のナビ（スマホは画面下のタブを使う。ログアウトはスマホでは設定画面から） */}
          <nav aria-label="メインメニュー" className="hidden md:flex md:ml-auto items-center gap-1">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <NavIcon className="h-4 w-4">{item.icon}</NavIcon>
                {item.label}
              </NavLink>
            ))}
            <button
              onClick={logout}
              className="ml-2 whitespace-nowrap px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
            >
              ログアウト
            </button>
          </nav>
        </div>
      </header>

      {/* メインコンテンツ: 下部タブ（スマホ）と右下の追加ボタンで最後の内容が隠れないよう、下に余白を取る */}
      {/* tabIndex: モーダルを閉じたとき、戻す先の要素が消えていたらここへフォーカスを移す（useFocusTrap） */}
      <main
        tabIndex={-1}
        className={`max-w-5xl mx-auto px-4 pt-6 focus:outline-none ${
          showFab
            ? 'pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-24'
            : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10'
        }`}
      >
        {error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>
              データの読み込みに失敗しました。
              {lastUpdated && `表示中のデータは ${formatTimeJST(lastUpdated)} 時点のものです。`}
            </span>
            <button
              onClick={() => refresh()}
              disabled={refreshing}
              className="shrink-0 rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium hover:bg-red-100 disabled:opacity-60"
            >
              再読み込み
            </button>
          </div>
        )}
        <Outlet />
      </main>

      {showFab && <AddRecordFab />}

      {/* スマホの下部タブ */}
      <nav
        aria-label="メインメニュー"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto flex h-14 max-w-5xl">
          {navItems.map(item => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex h-full flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                    isActive ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
                  }`
                }
              >
                <NavIcon className="h-6 w-6">{item.icon}</NavIcon>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
    </RecordFormProvider>
    </PersonFilterProvider>
    </SelectedMonthProvider>
  );
}

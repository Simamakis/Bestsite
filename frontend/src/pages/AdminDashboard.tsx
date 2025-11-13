import React, { lazy, Suspense, useMemo, useState, useEffect } from 'react';
import { MirrorGradientContainer } from '../components/MirrorGradientProvider';
import { useAuth } from '../contexts/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';

const ModerationPage = lazy(() => import('./ModerationPage'));
const AdminPaid = lazy(() => import('./AdminPaid'));
const AdminVip = lazy(() => import('./AdminVip'));

export default function AdminDashboard() {
  const { user } = useAuth() || { user: null } as any;
  const [tab, setTab] = useState<'overview' | 'moderation' | 'paid' | 'vip'>('overview');
  const location = useLocation();
  const navigate = useNavigate();

  const isAllowed = !!user; // при необходимости сузим до is_admin

  const QuickStat: React.FC<{ title: string; value: string }> = ({ title, value }) => (
    <div className="p-4 rounded-xl border border-gray-200 bg-white">
      <div className="text-xs text-gray-500 mb-1">{title}</div>
      <div className="text-xl font-semibold text-gray-900">{value}</div>
    </div>
  );

  const content = useMemo(() => {
    if (tab === 'moderation') {
      return (
        <Suspense fallback={<div className="p-6">Загрузка модерации…</div>}>
          <ModerationPage />
        </Suspense>
      );
    }
    if (tab === 'paid') {
      return (
        <Suspense fallback={<div className="p-6">Загрузка платных операций…</div>}>
          <AdminPaid />
        </Suspense>
      );
    }
    if (tab === 'vip') {
      return (
        <Suspense fallback={<div className="p-6">Загрузка VIP…</div>}>
          <AdminVip />
        </Suspense>
      );
    }
    // overview
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Сводка</h2>
        <p className="text-gray-600 mb-4">Единая панель управления и аналитики</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <QuickStat title="Новые посты (сутки)" value="23" />
          <QuickStat title="Ждут модерации" value="5" />
          <QuickStat title="VIP активных" value="32" />
          <QuickStat title="Рекламные посты" value="14" />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="font-semibold text-gray-900 mb-2">Быстрые действия</div>
          <div className="flex flex-wrap gap-3">
            <button className="px-4 py-2 rounded-lg bg-blue-600 text-white" onClick={() => setTab('moderation')}>Открыть модерацию</button>
            <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-800 border border-gray-200" onClick={() => setTab('paid')}>Платные операции</button>
            <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-800 border border-gray-200" onClick={() => setTab('vip')}>Управление VIP</button>
          </div>
        </div>
      </div>
    );
  }, [tab]);

  // Синхронизация вкладки с URL (/admin, /admin/moderation, /admin/paid, /admin/vip)
  useEffect(() => {
    const path = location.pathname;
    if (path.endsWith('/moderation') && tab !== 'moderation') setTab('moderation');
    else if (path.endsWith('/paid') && tab !== 'paid') setTab('paid');
    else if (path.endsWith('/vip') && tab !== 'vip') setTab('vip');
    else if (path.endsWith('/admin') && tab !== 'overview') setTab('overview');
  }, [location.pathname]);

  // Клик по вкладке обновляет URL (чтобы можно было давать прямые ссылки)
  useEffect(() => {
    const base = '/admin';
    const target = tab === 'overview' ? base : `${base}/${tab}`;
    if (location.pathname !== target) {
      navigate(target, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  if (!isAllowed) {
    return (
      <MirrorGradientContainer className="page-layout-container page-container">
        <div className="page-main-area">
          <div className="page-content-wrapper">
            <div className="page-main-panel relative">
              <div className="p-6 max-w-xl mx-auto">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Нет доступа</h1>
                <p className="text-gray-600">Войдите под своей учётной записью администратора</p>
              </div>
            </div>
          </div>
        </div>
      </MirrorGradientContainer>
    );
  }

  return (
    <MirrorGradientContainer className="page-layout-container page-container">
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            <div className="border-b border-gray-200 bg-white/70 backdrop-blur">
              <div className="max-w-6xl mx-auto px-4">
                <div className="flex items-center gap-2 h-12">
                  <button className={`px-3 py-2 rounded-md text-sm ${tab==='overview'?'bg-blue-600 text-white':'text-gray-700 hover:bg-gray-100'}`} onClick={() => setTab('overview')}>Сводка</button>
                  <button className={`px-3 py-2 rounded-md text-sm ${tab==='moderation'?'bg-blue-600 text-white':'text-gray-700 hover:bg-gray-100'}`} onClick={() => setTab('moderation')}>Модерация</button>
                  <button className={`px-3 py-2 rounded-md text-sm ${tab==='paid'?'bg-blue-600 text-white':'text-gray-700 hover:bg-gray-100'}`} onClick={() => setTab('paid')}>Платные операции</button>
                  <button className={`px-3 py-2 rounded-md text-sm ${tab==='vip'?'bg-blue-600 text-white':'text-gray-700 hover:bg-gray-100'}`} onClick={() => setTab('vip')}>VIP</button>
                  <div className="ml-auto text-xs text-gray-500">Администратор: {user?.username || '—'}</div>
                </div>
              </div>
            </div>
            {content}
          </div>
        </div>
      </div>
    </MirrorGradientContainer>
  );
}



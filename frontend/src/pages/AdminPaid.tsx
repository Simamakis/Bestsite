import React from 'react';
import { MirrorGradientContainer } from '../components/MirrorGradientProvider';

const StatCard: React.FC<{ title: string; value: string; emoji?: string }> = ({ title, value, emoji }) => (
  <div className="p-4 rounded-xl border border-gray-200 bg-white shadow-sm">
    <div className="text-sm text-gray-500 mb-1">{title}</div>
    <div className="text-2xl font-bold text-gray-900 flex items-center gap-2">
      {emoji ? <span>{emoji}</span> : null}
      {value}
    </div>
  </div>
);

export default function AdminPaid() {
  return (
    <MirrorGradientContainer className="page-layout-container page-container">
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            <div className="p-6 max-w-5xl mx-auto">
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Платные операции</h1>
              <p className="text-gray-600 mb-6">Единый центр управления монетизацией платформы</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <StatCard title="VIP-аккаунты" value="32 активных" emoji="👑" />
                <StatCard title="Рекламные посты" value="14 опубликовано" emoji="📢" />
                <StatCard title="Эксклюзивный контент" value="8 закрытых постов" emoji="🔒" />
                <StatCard title="Финансовая сводка" value="Месяц / Год" emoji="💰" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                  <div className="font-semibold text-gray-900 mb-3">Управление рекламой</div>
                  <ul className="text-gray-700 space-y-2 list-disc ml-4">
                    <li>Создание/редактирование рекламных кампаний</li>
                    <li>Статистика по показам и CTR</li>
                    <li>Оплата и счёт-фактуры</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                  <div className="font-semibold text-gray-900 mb-3">VIP и подписки</div>
                  <ul className="text-gray-700 space-y-2 list-disc ml-4">
                    <li>Продление и управление статусами</li>
                    <li>История платежей</li>
                    <li>Настройка преимуществ</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MirrorGradientContainer>
  );
}



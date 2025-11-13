import React from 'react';
import { MirrorGradientContainer } from '../components/MirrorGradientProvider';

export default function AdminVip() {
  return (
    <MirrorGradientContainer className="page-layout-container page-container">
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            <div className="p-6 max-w-4xl mx-auto">
              <h1 className="text-2xl font-bold text-gray-900 mb-1">VIP-аккаунты</h1>
              <p className="text-gray-600 mb-6">Управление статусами, продлениями и привилегиями</p>

              <div className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="font-semibold text-gray-900 mb-3">Быстрые действия</div>
                <div className="flex flex-wrap gap-3">
                  <button className="px-4 py-2 rounded-lg bg-blue-600 text-white">Выдать VIP</button>
                  <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-800 border border-gray-200">Продлить 30 дней</button>
                  <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-800 border border-gray-200">Снять статус</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MirrorGradientContainer>
  );
}



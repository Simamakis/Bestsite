import React from 'react';
import { useLayoutState } from '../contexts/LayoutContext';

// Временный список пользователей для демонстрации
const DEMO_USERS = [
  { id: '1', name: 'Анна Смирнова', status: 'online' },
  { id: '2', name: 'Иван Петров', status: 'offline' },
  { id: '3', name: 'Мария Иванова', status: 'online' },
  { id: '4', name: 'Александр Козлов', status: 'online' },
  { id: '5', name: 'Елена Соколова', status: 'offline' },
];

const Chat: React.FC = () => {
  const { addChatWindow } = useLayoutState();

  return (
    <div className="h-full flex flex-col bg-white rounded-xl">
      <div className="p-4 border-b">
        <h2 className="text-xl font-semibold text-gray-800">Чаты</h2>
        <div className="mt-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Поиск пользователей..."
              className="w-full bg-gray-100 rounded-lg px-4 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <i className="fas fa-search absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-2">
          {DEMO_USERS.map((user) => (
            <button
              key={user.id}
              onClick={() => addChatWindow(user.id, user.name)}
              className="w-full flex items-center p-3 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                  <i className="fas fa-user text-gray-400"></i>
                </div>
                <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                  user.status === 'online' ? 'bg-green-500' : 'bg-gray-400'
                }`}></div>
              </div>
              <div className="ml-3 flex-1 text-left">
                <div className="font-medium text-gray-900">{user.name}</div>
                <div className="text-sm text-gray-500">
                  {user.status === 'online' ? 'В сети' : 'Не в сети'}
                </div>
              </div>
              <button className="text-primary hover:text-primary/80 transition-colors">
                <i className="fas fa-comment"></i>
              </button>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Chat; 
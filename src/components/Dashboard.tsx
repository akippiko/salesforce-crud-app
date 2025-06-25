'use client';

import { useState, useEffect } from 'react';
import { TokenManager } from '@/lib/api-utils';
import AccountList from './AccountList';
import AccountForm from './AccountForm';

type ActiveTab = 'list' | 'create' | 'edit';

interface DashboardProps {
  onLogout: () => void;
}

export default function Dashboard({ onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [userData, setUserData] = useState<any>(null);
  const [editAccountId, setEditAccountId] = useState<string>('');

  useEffect(() => {
    const user = TokenManager.getUserData();
    setUserData(user);
  }, []);

  const handleEditAccount = (accountId: string) => {
    setEditAccountId(accountId);
    setActiveTab('edit');
  };

  const handleAccountSaved = () => {
    setActiveTab('list');
    setEditAccountId('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <h1 className="text-3xl font-bold text-gray-900">
              Salesforce CRUD アプリ
            </h1>
            <div className="flex items-center space-x-4">
              {userData && (
                <span className="text-sm text-gray-600">
                  こんにちは、{userData.name}さん
                </span>
              )}
              <button
                onClick={onLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                ログアウト
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* タブナビゲーション */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('list')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'list'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Account一覧
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'create'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Account作成
            </button>
            {activeTab === 'edit' && (
              <button
                onClick={() => setActiveTab('edit')}
                className="py-4 px-1 border-b-2 border-indigo-500 text-indigo-600 font-medium text-sm"
              >
                Account編集
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* メインコンテンツ */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {activeTab === 'list' && (
            <AccountList onEditAccount={handleEditAccount} />
          )}
          {activeTab === 'create' && (
            <AccountForm onSaved={handleAccountSaved} />
          )}
          {activeTab === 'edit' && editAccountId && (
            <AccountForm
              accountId={editAccountId}
              onSaved={handleAccountSaved}
            />
          )}
        </div>
      </main>
    </div>
  );
}
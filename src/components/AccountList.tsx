'use client';

import { useState, useEffect } from 'react';
import { ApiClient, Account, getErrorMessage, formatDate } from '@/lib/api-utils';

interface AccountListProps {
  onEditAccount: (accountId: string) => void;
}

export default function AccountList({ onEditAccount }: AccountListProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [limit, setLimit] = useState(10);
  const [totalSize, setTotalSize] = useState(0);

  const fetchAccounts = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await ApiClient.getAccounts({
        limit,
        search: searchTerm || undefined,
      });

      if (response.success && response.data) {
        setAccounts(response.data.accounts);
        setTotalSize(response.data.totalSize);
      } else {
        setError(response.message || 'データの取得に失敗しました');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (accountId: string, accountName: string) => {
    if (!confirm(`「${accountName}」を削除してもよろしいですか？`)) {
      return;
    }

    setLoading(true);

    try {
      const response = await ApiClient.deleteAccount(accountId);

      if (response.success) {
        alert('Accountを削除しました');
        fetchAccounts();
      } else {
        alert(response.message || '削除に失敗しました');
      }
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAccounts();
  };

  useEffect(() => {
    fetchAccounts();
  }, [limit]);

  return (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Account検索・一覧
          </h3>

          {/* 検索フォーム */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label htmlFor="search" className="sr-only">
                  検索
                </label>
                <input
                  type="text"
                  id="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Account名で検索..."
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div className="sm:w-32">
                <label htmlFor="limit" className="sr-only">
                  表示件数
                </label>
                <select
                  id="limit"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 rounded-md"
                >
                  <option value={5}>5件</option>
                  <option value={10}>10件</option>
                  <option value={20}>20件</option>
                  <option value={50}>50件</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '検索中...' : '検索'}
              </button>
            </div>
          </form>

          {/* エラー表示 */}
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    エラーが発生しました
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>{error}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 結果情報 */}
          <div className="mb-4 text-sm text-gray-600">
            総件数: {totalSize}件 / 表示: {accounts.length}件
          </div>

          {/* Account一覧テーブル */}
          <div className="overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">
                    Account名
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px] hidden sm:table-cell">
                    タイプ
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px] hidden md:table-cell">
                    業界
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[130px] hidden lg:table-cell">
                    電話番号
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[140px] hidden xl:table-cell">
                    更新日時
                  </th>
                  <th className="sticky right-0 bg-gray-50 px-3 py-3 min-w-[120px]">
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                      読み込み中...
                    </td>
                  </tr>
                ) : accounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                      Accountが見つかりませんでした
                    </td>
                  </tr>
                ) : (
                  accounts.map((account) => (
                    <tr key={account.Id} className="hover:bg-gray-50">
                      <td className="px-3 py-4 text-sm font-medium text-gray-900 max-w-[200px] truncate">
                        <div className="truncate" title={account.Name}>
                          {account.Name}
                        </div>
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">
                        {account.Type || '-'}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500 hidden md:table-cell">
                        {account.Industry || '-'}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500 hidden lg:table-cell">
                        {account.Phone || '-'}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500 hidden xl:table-cell">
                        {account.LastModifiedDate
                          ? formatDate(account.LastModifiedDate)
                          : '-'}
                      </td>
                      <td className="sticky right-0 bg-white px-3 py-4 text-right text-sm font-medium">
                        <div className="flex space-x-1 justify-end">
                          <button
                            onClick={() => onEditAccount(account.Id!)}
                            className="text-indigo-600 hover:text-indigo-900 px-2 py-1 text-xs"
                          >
                            編集
                          </button>
                          <button
                            onClick={() => handleDelete(account.Id!, account.Name)}
                            className="text-red-600 hover:text-red-900 px-2 py-1 text-xs"
                            disabled={loading}
                          >
                            削除
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* リフレッシュボタン */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={fetchAccounts}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  更新中...
                </>
              ) : (
                '更新'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
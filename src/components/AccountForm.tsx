'use client';

import { useState, useEffect } from 'react';
import { ApiClient, Account, getErrorMessage, validateAccount } from '@/lib/api-utils';

interface AccountFormProps {
  accountId?: string;
  onSaved: () => void;
}

export default function AccountForm({ accountId, onSaved }: AccountFormProps) {
  const [formData, setFormData] = useState<Partial<Account>>({
    Name: '',
    Type: '',
    Industry: '',
    Phone: '',
    Website: '',
    BillingStreet: '',
    BillingCity: '',
    BillingCountry: '',
    Description: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [fetchingData, setFetchingData] = useState(false);

  const isEditMode = !!accountId;

  // 編集モードの場合、既存データを取得
  useEffect(() => {
    if (isEditMode && accountId) {
      fetchAccountData();
    }
  }, [accountId, isEditMode]);

  const fetchAccountData = async () => {
    setFetchingData(true);
    setError('');

    try {
      const response = await ApiClient.getAccount(accountId!);

      if (response.success && response.data) {
        const account = response.data.account;
        setFormData({
          Id: account.Id,
          Name: account.Name || '',
          Type: account.Type || '',
          Industry: account.Industry || '',
          Phone: account.Phone || '',
          Website: account.Website || '',
          BillingStreet: account.BillingStreet || '',
          BillingCity: account.BillingCity || '',
          BillingCountry: account.BillingCountry || '',
          Description: account.Description || '',
        });
      } else {
        setError(response.message || 'データの取得に失敗しました');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setFetchingData(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    
    // バリデーションエラーをクリア
    setValidationErrors([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // バリデーション
    const errors = validateAccount(formData);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);
    setError('');
    setValidationErrors([]);

    try {
      let response;

      if (isEditMode) {
        response = await ApiClient.updateAccount(formData as Account);
      } else {
        response = await ApiClient.createAccount(formData as Omit<Account, 'Id'>);
      }

      if (response.success) {
        alert(
          isEditMode
            ? 'Accountを更新しました'
            : 'Accountを作成しました'
        );
        onSaved();
      } else {
        setError(response.message || '保存に失敗しました');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (isEditMode) {
      fetchAccountData();
    } else {
      setFormData({
        Name: '',
        Type: '',
        Industry: '',
        Phone: '',
        Website: '',
        BillingStreet: '',
        BillingCity: '',
        BillingCountry: '',
        Description: '',
      });
    }
    setValidationErrors([]);
    setError('');
  };

  if (fetchingData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">データを読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">
            {isEditMode ? 'Account編集' : 'Account作成'}
          </h3>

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

          {/* バリデーションエラー表示 */}
          {validationErrors.length > 0 && (
            <div className="mb-4 rounded-md bg-yellow-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">
                    入力内容を確認してください
                  </h3>
                  <div className="mt-2 text-sm text-yellow-700">
                    <ul className="list-disc list-inside space-y-1">
                      {validationErrors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Account名 */}
            <div>
              <label htmlFor="Name" className="block text-sm font-medium text-gray-700">
                Account名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="Name"
                name="Name"
                value={formData.Name}
                onChange={handleInputChange}
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="取引先名を入力してください"
              />
            </div>

            {/* タイプ */}
            <div>
              <label htmlFor="Type" className="block text-sm font-medium text-gray-700">
                タイプ
              </label>
              <select
                id="Type"
                name="Type"
                value={formData.Type}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
              >
                <option value="">選択してください</option>
                <option value="Prospect">見込み客</option>
                <option value="Customer">顧客</option>
                <option value="Partner">パートナー</option>
                <option value="Competitor">競合他社</option>
                <option value="Other">その他</option>
              </select>
            </div>

            {/* 業界 */}
            <div>
              <label htmlFor="Industry" className="block text-sm font-medium text-gray-700">
                業界
              </label>
              <select
                id="Industry"
                name="Industry"
                value={formData.Industry}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
              >
                <option value="">選択してください</option>
                <option value="Technology">テクノロジー</option>
                <option value="Manufacturing">製造業</option>
                <option value="Healthcare">ヘルスケア</option>
                <option value="Finance">金融</option>
                <option value="Education">教育</option>
                <option value="Retail">小売</option>
                <option value="Government">政府・公共</option>
                <option value="Other">その他</option>
              </select>
            </div>

            {/* 電話番号 */}
            <div>
              <label htmlFor="Phone" className="block text-sm font-medium text-gray-700">
                電話番号
              </label>
              <input
                type="tel"
                id="Phone"
                name="Phone"
                value={formData.Phone}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="03-1234-5678"
              />
            </div>

            {/* ウェブサイト */}
            <div>
              <label htmlFor="Website" className="block text-sm font-medium text-gray-700">
                ウェブサイト
              </label>
              <input
                type="url"
                id="Website"
                name="Website"
                value={formData.Website}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="https://example.com"
              />
            </div>

            {/* 請求先住所 */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="BillingStreet" className="block text-sm font-medium text-gray-700">
                  住所（番地）
                </label>
                <input
                  type="text"
                  id="BillingStreet"
                  name="BillingStreet"
                  value={formData.BillingStreet}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                  placeholder="1-1-1 ○○町"
                />
              </div>
              <div>
                <label htmlFor="BillingCity" className="block text-sm font-medium text-gray-700">
                  市区町村
                </label>
                <input
                  type="text"
                  id="BillingCity"
                  name="BillingCity"
                  value={formData.BillingCity}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                  placeholder="東京都千代田区"
                />
              </div>
            </div>

            <div>
              <label htmlFor="BillingCountry" className="block text-sm font-medium text-gray-700">
                国
              </label>
              <input
                type="text"
                id="BillingCountry"
                name="BillingCountry"
                value={formData.BillingCountry}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="日本"
              />
            </div>

            {/* 説明 */}
            <div>
              <label htmlFor="Description" className="block text-sm font-medium text-gray-700">
                説明
              </label>
              <textarea
                id="Description"
                name="Description"
                rows={4}
                value={formData.Description}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="Account の詳細説明..."
              />
            </div>

            {/* アクションボタン */}
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                リセット
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center">
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {isEditMode ? '更新中...' : '作成中...'}
                  </div>
                ) : (
                  isEditMode ? '更新' : '作成'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
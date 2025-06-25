// API レスポンス型定義
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

// Account型定義
export interface Account {
  Id?: string;
  Name: string;
  Type?: string;
  Industry?: string;
  Phone?: string;
  Website?: string;
  BillingStreet?: string;
  BillingCity?: string;
  BillingCountry?: string;
  Description?: string;
  CreatedDate?: string;
  LastModifiedDate?: string;
}

// 認証データ型定義
export interface AuthData {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  salesforce: {
    instanceUrl: string;
  };
}

// Cookie + CSRF ベースのトークン管理
export class TokenManager {
  private static readonly USER_KEY = "salesforce_user_data";
  private static csrfToken: string | null = null;

  // 認証状態をサーバーサイドで検証
  static async isAuthenticated(): Promise<boolean> {
    try {
      const response = await fetch("/api/auth/verify", {
        method: "GET",
        credentials: "include", // HttpOnly Cookie を送信
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  // ユーザーデータをLocalStorageから取得（表示用のみ）
  static getUserData(): AuthData["user"] | null {
    if (typeof window === "undefined") return null;
    const userData = localStorage.getItem(this.USER_KEY);
    return userData ? JSON.parse(userData) : null;
  }

  // ユーザーデータをLocalStorageに保存（表示用のみ）
  static setUserData(userData: AuthData["user"]): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(this.USER_KEY, JSON.stringify(userData));
  }

  // CSRFトークンを取得・キャッシュ
  static async getCSRFToken(): Promise<string> {
    if (this.csrfToken) return this.csrfToken;

    try {
      const response = await fetch("/api/auth/csrf", {
        method: "GET",
        credentials: "include",
      });

      if (response.ok) {
        this.csrfToken = response.headers.get("X-CSRF-Token");
        return this.csrfToken || "";
      }
    } catch (error) {
      console.error("CSRF token取得エラー:", error);
    }

    return "";
  }

  // CSRFトークンをクリア
  static clearCSRFToken(): void {
    this.csrfToken = null;
  }

  // 認証情報をクリア（ログアウト）
  static async clearAuth(): Promise<boolean> {
    try {
      const csrfToken = await this.getCSRFToken();

      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        credentials: "include",
      });

      if (response.ok) {
        // ローカルデータもクリア
        if (typeof window !== "undefined") {
          localStorage.removeItem(this.USER_KEY);
        }
        this.clearCSRFToken();
        return true;
      }
    } catch (error) {
      console.error("ログアウトエラー:", error);
    }

    return false;
  }

  // 認証状態の初期化チェック
  static async initializeAuth(): Promise<{
    isAuthenticated: boolean;
    userData: AuthData["user"] | null;
  }> {
    const isAuth = await this.isAuthenticated();
    const userData = isAuth ? this.getUserData() : null;

    return {
      isAuthenticated: isAuth,
      userData,
    };
  }
}

// API クライアントクラス
export class ApiClient {
  private static readonly BASE_URL = "/api";

  private static async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    // CSRF トークンを取得（POST, PUT, DELETE の場合）
    const safeMethods = ["GET", "HEAD", "OPTIONS"];
    const needsCSRF = !safeMethods.includes(options.method || "GET");

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    if (needsCSRF) {
      const csrfToken = await TokenManager.getCSRFToken();
      if (csrfToken) {
        headers["X-CSRF-Token"] = csrfToken;
      }
    }

    const config: RequestInit = {
      headers,
      credentials: "include", // HttpOnly Cookie を自動送信
      ...options,
    };

    try {
      const response = await fetch(`${this.BASE_URL}${endpoint}`, config);
      const data: ApiResponse<T> = await response.json();

      // 認証エラーの場合はトークンをクリア
      if (response.status === 401) {
        await TokenManager.clearAuth();
      }

      return data;
    } catch (error) {
      console.error("API request failed:", error);
      return {
        success: false,
        message: "ネットワークエラーが発生しました",
        error: "NETWORK_ERROR",
      };
    }
  }

  // 認証API（CSRFトークン不要）
  static async authenticate(): Promise<ApiResponse<AuthData>> {
    const config: RequestInit = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    };

    try {
      const response = await fetch(`${this.BASE_URL}/auth/salesforce`, config);
      const data: ApiResponse<AuthData> = await response.json();
      return data;
    } catch (error) {
      console.error("Authentication failed:", error);
      return {
        success: false,
        message: "ネットワークエラーが発生しました",
        error: "NETWORK_ERROR",
      };
    }
  }

  // Account API
  static async getAccounts(params?: {
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<{ accounts: Account[]; totalSize: number }>> {
    const queryParams = new URLSearchParams();

    if (params?.limit) queryParams.append("limit", params.limit.toString());
    if (params?.search) queryParams.append("search", params.search);

    const queryString = queryParams.toString();
    const endpoint = `/accounts${queryString ? `?${queryString}` : ""}`;

    return this.request<{ accounts: Account[]; totalSize: number }>(endpoint);
  }

  static async getAccount(
    id: string,
  ): Promise<ApiResponse<{ account: Account }>> {
    return this.request<{ account: Account }>(`/accounts/${id}`);
  }

  static async createAccount(
    account: Omit<Account, "Id">,
  ): Promise<ApiResponse<{ id: string; account: Account }>> {
    return this.request<{ id: string; account: Account }>("/accounts", {
      method: "POST",
      body: JSON.stringify(account),
    });
  }

  static async updateAccount(
    account: Account,
  ): Promise<ApiResponse<{ id: string; account: Account }>> {
    return this.request<{ id: string; account: Account }>("/accounts", {
      method: "PUT",
      body: JSON.stringify(account),
    });
  }

  static async deleteAccount(
    id: string,
  ): Promise<ApiResponse<{ deletedId: string }>> {
    return this.request<{ deletedId: string }>(`/accounts/${id}`, {
      method: "DELETE",
    });
  }
}

// エラー処理ユーティリティ
export function getErrorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
    if ("error" in error && typeof error.error === "string") {
      return error.error;
    }
  }
  return "不明なエラーが発生しました";
}

// フォームバリデーション
export function validateAccount(account: Partial<Account>): string[] {
  const errors: string[] = [];

  if (!account.Name || account.Name.trim() === "") {
    errors.push("取引先名は必須です");
  }

  if (account.Name && account.Name.length > 255) {
    errors.push("取引先名は255文字以内で入力してください");
  }

  if (account.Phone && !/^[\d\-+()\s]+$/.test(account.Phone)) {
    errors.push("電話番号の形式が正しくありません");
  }

  if (account.Website && !isValidUrl(account.Website)) {
    errors.push("ウェブサイトのURLが正しくありません");
  }

  return errors;
}

// URL バリデーション
function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// 日付フォーマット
export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

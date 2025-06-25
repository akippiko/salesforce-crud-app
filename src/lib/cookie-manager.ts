import { NextRequest, NextResponse } from "next/server";
import { AuthData } from "./api-utils";

export class CookieManager {
  private static readonly AUTH_TOKEN_KEY = "auth_token";
  private static readonly USER_DATA_KEY = "user_data";

  /**
   * Cookie設定のデフォルト値
   */
  private static getCookieOptions(maxAge?: number) {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      maxAge: maxAge || 60 * 60, // デフォルト1時間
      path: "/",
    };
  }

  /**
   * 認証トークンをHttpOnly Cookieに設定
   */
  static setAuthToken(response: NextResponse, token: string): void {
    response.cookies.set(this.AUTH_TOKEN_KEY, token, this.getCookieOptions());
  }

  /**
   * ユーザーデータをHttpOnly Cookieに設定
   */
  static setUserData(response: NextResponse, userData: AuthData["user"]): void {
    response.cookies.set(
      this.USER_DATA_KEY,
      JSON.stringify(userData),
      this.getCookieOptions(60 * 60 * 24), // 24時間
    );
  }

  /**
   * 認証トークンをCookieから取得
   */
  static getAuthToken(request: NextRequest): string | null {
    return request.cookies.get(this.AUTH_TOKEN_KEY)?.value || null;
  }

  /**
   * ユーザーデータをCookieから取得
   */
  static getUserData(request: NextRequest): AuthData["user"] | null {
    const userData = request.cookies.get(this.USER_DATA_KEY)?.value;
    if (!userData) return null;

    try {
      return JSON.parse(userData);
    } catch {
      return null;
    }
  }

  /**
   * 認証情報をすべてクリア
   */
  static clearAuth(response: NextResponse): void {
    const clearOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      maxAge: 0, // 即座に削除
      path: "/",
    };

    response.cookies.set(this.AUTH_TOKEN_KEY, "", clearOptions);
    response.cookies.set(this.USER_DATA_KEY, "", clearOptions);
  }

  /**
   * Cookieからの認証情報を取得
   */
  static getAuthInfo(request: NextRequest): {
    token: string | null;
    userData: AuthData["user"] | null;
    isAuthenticated: boolean;
  } {
    const token = this.getAuthToken(request);
    const userData = this.getUserData(request);

    return {
      token,
      userData,
      isAuthenticated: !!token,
    };
  }
}

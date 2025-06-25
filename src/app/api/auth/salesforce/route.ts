import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { generateSalesforceJWT, generateAppJWT } from "@/lib/jwt";
import { CookieManager } from "@/lib/cookie-manager";
import { CSRFProtection } from "@/lib/csrf-protection";

// Salesforce OAuth Token Response型定義
interface SalesforceTokenResponse {
  access_token: string;
  instance_url: string;
  id: string;
  token_type: string;
  issued_at: string;
  signature: string;
}

/**
 * POST /api/auth/salesforce
 * Salesforce JWT Bearer Token Flowで認証を実行
 */
export async function POST() {
  try {
    // Step 1: Salesforce用JWT Bearer Tokenを生成
    const jwtToken = generateSalesforceJWT();
    console.log("🔑 JWT Token生成完了 (長さ:", jwtToken.length, "文字)");

    // Step 2: SalesforceのOAuth Token エンドポイントにリクエスト
    const tokenEndpoint = `${process.env.SALESFORCE_LOGIN_URL}/services/oauth2/token`;

    const params = new URLSearchParams();
    params.append("grant_type", "urn:ietf:params:oauth:grant-type:jwt-bearer");
    params.append("assertion", jwtToken);

    console.log("🔄 Salesforceトークンエンドポイントにリクエスト中...");

    const response = await axios.post<SalesforceTokenResponse>(
      tokenEndpoint,
      params,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 10000, // 10秒
      },
    );

    console.log("✅ Salesforceからアクセストークン取得成功");

    // Step 3: Salesforceのユーザー情報を取得
    const identityUrl = response.data.id;

    const userInfoResponse = await axios.get(identityUrl, {
      headers: {
        Authorization: `Bearer ${response.data.access_token}`,
      },
      timeout: 10000,
    });

    console.log("✅ ユーザー情報取得成功:", userInfoResponse.data.display_name);

    // Step 4: アプリケーション用JWTを生成
    const appToken = await generateAppJWT({
      accessToken: response.data.access_token,
      instanceUrl: response.data.instance_url,
      userId: userInfoResponse.data.user_id,
    });

    console.log("✅ アプリケーション用JWT生成完了");

    // Step 5: ユーザーデータを準備
    const userData = {
      id: userInfoResponse.data.user_id,
      name: userInfoResponse.data.display_name,
      email: userInfoResponse.data.email,
    };

    // Step 6: レスポンス作成とCookie設定
    const authResponse = NextResponse.json({
      success: true,
      message: "認証成功",
      data: {
        user: userData,
        salesforce: {
          instanceUrl: response.data.instance_url,
        },
      },
    });

    // HttpOnly CookieにJWTトークンを設定
    CookieManager.setAuthToken(authResponse, appToken);
    CookieManager.setUserData(authResponse, userData);

    // CSRFトークンを生成・設定
    const csrfToken = CSRFProtection.setCSRFToken(authResponse);
    CSRFProtection.addCSRFTokenToResponse(authResponse, csrfToken);

    console.log("✅ アプリケーション用JWT & Cookie設定完了");

    return authResponse;
  } catch (error: unknown) {
    console.error("❌ Salesforce認証エラー:", error);
    console.log("⏰ エラー発生時刻:", new Date().toISOString());

    // 詳細なエラーログ
    const axiosError = error as { response?: { status: number; data: unknown }; request?: unknown; code?: string; message?: string };
    
    if (axiosError.response) {
      console.error(
        "📤 レスポンスエラー:",
        axiosError.response.status,
        axiosError.response.data,
      );
    } else if (axiosError.request) {
      console.error("📡 リクエストエラー:", axiosError.code, axiosError.message);
    } else {
      console.error("🔧 設定エラー:", axiosError.message);
    }

    return NextResponse.json(
      {
        success: false,
        message: "認証に失敗しました",
        error:
          process.env.NODE_ENV === "development"
            ? {
                message: axiosError.message,
                code: axiosError.code,
                status: axiosError.response?.status,
                data: axiosError.response?.data,
              }
            : "内部エラー",
      },
      { status: 500 },
    );
  }
}

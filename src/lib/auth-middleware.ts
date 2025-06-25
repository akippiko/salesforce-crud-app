import { NextRequest, NextResponse } from "next/server";
import { verifyAppJWT } from "@/lib/jwt";
import { CookieManager } from "@/lib/cookie-manager";
import { CSRFProtection } from "@/lib/csrf-protection";

// 認証されたユーザーの情報型定義
export interface AuthenticatedUser {
  salesforceAccessToken: string;
  salesforceInstanceUrl: string;
  userId: string;
}

/**
 * Cookie + CSRF認証ミドルウェア
 */
export function goowithAuth(
  handler: (
    request: NextRequest,
    user: AuthenticatedUser,
  ) => Promise<NextResponse>,
) {
  return async function (request: NextRequest): Promise<NextResponse> {
    try {
      // Step 1: CSRF トークンを検証（状態変更が伴うPOST, PUT, DELETE、PATCH の場合）
      const unsafeMethods = ["POST", "PUT", "DELETE", "PATCH"];
      if (unsafeMethods.includes(request.method)) {
        if (!CSRFProtection.validateCSRFToken(request)) {
          return NextResponse.json(
            {
              success: false,
              message: "CSRF token validation failed",
              error: "CSRF_TOKEN_INVALID",
            },
            { status: 403 },
          );
        }
      }

      // Step 2: CookieからJWTトークンを取得
      const token = CookieManager.getAuthToken(request);

      if (!token) {
        return NextResponse.json(
          {
            success: false,
            message: "認証トークンが見つかりません",
            error: "MISSING_TOKEN",
          },
          { status: 401 },
        );
      }

      // Step 3: JWTトークンを検証
      const decoded = await verifyAppJWT(token);

      if (!decoded) {
        // 無効なトークンの場合、レスポンスでCookieをクリア
        const response = NextResponse.json(
          {
            success: false,
            message: "無効または期限切れのトークンです",
            error: "INVALID_TOKEN",
          },
          { status: 401 },
        );

        CookieManager.clearAuth(response);
        return response;
      }

      // Step 4: 認証されたユーザー情報を作成
      const authenticatedUser: AuthenticatedUser = {
        salesforceAccessToken: decoded.salesforceAccessToken,
        salesforceInstanceUrl: decoded.salesforceInstanceUrl,
        userId: decoded.userId,
      };

      // Step 5: 元のハンドラーを実行
      return await handler(request, authenticatedUser);
    } catch (error) {
      console.error("認証ミドルウェアエラー:", error);

      return NextResponse.json(
        {
          success: false,
          message: "認証処理中にエラーが発生しました",
          error: process.env.NODE_ENV === "development" ? error : "AUTH_ERROR",
        },
        { status: 500 },
      );
    }
  };
}

/**
 * Salesforce APIクライアント用のヘッダーを生成
 */
export function createSalesforceHeaders(user: AuthenticatedUser) {
  return {
    Authorization: `Bearer ${user.salesforceAccessToken}`,
    "Content-Type": "application/json",
  };
}

import { NextRequest, NextResponse } from 'next/server';
import { CookieManager } from '@/lib/cookie-manager';
import { verifyAppJWT } from '@/lib/jwt';

/**
 * GET /api/auth/verify
 * 認証状態を確認
 */
export async function GET(request: NextRequest) {
  try {
    const { token, userData, isAuthenticated } = CookieManager.getAuthInfo(request);

    if (!isAuthenticated || !token) {
      return NextResponse.json(
        {
          success: false,
          message: '認証されていません',
          error: 'NOT_AUTHENTICATED',
        },
        { status: 401 }
      );
    }

    // JWTトークンの有効性を検証
    const decoded = await verifyAppJWT(token);
    if (!decoded) {
      // 無効なトークンの場合、Cookieをクリア
      const response = NextResponse.json(
        {
          success: false,
          message: '無効または期限切れのトークンです',
          error: 'INVALID_TOKEN',
        },
        { status: 401 }
      );
      
      CookieManager.clearAuth(response);
      return response;
    }

    return NextResponse.json({
      success: true,
      message: '認証済みです',
      data: {
        user: userData,
        tokenExpiry: decoded.exp,
      },
    });
  } catch (error) {
    console.error('認証確認エラー:', error);

    return NextResponse.json(
      {
        success: false,
        message: '認証確認中にエラーが発生しました',
        error: 'VERIFICATION_ERROR',
      },
      { status: 500 }
    );
  }
}
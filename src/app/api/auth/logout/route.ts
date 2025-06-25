import { NextRequest, NextResponse } from 'next/server';
import { CookieManager } from '@/lib/cookie-manager';
import { CSRFProtection } from '@/lib/csrf-protection';

/**
 * POST /api/auth/logout
 * ログアウト処理（CSRF保護付き）
 */
export const POST = CSRFProtection.withCSRFProtection(
  async function (request: NextRequest): Promise<NextResponse> {
    try {
      const response = NextResponse.json({
        success: true,
        message: 'ログアウトしました',
      });

      // 認証Cookieをクリア
      CookieManager.clearAuth(response);

      console.log('✅ ログアウト成功');

      return response;
    } catch (error) {
      console.error('❌ ログアウトエラー:', error);

      return NextResponse.json(
        {
          success: false,
          message: 'ログアウト処理中にエラーが発生しました',
          error: 'LOGOUT_ERROR',
        },
        { status: 500 }
      );
    }
  }
);
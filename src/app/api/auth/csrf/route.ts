import { NextRequest, NextResponse } from 'next/server';
import { CSRFProtection } from '@/lib/csrf-protection';

/**
 * GET /api/auth/csrf
 * CSRFトークンを取得
 */
export async function GET(request: NextRequest) {
  try {
    const response = NextResponse.json({
      success: true,
      message: 'CSRF token generated successfully',
    });

    // CSRFトークンを生成してCookieに設定
    const csrfToken = CSRFProtection.setCSRFToken(response);
    
    // レスポンスヘッダーにもトークンを追加（フロントエンドで取得可能）
    CSRFProtection.addCSRFTokenToResponse(response, csrfToken);

    return response;
  } catch (error) {
    console.error('CSRF token generation failed:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'CSRF token generation failed',
        error: 'CSRF_GENERATION_ERROR',
      },
      { status: 500 }
    );
  }
}
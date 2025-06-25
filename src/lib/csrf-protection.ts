import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

export class CSRFProtection {
  private static readonly CSRF_TOKEN_KEY = 'csrf_token';
  private static readonly CSRF_HEADER = 'x-csrf-token';

  /**
   * CSRFトークンを生成
   */
  static generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * CSRFトークンをCookieに設定
   */
  static setCSRFToken(response: NextResponse): string {
    const token = this.generateToken();
    
    response.cookies.set(this.CSRF_TOKEN_KEY, token, {
      httpOnly: false, // フロントエンドからアクセス可能にする
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24, // 24時間
      path: '/',
    });

    return token;
  }

  /**
   * CSRFトークンを検証
   */
  static validateCSRFToken(request: NextRequest): boolean {
    const headerToken = request.headers.get(this.CSRF_HEADER);
    const cookieToken = request.cookies.get(this.CSRF_TOKEN_KEY)?.value;

    return !!(headerToken && cookieToken && headerToken === cookieToken);
  }

  /**
   * CSRF保護ミドルウェア
   */
  static withCSRFProtection(
    handler: (request: NextRequest) => Promise<NextResponse>
  ) {
    return async function (request: NextRequest): Promise<NextResponse> {
      // GET, HEAD, OPTIONS はCSRF検証をスキップ
      const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
      
      if (safeMethods.includes(request.method)) {
        return handler(request);
      }

      // CSRF トークンを検証
      if (!CSRFProtection.validateCSRFToken(request)) {
        return NextResponse.json(
          {
            success: false,
            message: 'CSRF token validation failed',
            error: 'CSRF_TOKEN_INVALID',
          },
          { status: 403 }
        );
      }

      return handler(request);
    };
  }

  /**
   * CSRFトークンをレスポンスヘッダーに追加
   */
  static addCSRFTokenToResponse(response: NextResponse, token: string): void {
    response.headers.set('X-CSRF-Token', token);
  }
}
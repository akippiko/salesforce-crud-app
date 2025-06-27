# Salesforce CRUD アプリ

Next.jsをAPIサーバーとして使用し、Salesforce REST APIと連携するセキュアなCRUDアプリケーションです。  
**HttpOnly Cookie + CSRF対策**による強固な認証システムと、JWT Bearer Token Flowを実装しています。

## 🌐 デモサイト

- **URL**: https://salesforce-crud-app.vercel.app/

※ 本サイトはデモ環境です。公開は一定期間のみとなる場合があります。

## 🏗️ システム構成

```mermaid
graph TB
    subgraph "Frontend (React/Next.js)"
        UI[ユーザーインターフェース]
        API_CLIENT[APIクライアント]
        TOKEN_MGR[TokenManager]
    end
    
    subgraph "Backend (Next.js API Routes)"
        AUTH_API[認証API<br/>/api/auth/salesforce]
        CSRF_API[CSRF API<br/>/api/auth/csrf]
        ACCOUNT_API[Account API<br/>/api/accounts]
        MIDDLEWARE[認証ミドルウェア]
    end
    
    subgraph "Salesforce"
        SF_AUTH[OAuth認証サーバー]
        SF_API[REST API v59.0]
        SF_DATA[Account データ]
    end
    
    subgraph "セキュリティレイヤー"
        COOKIE[HttpOnly Cookie<br/>JWTトークン]
        CSRF[CSRF Token<br/>Double Submit]
    end
    
    UI --> API_CLIENT
    API_CLIENT --> TOKEN_MGR
    TOKEN_MGR --> AUTH_API
    TOKEN_MGR --> CSRF_API
    API_CLIENT --> ACCOUNT_API
    
    AUTH_API --> MIDDLEWARE
    ACCOUNT_API --> MIDDLEWARE
    MIDDLEWARE --> COOKIE
    MIDDLEWARE --> CSRF
    
    AUTH_API --> SF_AUTH
    ACCOUNT_API --> SF_API
    SF_API --> SF_DATA
```

### 認証フロー

#### 初回認証（ログイン時）
```
1. ユーザーがブラウザで「Salesforceにサインイン」ボタンをクリック
   POST /api/auth/salesforce

2. NextサーバーがSalesforce用のJWT Bearer Tokenを生成・送信
   Content-Type: application/x-www-form-urlencoded, grant_type: jwt-bearer

3. SalesforceがAccess Tokenを返却（ユーザー情報付き）
   /services/oauth2/token → access_token + instance_url + user_id

4. NextサーバーがAccess TokenをJWEで暗号化したトークン発行&CSRFトークンをCookieに設定
   Set-Cookie: auth_token=<JWE>; httpOnly=true, csrf_token=<token>; sameSite=strict

5. ブラウザが認証成功レスポンス＆Cookieを受信
   Response: 200 OK + user data + Set-Cookie headers
```

#### API呼び出し時（Account操作など）
```
6. ブラウザが自動でCookie付きAPIリクエストを送信
   GET/POST /api/accounts + Cookie: auth_token=<JWE> + X-CSRF-Token: <token>

7. NextサーバーがCSRF検証 → JWE復号してSalesforce AccessToken取得 → Salesforce APIにリクエスト送信
   validateCSRFToken() → jwtDecrypt() → /services/data/v59.0/sobjects/Account/

8. ブラウザがデータレスポンスを受信
   Response: 200 OK + Account[] data
```

## 💻 技術スタック

### Frontend
- **Framework**: Next.js 15.3.3 (App Router + React 19)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Hooks

### Backend  
- **Runtime**: Node.js
- **API Framework**: Next.js API Routes
- **HTTP Client**: Axios
- **Authentication**: JWE (JSON Web Encryption) + JWT Bearer Token (RS256)
- **Security**: HttpOnly Cookie + CSRF Protection + JWE暗号化

### External Services
- **Salesforce**: REST API v59.0
- **OAuth Flow**: JWT Bearer Token Flow
- **Data Objects**: Account (取引先) CRUD

### Development Tools
- **Type Checking**: TypeScript
- **Code Quality**: ESLint + Prettier
- **Package Manager**: npm

## 📡 API エンドポイント一覧

### 認証関連

#### `POST /api/auth/salesforce`
Salesforce JWT Bearer Token Flowで認証を実行

**リクエスト**
```http
POST /api/auth/salesforce
Content-Type: application/json
```

**レスポンス** (+ HttpOnly Cookie設定)
```json
{
  "success": true,
  "message": "認証成功",
  "data": {
    "user": {
      "id": "user_id", 
      "name": "Display Name",
      "email": "user@example.com"
    },
    "salesforce": {
      "instanceUrl": "https://yourorg.salesforce.com"
    }
  }
}
```
**Cookie設定**: `auth_token` (HttpOnly), `csrf_token`

#### `GET /api/auth/csrf`
CSRFトークンを取得

**レスポンス**
```json
{
  "success": true,
  "message": "CSRF token generated successfully"
}
```
**ヘッダー**: `X-CSRF-Token: <token>`

#### `GET /api/auth/verify` 
認証状態を確認

#### `POST /api/auth/logout`
セキュアログアウト (CSRF保護)

### Accountリソース

すべてのAccountエンドポイントは **HttpOnly Cookie認証** + **CSRF保護** が必要です。
```http
Cookie: auth_token=<jwt>; csrf_token=<csrf>
X-CSRF-Token: <csrf_token>  # POST/PUT/DELETE のみ
```

#### `GET /api/accounts`
Account一覧を取得

**クエリパラメータ**
- `limit` (optional): 取得件数制限 (デフォルト: 10)
- `search` (optional): Account名での部分検索

**レスポンス**
```json
{
  "success": true,
  "message": "Account 5件を取得しました",
  "data": {
    "accounts": [
      {
        "Id": "0015j000012345ABC",
        "Name": "Sample Company",
        "Type": "Customer",
        "Industry": "Technology",
        "Phone": "555-1234",
        "Website": "https://example.com",
        "BillingStreet": "123 Main St",
        "BillingCity": "San Francisco",
        "BillingCountry": "USA",
        "Description": "Sample account description",
        "CreatedDate": "2023-01-01T12:00:00.000+0000",
        "LastModifiedDate": "2023-12-01T12:00:00.000+0000"
      }
    ],
    "totalSize": 5
  }
}
```

#### `POST /api/accounts`
新しいAccountを作成

**リクエストボディ**
```json
{
  "Name": "New Company",
  "Type": "Prospect",
  "Industry": "Manufacturing",
  "Phone": "555-5678",
  "Website": "https://newcompany.com",
  "BillingStreet": "456 Business Ave",
  "BillingCity": "New York",
  "BillingCountry": "USA",
  "Description": "新規作成のAccount"
}
```

**レスポンス**
```json
{
  "success": true,
  "message": "Accountを作成しました",
  "data": {
    "id": "0015j000012345XYZ",
    "account": {}
  }
}
```

#### `PUT /api/accounts`
既存のAccountを更新

**リクエストボディ**
```json
{
  "Id": "0015j000012345ABC",
  "Name": "Updated Company Name",
  "Type": "Customer",
  "Industry": "Technology",
  "Phone": "555-9999",
  "Website": "https://updatedcompany.com",
  "Description": "更新されたAccount"
}
```

#### `GET /api/accounts/[id]`
特定のAccountの詳細を取得

**パスパラメータ**
- `id`: Salesforce Account ID

**レスポンス**
```json
{
  "success": true,
  "message": "Account詳細を取得しました",
  "data": {
    "account": {}
  }
}
```

#### `DELETE /api/accounts/[id]`
特定のAccountを削除

**パスパラメータ**
- `id`: Salesforce Account ID

**レスポンス**
```json
{
  "success": true,
  "message": "Accountを削除しました",
  "data": {
    "deletedId": "0015j000012345ABC"
  }
}
```

## エラーレスポンス

すべてのAPIエンドポイントは統一されたエラーレスポンス形式を使用します：

```json
{
  "success": false,
  "message": "エラーメッセージ",
  "error": "ERROR_CODE"
}
```

### 主要エラーコード

- `MISSING_TOKEN`: 認証トークンが見つからない (401)
- `INVALID_TOKEN`: 無効または期限切れのトークン (401)
- `MISSING_REQUIRED_FIELD`: 必須フィールドが不足 (400)
- `MISSING_ID`: Account IDが不足 (400)
- `ACCOUNT_NOT_FOUND`: 指定されたAccountが見つからない (404)
- `FETCH_ERROR`: データ取得エラー (500)
- `CREATE_ERROR`: データ作成エラー (500)
- `UPDATE_ERROR`: データ更新エラー (500)
- `DELETE_ERROR`: データ削除エラー (500)
- `AUTH_ERROR`: 認証処理エラー (500)

## 🛡セキュリティ

### セキュリティ対策
- **XSS対策**: HttpOnly Cookie (JavaScriptアクセス不可)
- **CSRF対策**: SameSite=Strict + Double Submit Cookie
- **通信保護**: HTTPS必須 + Secure Cookie
- **認証トークン**: JWE暗号化トークン (1時間有効期限)
- **データ保護**: JWE (JSON Web Encryption) による機密情報暗号化


### JWT認証フロー

1. **Salesforce認証**: 公開鍵・秘密鍵暗号化によるJWT Bearer Token Flow (RS256)
2. **アプリケーション認証**: JWE暗号化によるトークン（A256GCM、有効期限1時間）
3. **ミドルウェア認証**: 全てのAccountエンドポイントで認証を強制

### データ保護

- **秘密鍵管理**: 環境変数で管理（ローカル/Vercel対応）
- **トークン暗号化**: JWE (A256GCM) でSalesforceアクセストークンを暗号化
- **有効期限制御**: JWEトークンに1時間の有効期限を設定
- **キー長制御**: JWT_SECRET は32バイト（256ビット）に制限
- **エラー情報制限**: 開発環境でのみ詳細エラー情報を返却
- **SQLインジェクション対策**: SOQLクエリでの対策済み

### JWE暗号化の重要性

従来のJWT（JWS）では署名により改ざん検知はできますが、ペイロードはBase64エンコードされているだけでクライアントから読み取り可能でした。JWE実装により：

- **機密性保護**: Salesforceアクセストークンがクライアントからアクセスできない
- **暗号化アルゴリズム**: A256GCM（AES-256-GCM）による強固な暗号化
- **キー管理**: 32バイト（256ビット）の暗号化キーを環境変数で管理
- **復号と検証**: 復号処理が同時に完全性検証も実行

### CSRF攻撃対策の実装

**CSRF（Cross-Site Request Forgery）攻撃とは**：
悪意のあるサイトが、ユーザーが認証済みの別サイトに対して意図しないリクエストを送信させる攻撃です。

**実装している対策**：

1. **Double Submit Cookie Pattern**
   ```http
   # 認証時にCSRFトークンをCookieに設定
   Set-Cookie: csrf_token=abc123; SameSite=Strict
   
   # リクエスト時にヘッダーでも同じトークンを送信
   X-CSRF-Token: abc123
   ```

2. **SameSite=Strict Cookie**
   - クロスサイトリクエストでCookieが送信されないように制限
   - 同一サイト内でのみCookieが有効

3. **状態変更メソッドの保護**
   ```typescript
   // POST/PUT/DELETE/PATCH のみCSRF検証を実行
   const unsafeMethods = ["POST", "PUT", "DELETE", "PATCH"];
   if (unsafeMethods.includes(request.method)) {
     CSRFProtection.validateCSRFToken(request);
   }
   ```

4. **フロントエンドでの自動処理**
   ```typescript
   // APIリクエスト時に自動でCSRFトークンをヘッダーに追加
   headers: {
     'X-CSRF-Token': getCsrfTokenFromCookie()
   }
   ```

**なぜこれで安全なのか**：
- 悪意のあるサイトはJavaScriptでCookieを読み取れない（SameSite=Strict）
- ヘッダーにCSRFトークンを設定するにはJavaScriptが必要だが上記により読み込めない=クロスサイトからはX-CSRF-Tokenヘッダーが設定できない

### XSS攻撃対策の実装

**XSS（Cross-Site Scripting）攻撃とは**：
悪意のあるスクリプトをWebページに埋め込み、他のユーザーのブラウザで実行させる攻撃です。

**実装している対策**：

1. **HttpOnly Cookie**
   ```typescript
   // 認証トークンをJavaScriptからアクセス不可に設定
   response.cookies.set('auth_token', token, {
     httpOnly: true,  // XSS攻撃でもトークンが盗まれない
     secure: true,    // HTTPS必須
     sameSite: 'strict'
   });
   ```

2. **Secure Cookie（本番環境）**
   - HTTPS接続でのみCookieを送信
   - 中間者攻撃でのCookie盗取を防止

3. **CSRFトークンの適切な管理**
   ```typescript
   // CSRFトークンはhttpOnly: falseだが用途が限定的
   response.cookies.set('csrf_token', token, {
     httpOnly: false, // フロントエンドから読み取り必要
     secure: true,
     sameSite: 'strict'  // クロスサイトアクセス制限で補完
   });
   ```

**重要なポイント**：
- **認証トークン（機密）**: HttpOnly=true で完全保護
- **CSRFトークン（公開OK）**: HttpOnly=false だが SameSite=Strict で制限
- XSS攻撃があっても認証トークンは盗まれない設計

## 今後実施検討のセキュリティ
1. **トークンローテーション**: 定期的なトークン更新
2. **デバイス指紋認証**: 不審なアクセスの検出
3. **Rate Limiting**: API呼び出し制限

以下は監査・ログ系
1. **認証ログ**: 成功/失敗の記録
2. **セキュリティイベント**: 不審なアクセスの追跡
3. **パフォーマンス監視**: 認証処理時間の最適化


## 📁 プロジェクト構造

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── salesforce/route.ts    # Salesforce OAuth認証
│   │   │   ├── csrf/route.ts          # CSRFトークン取得
│   │   │   ├── verify/route.ts        # 認証状態確認
│   │   │   └── logout/route.ts        # セキュアログアウト
│   │   └── accounts/
│   │       ├── route.ts               # Account CRUD (一覧、作成、更新)
│   │       └── [id]/route.ts          # Account CRUD (詳細、削除)
│   ├── page.tsx                       # メインページ (認証分岐)
│   └── layout.tsx                     # アプリケーションレイアウト
├── components/
│   ├── LoginPage.tsx                  # ログイン画面
│   ├── Dashboard.tsx                  # ダッシュボード
│   ├── AccountList.tsx                # Account一覧・検索
│   └── AccountForm.tsx                # Account作成・編集フォーム
└── lib/
    ├── jwt.ts                         # JWT生成・検証
    ├── auth-middleware.ts             # Cookie + CSRF認証ミドルウェア
    ├── cookie-manager.ts              # HttpOnly Cookie管理
    ├── csrf-protection.ts             # CSRF トークン管理
    └── api-utils.ts                   # APIクライアント + フロントエンド認証
```

## 🚀 開発・デプロイ・API使用例

### ローカル開発
```bash
# 依存関係インストール
npm install

# 環境変数設定 (.env.local)
cp .env.example .env.local
# Salesforce接続情報を設定

# 開発サーバー起動
npm run dev
```

### 開発コマンド

```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# 本番サーバー起動
npm start

# リント実行
npm run lint
```

### Vercel デプロイ
#### 前提条件
github cliインストール済み
vercel cliインストール済み
Vercelアカウントあり（無料のHobbyプラン）

#### 手順
1. GitHub にコードをプッシュ
   - gh repo create
   - git push -u origin main
2. Vercel ログイン
   - vercel login
   - Continue with GitHub を選択し、ブラウザで認証
   - vercel link でプロジェクトをvercelにリンク
3. 環境変数を設定
   - vercel env add SALESFORCE_CLIENT_ID production
   - vercel env add SALESFORCE_LOGIN_URL production
   - vercel env add SALESFORCE_USERNAME production
   - vercel env add SALESFORCE_PRIVATE_KEY production
   - vercel env add JWT_SECRET production
4. デプロイ実行
   - vercel --prod
5. アクセス制限解除（一般公開するため）
   - Vercelダッシュボードへ → https://vercel.com/dashboard
   - プロジェクトを選択
   - 左側メニューから「Vercel Authentication」検索して「OFF」に「保存（Save）」を押す

**補足Tips**
- `vercel env ls` → 環境変数の一覧表示（値は表示されない）
- `vercel env rm VAR prod` → 環境変数の削除
- `vercel dev` → ローカルでのVercel環境再現
- `.vercel/project.json` → Vercelリンク情報

### 🔧 API使用例 (curl)

#### 1. 認証取得
```bash
curl -c cookies.txt \
     -X POST http://localhost:3000/api/auth/salesforce
```

#### 2. CSRFトークン取得
```bash
curl -b cookies.txt \
     -v http://localhost:3000/api/auth/csrf
```

#### 3. Account一覧取得 (Cookie認証)
```bash
curl -b cookies.txt \
     "http://localhost:3000/api/accounts?limit=5&search=Tech"
```

#### 4. Account作成 (Cookie + CSRF)
```bash
curl -b cookies.txt \
     -X POST http://localhost:3000/api/accounts \
     -H "Content-Type: application/json" \
     -H "X-CSRF-Token: <csrf_token>" \
     -d '{"Name":"テスト会社","Type":"Customer","Industry":"Technology"}'
```

#### 5. ログアウト
```bash
curl -b cookies.txt \
     -X POST http://localhost:3000/api/auth/logout \
     -H "X-CSRF-Token: <csrf_token>"
```

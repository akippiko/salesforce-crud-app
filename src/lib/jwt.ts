import jwt from "jsonwebtoken";
import { EncryptJWT, jwtDecrypt } from "jose";
import fs from "fs";
import path from "path";

// JWT Bearer Token用のペイロード
interface SalesforceJWTPayload {
  iss: string; // Client ID (Consumer Key)
  sub: string; // Salesforce Username
  aud: string; // Login URL
  exp: number; // 有効期限
}

// アプリケーション用JWTペイロード
interface AppJWTPayload {
  salesforceAccessToken: string;
  salesforceInstanceUrl: string;
  userId: string;
  [key: string]: unknown; // JWTPayloadとの互換性のため
}

/**
 * Salesforce認証用のJWT Bearer Tokenを生成（公開鍵・秘密鍵）
 */
export function generateSalesforceJWT(): string {
  let privateKey: string;

  if (process.env.SALESFORCE_PRIVATE_KEY) {
    // Vercel環境: 環境変数から直接読み込み
    privateKey = process.env.SALESFORCE_PRIVATE_KEY.replace(/\\n/g, "\n");
  } else {
    // ローカル環境: ファイルから読み込み
    const privateKeyPath = path.resolve(
      process.env.SALESFORCE_PRIVATE_KEY_PATH!,
    );
    privateKey = fs.readFileSync(privateKeyPath, "utf8");
  }

  const now = Math.floor(Date.now() / 1000);

  const payload: SalesforceJWTPayload = {
    iss: process.env.SALESFORCE_CLIENT_ID!,
    sub: process.env.SALESFORCE_USERNAME!,
    aud: process.env.SALESFORCE_LOGIN_URL!,
    exp: now + 3 * 60, // 3分後に期限切れ
  };

  return jwt.sign(payload, privateKey, { algorithm: "RS256" });
}

/**
 * アプリケーション用JWE（暗号化）トークンを生成
 */
export async function generateAppJWT(salesforceData: {
  accessToken: string;
  instanceUrl: string;
  userId: string;
}): Promise<string> {
  const payload: AppJWTPayload = {
    salesforceAccessToken: salesforceData.accessToken,
    salesforceInstanceUrl: salesforceData.instanceUrl,
    userId: salesforceData.userId,
  };

  const secret = new TextEncoder().encode(process.env.JWT_SECRET!).slice(0, 32);

  return await new EncryptJWT(payload)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setExpirationTime('1h')
    .setIssuedAt()
    .encrypt(secret);
}

/**
 * アプリケーション用JWE（暗号化）トークンを復号・検証
 */
export async function verifyAppJWT(token: string): Promise<AppJWTPayload | null> {
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!).slice(0, 32);
    const { payload } = await jwtDecrypt(token, secret);
    return payload as AppJWTPayload;
  } catch (error) {
    console.error("JWE decryption failed:", error);
    return null;
  }
}

import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import {
  goowithAuth,
  createSalesforceHeaders,
  AuthenticatedUser,
} from "@/lib/auth-middleware";

// Account型定義
interface Account {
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
}

// Salesforce SOQL Query Response型定義
interface SalesforceQueryResponse<T> {
  totalSize: number;
  done: boolean;
  records: T[];
}

/**
 * GET /api/accounts
 * Account一覧を取得（Read操作）
 */
export const GET = goowithAuth(
  async (request: NextRequest, user: AuthenticatedUser) => {
    try {
      console.log("📖 Account一覧取得開始...");

      // URLパラメータから検索条件を取得
      const { searchParams } = new URL(request.url);
      const limit = searchParams.get("limit") || "10";
      const search = searchParams.get("search") || "";

      // SOQLクエリを構築
      let soqlQuery = `
        SELECT Id,
               Name,
               Type,
               Industry,
               Phone,
               Website,
               BillingStreet,
               BillingCity,
               BillingCountry,
               Description,
               CreatedDate,
               LastModifiedDate
        FROM Account
      `;

      // 検索条件を追加
      if (search) {
        soqlQuery += ` WHERE Name LIKE '%${search}%'`;
      }

      soqlQuery += ` ORDER BY LastModifiedDate DESC LIMIT ${limit}`;

      // Salesforce REST APIに実行
      const response = await axios.get<SalesforceQueryResponse<Account>>(
        `${user.salesforceInstanceUrl}/services/data/v59.0/query`,
        {
          params: { q: soqlQuery },
          headers: createSalesforceHeaders(user),
          timeout: 10000,
        },
      );

      console.log(`✅ Account ${response.data.records.length}件取得成功`);

      return NextResponse.json({
        success: true,
        message: `Account ${response.data.records.length}件を取得しました`,
        data: {
          accounts: response.data.records,
          totalSize: response.data.totalSize,
        },
      });
    } catch (error: any) {
      console.error("❌ Account取得エラー:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Account取得に失敗しました",
          error:
            process.env.NODE_ENV === "development"
              ? error.response?.data || error.message
              : "FETCH_ERROR",
        },
        { status: 500 },
      );
    }
  },
);

/**
 * POST /api/accounts
 * 新しいAccountを作成（Create操作）
 */
export const POST = goowithAuth(
  async (request: NextRequest, user: AuthenticatedUser) => {
    try {
      console.log("➕ Account作成開始...");

      // リクエストボディからAccount情報を取得
      const accountData: Account = await request.json();

      // 必須項目の検証
      if (!accountData.Name || accountData.Name.trim() === "") {
        return NextResponse.json(
          {
            success: false,
            message: "Account名は必須です",
            error: "MISSING_REQUIRED_FIELD",
          },
          { status: 400 },
        );
      }

      // Salesforce REST APIでAccount作成
      const response = await axios.post(
        `${user.salesforceInstanceUrl}/services/data/v59.0/sobjects/Account`,
        accountData,
        {
          headers: createSalesforceHeaders(user),
          timeout: 10000,
        },
      );

      console.log("✅ Account作成成功:", response.data.id);

      return NextResponse.json({
        success: true,
        message: "Accountを作成しました",
        data: {
          id: response.data.id,
          account: accountData,
        },
      });
    } catch (error: any) {
      console.error("❌ Account作成エラー:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Account作成に失敗しました",
          error:
            process.env.NODE_ENV === "development"
              ? error.response?.data || error.message
              : "CREATE_ERROR",
        },
        { status: 500 },
      );
    }
  },
);

/**
 * PUT /api/accounts
 * 既存のAccountを更新（Update操作）
 */
export const PUT = goowithAuth(
  async (request: NextRequest, user: AuthenticatedUser) => {
    try {
      console.log("🔄 Account更新開始...");

      const accountData: Account = await request.json();

      // IDの検証
      if (!accountData.Id) {
        return NextResponse.json(
          {
            success: false,
            message: "Account IDが必要です",
            error: "MISSING_ID",
          },
          { status: 400 },
        );
      }

      // 更新用データ（IDを除外）
      const { Id, ...updateData } = accountData;

      // Salesforce REST APIでAccount更新
      await axios.patch(
        `${user.salesforceInstanceUrl}/services/data/v59.0/sobjects/Account/${Id}`,
        updateData,
        {
          headers: createSalesforceHeaders(user),
          timeout: 10000,
        },
      );

      console.log("✅ Account更新成功:", Id);

      return NextResponse.json({
        success: true,
        message: "Accountを更新しました",
        data: {
          id: Id,
          account: accountData,
        },
      });
    } catch (error: any) {
      console.error("❌ Account更新エラー:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Account更新に失敗しました",
          error:
            process.env.NODE_ENV === "development"
              ? error.response?.data || error.message
              : "UPDATE_ERROR",
        },
        { status: 500 },
      );
    }
  },
);

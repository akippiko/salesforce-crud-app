import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import {
  goowithAuth,
  createSalesforceHeaders,
  AuthenticatedUser,
} from "@/lib/auth-middleware";

/**
 * GET /api/accounts/[id]
 * 特定のAccountの詳細を取得
 */
export const GET = goowithAuth(
  async (request: NextRequest, user: AuthenticatedUser) => {
    try {
      // URLからIDを抽出
      const url = new URL(request.url);
      const pathSegments = url.pathname.split("/");
      const id = pathSegments[pathSegments.length - 1];

      console.log("🔍 Account詳細取得開始:", id);

      // Salesforce REST APIで特定のAccount取得
      const response = await axios.get(
        `${user.salesforceInstanceUrl}/services/data/v59.0/sobjects/Account/${id}`,
        {
          headers: createSalesforceHeaders(user),
          timeout: 10000,
        },
      );

      console.log("✅ Account詳細取得成功:", response.data.Name);

      return NextResponse.json({
        success: true,
        message: "Account詳細を取得しました",
        data: {
          account: response.data,
        },
      });
    } catch (error: any) {
      console.error("❌ Account詳細取得エラー:", error);

      // 404エラーの場合は適切なメッセージを返す
      if (error.response?.status === 404) {
        return NextResponse.json(
          {
            success: false,
            message: "指定されたAccountが見つかりません",
            error: "ACCOUNT_NOT_FOUND",
          },
          { status: 404 },
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: "Account詳細取得に失敗しました",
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
 * DELETE /api/accounts/[id]
 * 特定のAccountを削除（Delete操作）
 */
export const DELETE = goowithAuth(
  async (request: NextRequest, user: AuthenticatedUser) => {
    try {
      // URLからIDを抽出
      const url = new URL(request.url);
      const pathSegments = url.pathname.split("/");
      const id = pathSegments[pathSegments.length - 1];

      console.log("🗑️ Account削除開始:", id);

      // 削除前にAccountの存在確認
      try {
        await axios.get(
          `${user.salesforceInstanceUrl}/services/data/v59.0/sobjects/Account/${id}`,
          {
            headers: createSalesforceHeaders(user),
            timeout: 5000,
          },
        );
      } catch (error: any) {
        if (error.response?.status === 404) {
          return NextResponse.json(
            {
              success: false,
              message: "指定されたAccountが見つかりません",
              error: "ACCOUNT_NOT_FOUND",
            },
            { status: 404 },
          );
        }
        throw error; // その他のエラーは上位に伝播
      }

      // Salesforce REST APIでAccount削除
      await axios.delete(
        `${user.salesforceInstanceUrl}/services/data/v59.0/sobjects/Account/${id}`,
        {
          headers: createSalesforceHeaders(user),
          timeout: 10000,
        },
      );

      console.log("✅ Account削除成功:", id);

      return NextResponse.json({
        success: true,
        message: "Accountを削除しました",
        data: {
          deletedId: id,
        },
      });
    } catch (error: any) {
      console.error("❌ Account削除エラー:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Account削除に失敗しました",
          error:
            process.env.NODE_ENV === "development"
              ? error.response?.data || error.message
              : "DELETE_ERROR",
        },
        { status: 500 },
      );
    }
  },
);

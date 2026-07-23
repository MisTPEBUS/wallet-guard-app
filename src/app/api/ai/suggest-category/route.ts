import { generateObject } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { TransactionType } from "@/generated/prisma/browser";
import { parsingModel } from "@/lib/ai/client";
import { resolveCategoryId } from "@/lib/ai/map-parsed-transaction";
import { buildCategorySuggestionPrompt } from "@/lib/ai/prompts";
import { categorySuggestionSchema } from "@/lib/ai/schemas";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";

export const runtime = "nodejs";
export const maxDuration = 15;

const bodySchema = z.object({
  merchant: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("待分類的商家名稱或交易備註"),
  type: z.enum(TransactionType).describe("交易類型"),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未授權" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "輸入格式有誤" }, { status: 400 });
  }
  const parsedBody = bodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json({ error: "輸入格式有誤" }, { status: 400 });
  }

  const categories = await categoryService.listActive(
    session.user.id,
    parsedBody.data.type,
  );
  if (categories.length === 0) {
    return NextResponse.json({ error: "沒有可用分類" }, { status: 400 });
  }

  try {
    const { object } = await generateObject({
      model: parsingModel,
      schema: categorySuggestionSchema,
      system: buildCategorySuggestionPrompt(categories),
      prompt: parsedBody.data.merchant,
      abortSignal: request.signal,
    });
    const categoryId = resolveCategoryId(
      object.categoryName,
      parsedBody.data.type,
      categories,
    );
    if (!categoryId) {
      throw new Error("MODEL_INVENTED_CATEGORY");
    }
    return NextResponse.json({
      categoryId,
      confidence: object.confidence,
    });
  } catch (error) {
    console.error(
      "[suggest-category] AI request failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { error: "無法取得分類建議" },
      { status: 502 },
    );
  }
}

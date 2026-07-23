import { generateObject } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { parsingModel } from "@/lib/ai/client";
import { resolveCategoryId } from "@/lib/ai/map-parsed-transaction";
import { buildParseTextPrompt } from "@/lib/ai/prompts";
import { parsedTransactionSchema } from "@/lib/ai/schemas";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";

export const runtime = "nodejs";
export const maxDuration = 30;

const bodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .describe("使用者輸入的自然語言記帳文字"),
});

function upstreamError(error: unknown): NextResponse {
  if (error instanceof Error && error.name === "AbortError") {
    return NextResponse.json({ error: "解析已取消" }, { status: 499 });
  }
  console.error(
    "[parse-text] AI request failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return NextResponse.json(
    { error: "AI 解析失敗，請改用手動輸入" },
    { status: 502 },
  );
}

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

  const categories = await categoryService.listActive(session.user.id);
  if (categories.length === 0) {
    return NextResponse.json(
      { error: "請先建立至少一個可用分類" },
      { status: 400 },
    );
  }

  try {
    const { object } = await generateObject({
      model: parsingModel,
      schema: parsedTransactionSchema,
      system: buildParseTextPrompt(categories),
      prompt: parsedBody.data.text,
      abortSignal: request.signal,
    });
    const categoryId = resolveCategoryId(
      object.categoryName,
      object.type,
      categories,
    );
    if (!categoryId) {
      throw new Error("MODEL_INVENTED_CATEGORY");
    }
    return NextResponse.json(object);
  } catch (error) {
    return upstreamError(error);
  }
}

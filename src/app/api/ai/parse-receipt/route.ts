import { generateObject } from "ai";
import { NextResponse } from "next/server";

import { visionModel } from "@/lib/ai/client";
import { resolveCategoryId } from "@/lib/ai/map-parsed-transaction";
import { buildReceiptPrompt } from "@/lib/ai/prompts";
import { parsedReceiptSchema } from "@/lib/ai/schemas";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_RECEIPT_BYTES = 8 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png"]);

function upstreamError(error: unknown): NextResponse {
  if (error instanceof Error && error.name === "AbortError") {
    return NextResponse.json({ error: "解析已取消" }, { status: 499 });
  }
  console.error(
    "[parse-receipt] AI request failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return NextResponse.json(
    { error: "無法辨識這張收據，請重新拍攝或改用手動輸入" },
    { status: 502 },
  );
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未授權" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "輸入格式有誤" }, { status: 400 });
  }
  const file = formData.get("file");
  if (
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > MAX_RECEIPT_BYTES ||
    !ACCEPTED_TYPES.has(file.type)
  ) {
    return NextResponse.json(
      { error: "請上傳 8MB 內的 JPEG 或 PNG 圖片" },
      { status: 400 },
    );
  }

  const categories = await categoryService.listActive(session.user.id);
  if (categories.length === 0) {
    return NextResponse.json(
      { error: "請先建立至少一個可用分類" },
      { status: 400 },
    );
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { object } = await generateObject({
      model: visionModel,
      schema: parsedReceiptSchema,
      system: buildReceiptPrompt(categories),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "辨識這張收據的總額、店家、日期與分類。無法可靠辨識時不要猜測。",
            },
            {
              type: "image",
              image: bytes,
              mediaType: file.type,
            },
          ],
        },
      ],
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

"use server";

import { buildMonthlyReportWorkbook } from "@/lib/utils/report-export";
import { periodSchema } from "@/lib/validation/budget.schema";
import { auth } from "@/server/auth/auth";
import * as reportService from "@/server/services/report.service";
import type { ActionResult } from "@/types/action-result";

export interface ExportedReportFile {
  filename: string;
  base64: string;
}

export async function exportMonthlyReport(
  period: unknown,
): Promise<ActionResult<ExportedReportFile>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = periodSchema.safeParse(period);
  if (!parsed.success) {
    return { ok: false, error: "月份格式有誤" };
  }

  try {
    const [summary, breakdown] = await Promise.all([
      reportService.getMonthlySummary(session.user.id, parsed.data),
      reportService.getCategoryBreakdown(session.user.id, parsed.data),
    ]);
    const buffer = await buildMonthlyReportWorkbook(summary, breakdown);

    return {
      ok: true,
      data: {
        filename: `分析報表_${parsed.data}.xlsx`,
        base64: buffer.toString("base64"),
      },
    };
  } catch (error) {
    console.error("[exportMonthlyReport]", error);
    return { ok: false, error: "匯出報表失敗，請稍後再試" };
  }
}

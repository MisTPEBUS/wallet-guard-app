import ExcelJS from "exceljs";

import { toMajor } from "@/lib/utils/money";
import type { CategoryBreakdownItem, MonthlySummary } from "@/types/report";

const CURRENCY_FORMAT = '"NT$"#,##0';
const PERCENT_FORMAT = "0.0%";
const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF256D68" },
};
const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: "FFFFFFFF" } };

function formatPeriodLabel(period: string): string {
  const [year, month] = period.split("-");
  return `${year} 年 ${month} 月`;
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.font = HEADER_FONT;
    cell.fill = HEADER_FILL;
  });
}

function addSummarySheet(
  workbook: ExcelJS.Workbook,
  summary: MonthlySummary,
) {
  const sheet = workbook.addWorksheet("收支摘要");
  sheet.columns = [
    { header: "項目", key: "item", width: 16 },
    { header: "金額", key: "amount", width: 18 },
  ];
  styleHeaderRow(sheet.getRow(1));

  const rows = [
    { item: "收入", amount: toMajor(summary.incomeMinor) },
    { item: "支出", amount: toMajor(summary.expenseMinor) },
    { item: "結餘", amount: toMajor(summary.balanceMinor) },
  ];
  for (const row of rows) {
    const added = sheet.addRow(row);
    added.getCell("amount").numFmt = CURRENCY_FORMAT;
  }
}

function addCategoryBreakdownSheet(
  workbook: ExcelJS.Workbook,
  breakdown: CategoryBreakdownItem[],
  expenseMinor: number,
) {
  const sheet = workbook.addWorksheet("分類明細");
  sheet.columns = [
    { header: "分類", key: "name", width: 20 },
    { header: "金額", key: "amount", width: 18 },
    { header: "佔比", key: "ratio", width: 12 },
  ];
  styleHeaderRow(sheet.getRow(1));

  for (const item of breakdown) {
    const added = sheet.addRow({
      name: item.name,
      amount: toMajor(item.amountMinor),
      ratio: expenseMinor > 0 ? item.amountMinor / expenseMinor : 0,
    });
    added.getCell("amount").numFmt = CURRENCY_FORMAT;
    added.getCell("ratio").numFmt = PERCENT_FORMAT;
  }

  const totalRow = sheet.addRow({
    name: "總計",
    amount: toMajor(expenseMinor),
    ratio: expenseMinor > 0 ? 1 : 0,
  });
  totalRow.font = { bold: true };
  totalRow.getCell("amount").numFmt = CURRENCY_FORMAT;
  totalRow.getCell("ratio").numFmt = PERCENT_FORMAT;
}

export async function buildMonthlyReportWorkbook(
  summary: MonthlySummary,
  breakdown: CategoryBreakdownItem[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "WalletGuard";
  workbook.created = new Date();
  workbook.title = `${formatPeriodLabel(summary.period)}分析報表`;

  addSummarySheet(workbook, summary);
  addCategoryBreakdownSheet(workbook, breakdown, summary.expenseMinor);

  const raw = await workbook.xlsx.writeBuffer();
  return Buffer.from(raw);
}

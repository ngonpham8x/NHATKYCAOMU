import { HarvestRecord, Settings } from '../types';
import { formatDateVN, formatVND, formatWeight, formatDegree, getCycleInfo } from './calculations';
import { formatZaloShareText } from './share';
import { auth, canViewOtherWorkspaces } from '../lib/firebase';

export { formatZaloShareText } from './share';

export const PAYMENT_SLIP_FONT = "'Times New Roman', Times, serif";

export function isPaymentSlipAccount(email?: string | null): boolean {
  return canViewOtherWorkspaces(email ?? auth.currentUser?.email);
}

interface PaymentSlipRow {
  dateStr: string;
  weight: number;
  degree: number;
  price: number;
  amount: number;
}

interface PaymentSlipData {
  startDateVN: string;
  endDateVN: string;
  customerName: string;
  rows: PaymentSlipRow[];
  totalDegreeWeight: number;
  totalDegreeMoney: number;
  muTapWeight: number;
  muTapUnitPriceText: string;
  muTapMoney: number;
  grandTotal: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSlipNumber(value: number): string {
  if (!value || isNaN(value)) return '0';
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSlipMoney(value: number): string {
  const rounded = Math.round(value || 0);
  if (rounded <= 0) return '-';
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(rounded);
}

function toLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildPaymentSlipData(records: HarvestRecord[], settings?: Settings): PaymentSlipData {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));

  let startDate = '';
  let endDate = '';
  let expandCalendarDays = false;

  if (sorted.length === 0) {
    const cycle = getCycleInfo(undefined, settings);
    startDate = cycle.startDate;
    endDate = cycle.endDate;
    expandCalendarDays = true;
  } else {
    const firstCycle = getCycleInfo(sorted[0].date, settings);
    const isSingleCycle = sorted.every((r) => getCycleInfo(r.date, settings).key === firstCycle.key);

    if (isSingleCycle) {
      startDate = firstCycle.startDate;
      endDate = firstCycle.endDate;
      expandCalendarDays = true;
    } else {
      startDate = sorted[0].date;
      endDate = sorted[sorted.length - 1].date;
      const startObj = new Date(`${startDate}T00:00:00`);
      const endObj = new Date(`${endDate}T00:00:00`);
      const diffDays = Math.round((endObj.getTime() - startObj.getTime()) / 86400000) + 1;
      expandCalendarDays = diffDays > 0 && diffDays <= 31;
    }
  }

  const nonZeroPriceRecord = sorted.find((r) => (r.degreeLatex?.pricePerDegree || 0) > 0);
  const fallbackDegreePrice = nonZeroPriceRecord?.degreeLatex.pricePerDegree || settings?.defaultDegreePrice || 0;

  const rows: PaymentSlipRow[] = [];

  if (expandCalendarDays) {
    const recordsByDate = new Map<string, HarvestRecord[]>();
    sorted.forEach((r) => {
      const list = recordsByDate.get(r.date) || [];
      list.push(r);
      recordsByDate.set(r.date, list);
    });

    const cursor = new Date(`${startDate}T00:00:00`);
    const endLimit = new Date(`${endDate}T00:00:00`);

    while (cursor <= endLimit) {
      const iso = toLocalISODate(cursor);
      const dayRecords = recordsByDate.get(iso);
      if (dayRecords && dayRecords.length > 0) {
        dayRecords.forEach((r) => {
          const weight = r.degreeLatex?.weight || 0;
          const degree = r.degreeLatex?.degree || 0;
          const price = r.degreeLatex?.pricePerDegree || fallbackDegreePrice;
          const amount = r.degreeLatex?.total || 0;
          rows.push({
            dateStr: formatDateVN(r.date),
            weight,
            degree,
            price,
            amount,
          });
        });
      } else {
        rows.push({
          dateStr: formatDateVN(iso),
          weight: 0,
          degree: 0,
          price: fallbackDegreePrice,
          amount: 0,
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    sorted.forEach((r) => {
      rows.push({
        dateStr: formatDateVN(r.date),
        weight: r.degreeLatex?.weight || 0,
        degree: r.degreeLatex?.degree || 0,
        price: r.degreeLatex?.pricePerDegree || fallbackDegreePrice,
        amount: r.degreeLatex?.total || 0,
      });
    });
  }

  const totalDegreeWeight = sorted.reduce((s, r) => s + (r.degreeLatex?.weight || 0), 0);
  const totalDegreeMoney = sorted.reduce((s, r) => s + (r.degreeLatex?.total || 0), 0);
  const muTapWeight = sorted.reduce(
    (s, r) => s + (r.scrapLatex?.weight || 0) + (r.cupLatex?.weight || 0),
    0
  );
  const muTapMoney = sorted.reduce(
    (s, r) => s + (r.scrapLatex?.total || 0) + (r.cupLatex?.total || 0),
    0
  );

  let muTapUnitPriceText = '';
  if (muTapWeight > 0 && muTapMoney > 0) {
    const avgPrice = Math.round(muTapMoney / muTapWeight);
    if (avgPrice >= 1000) {
      muTapUnitPriceText = avgPrice % 1000 === 0
        ? String(avgPrice / 1000)
        : String(Number((avgPrice / 1000).toFixed(2)));
    } else {
      muTapUnitPriceText = formatSlipNumber(avgPrice);
    }
  } else if (muTapWeight > 0) {
    muTapUnitPriceText = '0';
  }

  const grandTotal = totalDegreeMoney + muTapMoney;
  const customerName = (settings?.ownerName || 'Khách hàng').trim().toUpperCase();

  return {
    startDateVN: formatDateVN(startDate),
    endDateVN: formatDateVN(endDate),
    customerName,
    rows,
    totalDegreeWeight,
    totalDegreeMoney,
    muTapWeight,
    muTapUnitPriceText,
    muTapMoney,
    grandTotal,
  };
}

function buildPaymentSlipBodyHtml(slip: PaymentSlipData, forExcel: boolean): string {
  const cellBorder = 'border: 1px solid #000000;';
  const fontCss = `font-family: ${PAYMENT_SLIP_FONT}; color: #000000;`;

  const rowsHtml = slip.rows
    .map((row) => {
      const amountCell = forExcel
        ? `<td style="${fontCss} ${cellBorder} padding: 5px 8px; font-size: 11.5pt; text-align: right; background-color: #ffffff; mso-number-format:'#,##0;-#,##0;&quot;-&quot;';">${Math.round(row.amount)}</td>`
        : `<td style="${fontCss} ${cellBorder} padding: 5px 8px; font-size: 11.5pt; text-align: right; background-color: #ffffff;">${formatSlipMoney(row.amount)}</td>`;

      return `
        <tr>
          <td style="${fontCss} ${cellBorder} padding: 5px 8px; font-size: 11.5pt; text-align: center; background-color: #ffffff;">${row.dateStr}</td>
          <td style="${fontCss} ${cellBorder} padding: 5px 8px; font-size: 11.5pt; text-align: center; background-color: #ffffff;">${formatSlipNumber(row.weight)}</td>
          <td style="${fontCss} ${cellBorder} padding: 5px 8px; font-size: 11.5pt; text-align: center; background-color: #ffffff;">${formatSlipNumber(row.degree)}</td>
          <td style="${fontCss} ${cellBorder} padding: 5px 8px; font-size: 11.5pt; text-align: center; background-color: #ffffff;">${formatSlipNumber(row.price)}</td>
          ${amountCell}
        </tr>
      `;
    })
    .join('');

  const muTapAmountCell = forExcel
    ? `<td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; text-align: right; mso-number-format:'#,##0;-#,##0;&quot;-&quot;';">${Math.round(slip.muTapMoney)}</td>`
    : `<td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; text-align: right;">${formatSlipMoney(slip.muTapMoney)}</td>`;

  const grandTotalCell = forExcel
    ? `<td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: right; mso-number-format:'#,##0;-#,##0;&quot;-&quot;';">${Math.round(slip.grandTotal)}</td>`
    : `<td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: right;">${formatSlipMoney(slip.grandTotal)}</td>`;

  return `
    <div style="${fontCss} width: 100%; background-color: #ffffff;">
      <table style="${fontCss} width: 100%; border-collapse: collapse; table-layout: fixed;">
        <colgroup>
          <col style="width: 21%;" />
          <col style="width: 17%;" />
          <col style="width: 20%;" />
          <col style="width: 15%;" />
          <col style="width: 27%;" />
        </colgroup>
        <thead>
          <tr>
            <th colspan="5" style="${fontCss} border: none; padding: 2px 4px; text-align: center; font-size: 15pt; font-weight: bold; background-color: #ffffff;">
              PHIẾU THANH TOÁN TIỀN MỦ NƯỚC
            </th>
          </tr>
          <tr>
            <th colspan="5" style="${fontCss} border: none; padding: 2px 4px; text-align: center; font-size: 11.5pt; font-weight: bold; background-color: #ffffff;">
              Từ ngày: ${slip.startDateVN} - ${slip.endDateVN}
            </th>
          </tr>
          <tr>
            <th colspan="5" style="${fontCss} border: none; padding: 2px 4px 10px 4px; text-align: center; font-size: 11.5pt; font-weight: bold; background-color: #ffffff;">
              KHÁCH HÀNG: ${escapeHtml(slip.customerName)}
            </th>
          </tr>
          <tr>
            <th style="${fontCss} ${cellBorder} padding: 7px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">Ngày</th>
            <th style="${fontCss} ${cellBorder} padding: 7px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">Số Ký</th>
            <th style="${fontCss} ${cellBorder} padding: 7px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">Hàm Lượng</th>
            <th style="${fontCss} ${cellBorder} padding: 7px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">Giá</th>
            <th style="${fontCss} ${cellBorder} padding: 7px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">Thành Tiền</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr>
            <td style="${fontCss} ${cellBorder} padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">Tổng</td>
            <td style="${fontCss} ${cellBorder} padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;">${formatSlipNumber(slip.totalDegreeWeight)}</td>
            <td style="${fontCss} ${cellBorder} padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;"></td>
            <td style="${fontCss} ${cellBorder} padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: center; background-color: #D9D9D9;"></td>
            <td style="${fontCss} ${cellBorder} padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: right; background-color: #D9D9D9;"></td>
          </tr>
          <tr>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; text-align: center;">MỦ TẠP</td>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; text-align: center;">${formatSlipNumber(slip.muTapWeight)}</td>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; text-align: center;"></td>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; text-align: center;">${slip.muTapUnitPriceText}</td>
            ${muTapAmountCell}
          </tr>
          <tr>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt;"></td>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt;"></td>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt;"></td>
            <td style="${fontCss} border: none; padding: 6px 8px; font-size: 11.5pt; font-weight: bold; text-align: center;">TỔNG</td>
            ${grandTotalCell}
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

async function exportPaymentSlipCanvasPdf(
  JsPdf: any,
  slip: PaymentSlipData,
  filename: string
): Promise<void> {
  const pdf = new JsPdf({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 1000;
  const pageHeight = 1414;
  const margin = 65;
  const tableWidth = pageWidth - margin * 2;
  const colWeights = [0.21, 0.17, 0.20, 0.15, 0.27];
  const widths = colWeights.map((w) => w * tableWidth);
  const headers = ['Ngày', 'Số Ký', 'Hàm Lượng', 'Giá', 'Thành Tiền'];
  const headerTop = 160;
  const headerHeight = 42;
  const rowHeight = 36;
  const rowsPerPage = Math.max(1, Math.floor((pageHeight - headerTop - headerHeight - 170) / rowHeight));

  for (let pageStart = 0; pageStart < slip.rows.length || pageStart === 0; pageStart += rowsPerPage) {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidth;
    canvas.height = pageHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ Canvas để tạo PDF');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageWidth, pageHeight);

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.font = `700 28px ${PAYMENT_SLIP_FONT}`;
    ctx.fillText('PHIẾU THANH TOÁN TIỀN MỦ NƯỚC', pageWidth / 2, 74);

    ctx.font = `700 20px ${PAYMENT_SLIP_FONT}`;
    ctx.fillText(`Từ ngày: ${slip.startDateVN} - ${slip.endDateVN}`, pageWidth / 2, 108);
    ctx.fillText(`KHÁCH HÀNG: ${slip.customerName}`, pageWidth / 2, 138);

    let x = margin;
    headers.forEach((header, idx) => {
      ctx.fillStyle = '#D9D9D9';
      ctx.fillRect(x, headerTop, widths[idx], headerHeight);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, headerTop, widths[idx], headerHeight);
      ctx.fillStyle = '#000000';
      ctx.font = `700 19px ${PAYMENT_SLIP_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(header, x + widths[idx] / 2, headerTop + 28);
      x += widths[idx];
    });

    const pageRows = slip.rows.slice(pageStart, pageStart + rowsPerPage);
    let y = headerTop + headerHeight;

    pageRows.forEach((row) => {
      const values = [
        row.dateStr,
        formatSlipNumber(row.weight),
        formatSlipNumber(row.degree),
        formatSlipNumber(row.price),
        formatSlipMoney(row.amount),
      ];
      x = margin;
      values.forEach((val, idx) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, widths[idx], rowHeight);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x, y, widths[idx], rowHeight);
        ctx.fillStyle = '#000000';
        ctx.font = `400 19px ${PAYMENT_SLIP_FONT}`;
        if (idx === 4) {
          ctx.textAlign = 'right';
          ctx.fillText(val, x + widths[idx] - 14, y + 25);
        } else {
          ctx.textAlign = 'center';
          ctx.fillText(val, x + widths[idx] / 2, y + 25);
        }
        x += widths[idx];
      });
      y += rowHeight;
    });

    const isLastPage = pageStart + rowsPerPage >= slip.rows.length;
    if (isLastPage) {
      // Tổng row inside bordered table
      const sumValues = ['Tổng', formatSlipNumber(slip.totalDegreeWeight), '', '', ''];
      x = margin;
      sumValues.forEach((val, idx) => {
        ctx.fillStyle = '#D9D9D9';
        ctx.fillRect(x, y, widths[idx], rowHeight);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, widths[idx], rowHeight);
        if (val) {
          ctx.fillStyle = '#000000';
          ctx.font = `700 19px ${PAYMENT_SLIP_FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText(val, x + widths[idx] / 2, y + 25);
        }
        x += widths[idx];
      });
      y += rowHeight;

      // MỦ TẠP borderless row
      const muTapVals = [
        'MỦ TẠP',
        formatSlipNumber(slip.muTapWeight),
        '',
        slip.muTapUnitPriceText,
        formatSlipMoney(slip.muTapMoney),
      ];
      x = margin;
      muTapVals.forEach((val, idx) => {
        if (val) {
          ctx.fillStyle = '#000000';
          ctx.font = `400 19px ${PAYMENT_SLIP_FONT}`;
          if (idx === 4) {
            ctx.textAlign = 'right';
            ctx.fillText(val, x + widths[idx] - 14, y + 27);
          } else {
            ctx.textAlign = 'center';
            ctx.fillText(val, x + widths[idx] / 2, y + 27);
          }
        }
        x += widths[idx];
      });
      y += rowHeight;

      // TỔNG borderless row
      ctx.fillStyle = '#000000';
      ctx.font = `700 19px ${PAYMENT_SLIP_FONT}`;
      ctx.textAlign = 'center';
      const col3X = margin + widths[0] + widths[1] + widths[2];
      ctx.fillText('TỔNG', col3X + widths[3] / 2, y + 27);
      const col4X = col3X + widths[3];
      ctx.textAlign = 'right';
      ctx.fillText(formatSlipMoney(slip.grandTotal), col4X + widths[4] - 14, y + 27);
    }

    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297);
    if (!isLastPage) pdf.addPage();
  }

  pdf.save(filename);
}

function safePdfAmount(value: number): string {
  return formatVND(value).replace(/đ/g, 'VND');
}

/**
 * Unicode-safe PDF fallback for browsers where html2canvas cannot render the
 * off-screen report (common on iOS Safari). Text is drawn by the browser's
 * Unicode Canvas font and then embedded as a PNG, so Vietnamese diacritics do
 * not depend on jsPDF's limited built-in Helvetica encoding.
 */
async function exportCanvasPdf(
  JsPdf: any,
  records: HarvestRecord[],
  settings: Settings,
  reportTitle: string,
  filename: string
): Promise<void> {
  const pdf = new JsPdf({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = 1400;
  const pageHeight = 990;
  const margin = 40;
  const tableTop = 142;
  const headerHeight = 38;
  const rowHeight = 29;
  const availableWidth = pageWidth - margin * 2;
  const columnWeights = [0.04, 0.08, 0.06, 0.06, 0.06, 0.11, 0.06, 0.11, 0.06, 0.11, 0.12, 0.13];
  const headers = ['STT', 'Ngày', 'Đợt', 'Kg độ', 'Độ', 'Tiền độ', 'Kg chén', 'Tiền chén', 'Kg tạp', 'Tiền tạp', 'Tổng ngày', 'Cộng dồn'];
  const rowsPerPage = Math.max(1, Math.floor((pageHeight - tableTop - 55 - headerHeight) / rowHeight));
  let runningTotal = 0;

  const drawCellText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, align: 'left' | 'center' | 'right', bold = false) => {
    ctx.font = `${bold ? '700' : '400'} 16px Arial, "Segoe UI", sans-serif`;
    ctx.fillStyle = '#111827';
    const padding = 8;
    const textX = align === 'center' ? x + width / 2 : align === 'right' ? x + width - padding : x + padding;
    ctx.textAlign = align;
    ctx.fillText(text, textX, y);
  };

  for (let pageStart = 0; pageStart < records.length || pageStart === 0; pageStart += rowsPerPage) {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidth;
    canvas.height = pageHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ Canvas để tạo PDF');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageWidth, pageHeight);
    ctx.fillStyle = '#047857';
    ctx.font = '700 25px Arial, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(reportTitle, margin, 42);
    ctx.fillStyle = '#374151';
    ctx.font = '400 15px Arial, "Segoe UI", sans-serif';
    ctx.fillText(`Chủ vườn: ${settings.ownerName || 'Phạm Duy Ngôn'} - ${settings.rubberFieldName || 'Lô cạo mủ'}`, margin, 70);
    ctx.fillText(`Số ngày cạo: ${records.length} | Tổng thu nhập: ${safePdfAmount(records.reduce((sum, record) => sum + record.dailyTotal, 0))}`, margin, 94);

    const widths = columnWeights.map((weight) => weight * availableWidth);
    let x = margin;
    headers.forEach((header, index) => {
      ctx.fillStyle = '#047857';
      ctx.fillRect(x, tableTop, widths[index], headerHeight);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(x, tableTop, widths[index], headerHeight);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 14px Arial, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(header, x + widths[index] / 2, tableTop + 25);
      x += widths[index];
    });

    const pageRecords = records.slice(pageStart, pageStart + rowsPerPage);
    pageRecords.forEach((record, rowIndex) => {
      runningTotal += record.dailyTotal;
      const cycle = getCycleInfo(record.date);
      const values = [
        String(pageStart + rowIndex + 1),
        formatDateVN(record.date),
        `Đợt ${cycle.cycleNum}`,
        record.degreeLatex.weight > 0 ? formatWeight(record.degreeLatex.weight) : '-',
        record.degreeLatex.degree > 0 ? formatDegree(record.degreeLatex.degree) : '-',
        record.degreeLatex.total > 0 ? safePdfAmount(record.degreeLatex.total) : '-',
        record.cupLatex.weight > 0 ? formatWeight(record.cupLatex.weight) : '-',
        record.cupLatex.total > 0 ? safePdfAmount(record.cupLatex.total) : '-',
        (record.scrapLatex?.weight || 0) > 0 ? formatWeight(record.scrapLatex?.weight || 0) : '-',
        (record.scrapLatex?.total || 0) > 0 ? safePdfAmount(record.scrapLatex?.total || 0) : '-',
        safePdfAmount(record.dailyTotal),
        safePdfAmount(runningTotal),
      ];
      const y = tableTop + headerHeight + rowIndex * rowHeight;
      x = margin;
      values.forEach((value, index) => {
        ctx.fillStyle = rowIndex % 2 === 0 ? '#ffffff' : '#f9fafb';
        ctx.fillRect(x, y, widths[index], rowHeight);
        ctx.strokeStyle = '#d1d5db';
        ctx.strokeRect(x, y, widths[index], rowHeight);
        const align = index === 0 || index === 1 || index === 2 ? 'center' : 'right';
        drawCellText(ctx, value, x, y + 20, widths[index], align, index === 10 || index === 11);
        x += widths[index];
      });
    });

    ctx.fillStyle = '#6b7280';
    ctx.font = '400 13px Arial, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Trang ${Math.floor(pageStart / rowsPerPage) + 1}`, pageWidth - margin, pageHeight - 22);
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 297, 210);
    if (pageStart + rowsPerPage < records.length) pdf.addPage();
  }

  pdf.save(filename);
}

/**
 * Export daily records list to Excel (.xlsx) file with full UTF-8 Vietnamese support,
 * clear formatted headers, summary metrics, custom column widths, and number formatting.
 */
export async function exportToExcel(records: HarvestRecord[], title: string = 'Bao_Cao_Mu_Cao_Su', settings?: Settings): Promise<void> {
  try {
    if (isPaymentSlipAccount()) {
      const slip = buildPaymentSlipData(records, settings);
      const slipBody = buildPaymentSlipBodyHtml(slip, true);
      const excelSlipHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
          <style>
            body { font-family: ${PAYMENT_SLIP_FONT}; color: #000000; }
            table, th, td { font-family: ${PAYMENT_SLIP_FONT}; color: #000000; }
          </style>
        </head>
        <body>
          ${slipBody}
        </body>
        </html>
      `;
      const blob = new Blob(['\uFEFF' + excelSlipHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const cleanTitle = title.replace(/[^a-zA-Z0-9_\u00C0-\u024F]/g, '_');
      link.href = url;
      link.download = `${cleanTitle}_${new Date().toISOString().slice(0, 10)}.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return;
    }

    const XLSX = await import('xlsx');
    const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));

    // Farm & Owner Information Metadata
    const ownerName = settings?.ownerName || 'Phạm Duy Ngôn';
    const gardenName = settings?.rubberFieldName || 'Vườn Cao Su Tây Ninh';
    const area = settings?.rubberArea ? ` - Diện tích: ${settings.rubberArea}` : '';
    const phone = settings?.ownerPhone ? ` | SĐT: ${settings.ownerPhone}` : '';
    const reportDateStr = formatDateVN(new Date().toISOString().slice(0, 10));

    // Summary Totals Calculation
    const totalDegreeWeight = sorted.reduce((s, r) => s + r.degreeLatex.weight, 0);
    const totalDegreeMoney = sorted.reduce((s, r) => s + r.degreeLatex.total, 0);
    const totalCupWeight = sorted.reduce((s, r) => s + r.cupLatex.weight, 0);
    const totalCupMoney = sorted.reduce((s, r) => s + r.cupLatex.total, 0);
    const totalScrapWeight = sorted.reduce((s, r) => s + (r.scrapLatex?.weight || 0), 0);
    const totalScrapMoney = sorted.reduce((s, r) => s + (r.scrapLatex?.total || 0), 0);
    const totalMoney = sorted.reduce((s, r) => s + r.dailyTotal, 0);

    const validDegrees = sorted.filter((r) => r.degreeLatex.degree > 0);
    const avgDegree = validDegrees.length > 0
      ? Math.round((validDegrees.reduce((s, r) => s + r.degreeLatex.degree, 0) / validDegrees.length) * 10) / 10
      : 0;

    // Total columns count in table II = 16 columns (A:P)
    const COL_SPAN = 16;

    // Generate styled HTML string for Excel export with centered main title spanning all columns
    let htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; }
          .main-title { font-size: 18px; font-weight: bold; color: #00875A; text-align: center; padding: 10px 0; }
          .sub-title { font-size: 12px; color: #333333; text-align: center; padding-bottom: 12px; }
          .section-title { font-size: 13px; font-weight: bold; color: #00875A; text-align: left; padding: 8px 0; }
          table { border-collapse: collapse; width: 100%; margin-top: 5px; }
          th { background-color: #00875A !important; color: #FFFFFF !important; font-weight: bold; border: 1px solid #005a3c; text-align: center; padding: 10px; font-size: 12px; }
          td { border: 1px solid #CCCCCC; padding: 8px; font-size: 11px; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .font-bold { font-weight: bold; }
          .sum-row { background-color: #E6F4EA; font-weight: bold; border-top: 2px solid #00875A; }
          .summary-card { background-color: #F3F4F6; border: 1px solid #D1D5DB; text-align: center; font-weight: bold; }
        </style>
      </head>
      <body>
        <table>
          <tr>
            <td colspan="${COL_SPAN}" class="main-title">
              BÁO CÁO THỐNG KÊ KINH DOANH MỦ CAO SU
            </td>
          </tr>
          <tr>
            <td colspan="${COL_SPAN}" class="sub-title">
              Chủ vườn: <b>${ownerName}</b>${phone} | Lô cạo: <b>${gardenName}</b>${area} | Ngày lập: <b>${reportDateStr}</b>
            </td>
          </tr>
          <tr>
            <td colspan="${COL_SPAN}" class="section-title">
              I. BẢNG TỔNG QUAN DOANH THU & NĂNG SUẤT
            </td>
          </tr>
        </table>

        <table>
          <thead>
            <tr>
              <th>Số Ngày Cạo</th>
              <th>Tổng Mủ Nước (Kg)</th>
              <th>Tiền Mủ Nước (đ)</th>
              <th>Tổng Mủ Chén (Kg)</th>
              <th>Tiền Mủ Chén (đ)</th>
              <th>Tổng Mủ Tạp (Kg)</th>
              <th>Tiền Mủ Tạp (đ)</th>
              <th>TỔNG THU NHẬP (đ)</th>
              <th>Độ TSC/DRC Trung Bình</th>
            </tr>
          </thead>
          <tbody>
            <tr class="summary-card">
              <td>${sorted.length} ngày</td>
              <td>${formatWeight(totalDegreeWeight)}</td>
              <td>${formatVND(totalDegreeMoney)}</td>
              <td>${formatWeight(totalCupWeight)}</td>
              <td>${formatVND(totalCupMoney)}</td>
              <td>${formatWeight(totalScrapWeight)}</td>
              <td>${formatVND(totalScrapMoney)}</td>
              <td style="color: #00875A; font-size: 13px;">${formatVND(totalMoney)}</td>
              <td>${formatDegree(avgDegree)}</td>
            </tr>
          </tbody>
        </table>

        <br/>
        <table>
          <tr>
            <td colspan="${COL_SPAN}" class="section-title">
              II. BÁO CÁO THỐNG KÊ CHI TIẾT NHẬT KÝ BÁN MỦ CAO SU (${COL_SPAN} CỘT CHI TIẾT)
            </td>
          </tr>
        </table>

        <table>
          <thead>
            <tr>
              <th style="width: 45px;">STT</th>
              <th style="width: 95px;">Ngày Cạo</th>
              <th style="width: 75px;">Giờ Cạo</th>
              <th style="width: 130px;">Chu Kỳ</th>
              <th style="width: 100px;">Kg Mủ Nước</th>
              <th style="width: 80px;">Độ TSC/DRC</th>
              <th style="width: 95px;">Giá Độ</th>
              <th style="width: 120px;">Tiền Mủ Nước</th>
              <th style="width: 100px;">Kg Mủ Chén</th>
              <th style="width: 95px;">Giá Chén</th>
              <th style="width: 120px;">Tiền Mủ Chén</th>
              <th style="width: 100px;">Kg Mủ Tạp</th>
              <th style="width: 95px;">Giá Tạp</th>
              <th style="width: 120px;">Tiền Mủ Tạp</th>
              <th style="width: 140px;">TỔNG TIỀN NGÀY</th>
              <th style="width: 140px;">Ghi Chú</th>
            </tr>
          </thead>
          <tbody>
    `;

    sorted.forEach((r, idx) => {
      const cycle = getCycleInfo(r.date, settings);
      const rowBg = idx % 2 === 0 ? '#FFFFFF' : '#F9FAFB';
      htmlContent += `
        <tr style="background-color: ${rowBg};">
          <td class="text-center">${idx + 1}</td>
          <td class="text-center font-bold">${formatDateVN(r.date)}</td>
          <td class="text-center">${r.time || '05:30'}</td>
          <td class="text-center">${cycle.cycleName}</td>
          <td class="text-right">${r.degreeLatex.weight > 0 ? formatWeight(r.degreeLatex.weight) : '-'}</td>
          <td class="text-right">${r.degreeLatex.degree > 0 ? formatDegree(r.degreeLatex.degree) : '-'}</td>
          <td class="text-right">${r.degreeLatex.pricePerDegree > 0 ? formatVND(r.degreeLatex.pricePerDegree) : '-'}</td>
          <td class="text-right font-bold" style="color: #047857;">${r.degreeLatex.total > 0 ? formatVND(r.degreeLatex.total) : '-'}</td>
          <td class="text-right">${r.cupLatex.weight > 0 ? formatWeight(r.cupLatex.weight) : '-'}</td>
          <td class="text-right">${r.cupLatex.pricePerKg > 0 ? formatVND(r.cupLatex.pricePerKg) : '-'}</td>
          <td class="text-right font-bold" style="color: #B45309;">${r.cupLatex.total > 0 ? formatVND(r.cupLatex.total) : '-'}</td>
          <td class="text-right">${(r.scrapLatex?.weight || 0) > 0 ? formatWeight(r.scrapLatex?.weight || 0) : '-'}</td>
          <td class="text-right">${(r.scrapLatex?.pricePerKg || 0) > 0 ? formatVND(r.scrapLatex?.pricePerKg || 0) : '-'}</td>
          <td class="text-right font-bold" style="color: #D97706;">${(r.scrapLatex?.total || 0) > 0 ? formatVND(r.scrapLatex?.total || 0) : '-'}</td>
          <td class="text-right font-bold" style="color: #00875A; font-size: 12px;">${formatVND(r.dailyTotal)}</td>
          <td>${r.note || ''}</td>
        </tr>
      `;
    });

    // Summary total row across all columns
    htmlContent += `
        <tr class="sum-row">
          <td class="text-center font-bold" colspan="4">TỔNG CỘNG (${sorted.length} ngày cạo)</td>
          <td class="text-right font-bold" style="color: #00875A;">${formatWeight(totalDegreeWeight)}</td>
          <td class="text-right font-bold">${formatDegree(avgDegree)}</td>
          <td class="text-center">-</td>
          <td class="text-right font-bold" style="color: #00875A;">${formatVND(totalDegreeMoney)}</td>
          <td class="text-right font-bold" style="color: #B45309;">${formatWeight(totalCupWeight)}</td>
          <td class="text-center">-</td>
          <td class="text-right font-bold" style="color: #B45309;">${formatVND(totalCupMoney)}</td>
          <td class="text-right font-bold" style="color: #D97706;">${formatWeight(totalScrapWeight)}</td>
          <td class="text-center">-</td>
          <td class="text-right font-bold" style="color: #D97706;">${formatVND(totalScrapMoney)}</td>
          <td class="text-right font-bold" style="color: #00875A; font-size: 13px;">${formatVND(totalMoney)}</td>
          <td class="text-center font-bold">Hoàn tất đối soát</td>
        </tr>
      </tbody>
      </table>
      
      <br/><br/>
      <table>
        <tr>
          <td colspan="4" style="border: none; text-align: center;"><b>Người Lập Báo Cáo</b><br/><br/><br/>(Ký, ghi rõ họ tên)</td>
          <td colspan="5" style="border: none; text-align: center;"><b>Chủ Vườn Cao Su</b><br/><br/><br/>${ownerName}</td>
          <td colspan="4" style="border: none; text-align: center;"><b>Đại Lý Thu Mua / Trạm Cân</b><br/><br/><br/>(Xác nhận số liệu)</td>
        </tr>
      </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\uFEFF' + htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanTitle = title.replace(/[^a-zA-Z0-9_\u00C0-\u024F]/g, '_');
    link.href = url;
    link.download = `${cleanTitle}_${new Date().toISOString().slice(0, 10)}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    console.error('Excel export error:', err);
    exportToCSVFallback(records, title);
  }
}

/**
 * Fallback CSV export with UTF-8 BOM so Excel opens Vietnamese characters cleanly
 */
export function exportToCSVFallback(records: HarvestRecord[], title: string = 'Bao_Cao_Mu_Cao_Su'): void {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  let csvContent = '\uFEFF'; // UTF-8 BOM
  csvContent += 'STT,Ngày cạo,Giờ cạo,Chu kỳ,Kg mủ độ,Độ DRC,Giá độ (đ),Tiền mủ độ (đ),Kg mủ chén,Giá chén (đ),Tiền mủ chén (đ),Kg mủ tạp,Giá tạp (đ),Tiền mủ tạp (đ),Tổng tiền ngày (đ),Ghi chú\n';

  sorted.forEach((r, idx) => {
    const cycle = getCycleInfo(r.date);
    csvContent += `"${idx + 1}","${formatDateVN(r.date)}","${r.time || ''}","${cycle.cycleName}","${r.degreeLatex.weight}","${r.degreeLatex.degree}","${r.degreeLatex.pricePerDegree}","${r.degreeLatex.total}","${r.cupLatex.weight}","${r.cupLatex.pricePerKg}","${r.cupLatex.total}","${r.scrapLatex?.weight || 0}","${r.scrapLatex?.pricePerKg || 0}","${r.scrapLatex?.total || 0}","${r.dailyTotal}","${(r.note || '').replace(/"/g, '""')}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${title}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function buildStandardReportBodyHtml(
  records: HarvestRecord[],
  settings: Settings,
  reportTitle: string
): string {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const totalDegreeWeight = sorted.reduce((s, r) => s + r.degreeLatex.weight, 0);
  const totalDegreeMoney = sorted.reduce((s, r) => s + r.degreeLatex.total, 0);
  const totalCupWeight = sorted.reduce((s, r) => s + r.cupLatex.weight, 0);
  const totalCupMoney = sorted.reduce((s, r) => s + r.cupLatex.total, 0);
  const totalScrapWeight = sorted.reduce((s, r) => s + (r.scrapLatex?.weight || 0), 0);
  const totalScrapMoney = sorted.reduce((s, r) => s + (r.scrapLatex?.total || 0), 0);
  const totalMoney = sorted.reduce((s, r) => s + r.dailyTotal, 0);

  let tableRowsHtml = '';
  let runningSum = 0;

  sorted.forEach((r, idx) => {
    runningSum += r.dailyTotal;
    const cycle = getCycleInfo(r.date, settings);
    tableRowsHtml += `
      <tr style="border-bottom: 1px solid #e5e7eb; background-color: ${idx % 2 === 0 ? '#ffffff' : '#f9fafb'}; page-break-inside: avoid; break-inside: avoid;">
        <td style="padding: 8px; font-size: 11px; text-align: center;">${idx + 1}</td>
        <td style="padding: 8px; font-size: 11px; font-weight: bold;">
          ${formatDateVN(r.date)}
          ${r.time ? `<div style="font-size: 9px; color: #b45309; font-weight: normal;">⏰ ${escapeHtml(r.time)}</div>` : ''}
        </td>
        <td style="padding: 8px; font-size: 11px;">Đợt ${cycle.cycleNum}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right;">${r.degreeLatex.weight > 0 ? formatWeight(r.degreeLatex.weight) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right;">${r.degreeLatex.degree > 0 ? formatDegree(r.degreeLatex.degree) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right; color: #047857; font-weight: bold;">${r.degreeLatex.total > 0 ? formatVND(r.degreeLatex.total) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right;">${r.cupLatex.weight > 0 ? formatWeight(r.cupLatex.weight) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right; color: #b45309; font-weight: bold;">${r.cupLatex.total > 0 ? formatVND(r.cupLatex.total) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right;">${(r.scrapLatex?.weight || 0) > 0 ? formatWeight(r.scrapLatex?.weight || 0) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right; color: #d97706; font-weight: bold;">${(r.scrapLatex?.total || 0) > 0 ? formatVND(r.scrapLatex?.total || 0) : '-'}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right; font-weight: bold; color: #065f46;">${formatVND(r.dailyTotal)}</td>
        <td style="padding: 8px; font-size: 11px; text-align: right; font-weight: bold; color: #92400e;">${formatVND(runningSum)}</td>
      </tr>
    `;
  });

  const ownerSafe = escapeHtml(settings.ownerName || 'Phạm Duy Ngôn');
  const fieldSafe = escapeHtml(settings.rubberFieldName || 'Lô cạo mủ');
  const titleSafe = escapeHtml(reportTitle);

  return `
    <div style="font-family: Arial, 'Segoe UI', Roboto, sans-serif; color: #111827; background-color: #ffffff;">
      <div style="border-bottom: 3px solid #047857; padding-bottom: 12px; margin-bottom: 16px;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 900; color: #047857; text-transform: uppercase;">
          ${titleSafe}
        </h1>
        <div style="margin-top: 6px; font-size: 12px; color: #374151; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
          <span><strong>Chủ vườn:</strong> ${ownerSafe} - ${fieldSafe}</span>
          <span><strong>Ngày xuất:</strong> ${formatDateVN(new Date().toISOString().slice(0, 10))}</span>
        </div>
      </div>

      <!-- Summary Metrics -->
      <div style="display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 90px; background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 8px; border-radius: 8px; text-align: center;">
          <div style="font-size: 9px; font-weight: bold; color: #065f46; text-transform: uppercase;">Số ngày cạo</div>
          <div style="font-size: 14px; font-weight: 900; color: #047857;">${sorted.length} ngày</div>
        </div>
        <div style="flex: 1; min-width: 95px; background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 8px; border-radius: 8px; text-align: center;">
          <div style="font-size: 9px; font-weight: bold; color: #065f46; text-transform: uppercase;">Mủ độ</div>
          <div style="font-size: 14px; font-weight: 900; color: #047857;">${formatWeight(totalDegreeWeight)}</div>
          <div style="font-size: 9px; color: #047857;">(${formatVND(totalDegreeMoney)})</div>
        </div>
        <div style="flex: 1; min-width: 95px; background-color: #fffbeb; border: 1px solid #fde68a; padding: 8px; border-radius: 8px; text-align: center;">
          <div style="font-size: 9px; font-weight: bold; color: #92400e; text-transform: uppercase;">Mủ chén</div>
          <div style="font-size: 14px; font-weight: 900; color: #b45309;">${formatWeight(totalCupWeight)}</div>
          <div style="font-size: 9px; color: #b45309;">(${formatVND(totalCupMoney)})</div>
        </div>
        <div style="flex: 1; min-width: 95px; background-color: #fff7ed; border: 1px solid #fed7aa; padding: 8px; border-radius: 8px; text-align: center;">
          <div style="font-size: 9px; font-weight: bold; color: #c2410c; text-transform: uppercase;">Mủ tạp</div>
          <div style="font-size: 14px; font-weight: 900; color: #ea580c;">${formatWeight(totalScrapWeight)}</div>
          <div style="font-size: 9px; color: #ea580c;">(${formatVND(totalScrapMoney)})</div>
        </div>
        <div style="flex: 1.2; min-width: 115px; background-color: #047857; color: #ffffff; padding: 8px; border-radius: 8px; text-align: center;">
          <div style="font-size: 9px; font-weight: bold; text-transform: uppercase; color: #fef3c7;">TỔNG THU NHẬP</div>
          <div style="font-size: 14px; font-weight: 900; color: #fde047;">${formatVND(totalMoney)}</div>
        </div>
      </div>

      <!-- Data Table -->
      <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
        <thead>
          <tr style="background-color: #047857; color: #ffffff; font-weight: bold; text-align: left;">
            <th style="padding: 6px; text-align: center;">STT</th>
            <th style="padding: 6px;">Ngày</th>
            <th style="padding: 6px;">Đợt</th>
            <th style="padding: 6px; text-align: right;">Kg độ</th>
            <th style="padding: 6px; text-align: right;">Độ</th>
            <th style="padding: 6px; text-align: right;">Tiền độ</th>
            <th style="padding: 6px; text-align: right;">Kg chén</th>
            <th style="padding: 6px; text-align: right;">Tiền chén</th>
            <th style="padding: 6px; text-align: right;">Kg tạp</th>
            <th style="padding: 6px; text-align: right;">Tiền tạp</th>
            <th style="padding: 6px; text-align: right;">Tổng ngày</th>
            <th style="padding: 6px; text-align: right;">Cộng dồn</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
        <tfoot>
          <tr style="background-color: #d1fae5; font-weight: bold; border-top: 2px solid #047857; page-break-inside: avoid; break-inside: avoid;">
            <td style="padding: 8px; text-align: center;" colspan="3">TỔNG CỘNG (${sorted.length} ngày)</td>
            <td style="padding: 8px; text-align: right; color: #047857;">${formatWeight(totalDegreeWeight)}</td>
            <td style="padding: 8px; text-align: right;">-</td>
            <td style="padding: 8px; text-align: right; color: #047857;">${formatVND(totalDegreeMoney)}</td>
            <td style="padding: 8px; text-align: right; color: #b45309;">${formatWeight(totalCupWeight)}</td>
            <td style="padding: 8px; text-align: right; color: #b45309;">${formatVND(totalCupMoney)}</td>
            <td style="padding: 8px; text-align: right; color: #ea580c;">${formatWeight(totalScrapWeight)}</td>
            <td style="padding: 8px; text-align: right; color: #ea580c;">${formatVND(totalScrapMoney)}</td>
            <td style="padding: 8px; text-align: right; color: #047857; font-size: 11px;">${formatVND(totalMoney)}</td>
            <td style="padding: 8px; text-align: right; color: #b45309; font-size: 11px;">${formatVND(totalMoney)}</td>
          </tr>
        </tfoot>
      </table>

      <div style="margin-top: 24px; text-align: right; font-size: 11px; color: #4b5563; page-break-inside: avoid; break-inside: avoid;">
        <em>Ký tên chủ vườn (${ownerSafe}): ______________________</em>
      </div>
    </div>
  `;
}

/**
 * Build live preview HTML matching the exact report template for the signed-in account.
 */
export function buildReportPreviewHtml(
  records: HarvestRecord[],
  settings: Settings,
  reportTitle: string = 'BÁO CÁO NHẬT KÝ CẠO MỦ CAO SU'
): { html: string; isPaymentSlip: boolean } {
  const usePaymentSlip = isPaymentSlipAccount();
  if (usePaymentSlip) {
    const slip = buildPaymentSlipData(records, settings);
    return {
      html: buildPaymentSlipBodyHtml(slip, false),
      isPaymentSlip: true,
    };
  }
  return {
    html: buildStandardReportBodyHtml(records, settings, reportTitle),
    isPaymentSlip: false,
  };
}

/**
 * Export records to PDF report with 100% flawless Vietnamese UTF-8 font support via HTML2Canvas
 */
export async function exportToPDF(
  records: HarvestRecord[], 
  settings: Settings, 
  reportTitle: string = 'BÁO CÁO NHẬT KÝ CẠO MỦ CAO SU'
): Promise<void> {
  const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ]);
  const usePaymentSlip = isPaymentSlipAccount();
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const slipData = usePaymentSlip ? buildPaymentSlipData(sorted, settings) : null;

  // Create temporary container styled cleanly off-screen for html2canvas
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = usePaymentSlip ? '720px' : '800px';
  container.style.backgroundColor = '#ffffff';
  container.style.color = usePaymentSlip ? '#000000' : '#111827';
  container.style.fontFamily = usePaymentSlip
    ? PAYMENT_SLIP_FONT
    : 'Arial, "Segoe UI", Roboto, sans-serif';
  container.style.padding = usePaymentSlip ? '36px 40px' : '30px';
  container.style.boxSizing = 'border-box';
  container.style.opacity = '1';
  container.style.visibility = 'visible';

  container.innerHTML = usePaymentSlip && slipData
    ? buildPaymentSlipBodyHtml(slipData, false)
    : buildStandardReportBodyHtml(sorted, settings, reportTitle);

  document.body.appendChild(container);

  try {
    const canvasWidth = usePaymentSlip ? 720 : 800;
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: 1000,
      width: canvasWidth,
      onclone: (clonedDoc) => {
        // Fix for Tailwind CSS v4 oklch color parsing error in html2canvas
        const styleElements = clonedDoc.querySelectorAll('style');
        styleElements.forEach((s) => {
          if (s.textContent) {
            s.textContent = s.textContent.replace(/oklch\([^)]+\)/g, '#047857');
          }
        });
      },
    });

    document.body.removeChild(container);

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    const cleanTitle = reportTitle.replace(/[^a-zA-Z0-9_\u00C0-\u024F]/g, '_');
    const filename = `${cleanTitle}_${new Date().toISOString().slice(0, 10)}.pdf`;

    // Try Blob URL download for maximum compatibility across sandboxed iFrames, mobile browsers & Zalo
    try {
      const blob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    } catch (e) {
      pdf.save(filename);
    }
  } catch (error) {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
    console.error('Lỗi khi tạo PDF:', error);
    try {
      const cleanTitle = reportTitle.replace(/[^a-zA-Z0-9_\u00C0-\u024F]/g, '_');
      const filename = `${cleanTitle}_${new Date().toISOString().slice(0, 10)}.pdf`;
      if (usePaymentSlip && slipData) {
        await exportPaymentSlipCanvasPdf(jsPDF, slipData, filename);
      } else {
        await exportCanvasPdf(jsPDF, sorted, settings, reportTitle, filename);
      }
    } catch (fallbackError) {
      console.error('Lỗi khi tạo PDF dự phòng:', fallbackError);
      throw fallbackError;
    }
  }
}

/**
 * Share revenue report via Web Share API or Copy Clipboard for Zalo
 */
export async function shareRevenueReport(
  records: HarvestRecord[], 
  settings: Settings, 
  title: string = 'BÁO CÁO MỦ CAO SU'
): Promise<{ success: boolean; method: 'native' | 'clipboard' }> {
  const shareText = formatZaloShareText(records, settings, title);

  if (navigator.share) {
    try {
      await navigator.share({
        title: title,
        text: shareText,
      });
      return { success: true, method: 'native' };
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Share API error:', err);
      }
    }
  }

  // Fallback to Clipboard Copy
  try {
    await navigator.clipboard.writeText(shareText);
    return { success: true, method: 'clipboard' };
  } catch (err) {
    console.error('Clipboard copy error:', err);
    return { success: false, method: 'clipboard' };
  }
}

/**
 * Export records to Microsoft Word (.doc) document with full UTF-8 Vietnamese support,
 * opening in Print Layout. Uses the Times New Roman payment slip template for
 * tayninhdoimoi@gmail.com and ngonpham8x@gmail.com.
 */
export async function exportToWord(
  records: HarvestRecord[],
  settings: Settings,
  reportTitle: string = 'BÁO CÁO NHẬT KÝ CẠO MỦ CAO SU'
): Promise<void> {
  const usePaymentSlip = isPaymentSlipAccount();
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const slipData = usePaymentSlip ? buildPaymentSlipData(sorted, settings) : null;
  const bodyHtml = usePaymentSlip && slipData
    ? buildPaymentSlipBodyHtml(slipData, false)
    : buildStandardReportBodyHtml(sorted, settings, reportTitle);

  const fontCss = usePaymentSlip
    ? PAYMENT_SLIP_FONT
    : "Arial, 'Segoe UI', Roboto, sans-serif";
  const pageSize = usePaymentSlip
    ? 'size: 210mm 297mm; margin: 18mm 18mm 18mm 18mm;'
    : 'size: 297mm 210mm; margin: 12mm 12mm 12mm 12mm;';
  const docTitle = usePaymentSlip ? 'PHIẾU THANH TOÁN TIỀN MỦ NƯỚC' : reportTitle;

  const wordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(docTitle)}</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page WordSection1 { ${pageSize} }
          div.WordSection1 { page: WordSection1; }
          body {
            font-family: ${fontCss};
            color: #000000;
            background: #ffffff;
            margin: 0;
            padding: 0;
          }
          table {
            border-collapse: collapse;
            mso-table-layout-alt: fixed;
            mso-yfti-tbllook: 1184;
          }
          th, td {
            font-family: ${fontCss};
          }
        </style>
      </head>
      <body>
        <div class="WordSection1">
          ${bodyHtml}
        </div>
      </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + wordHtml], { type: 'application/msword;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const cleanTitle = (usePaymentSlip ? 'Phieu_Thanh_Toan_Mu_Nuoc' : reportTitle)
    .replace(/[^a-zA-Z0-9_\u00C0-\u024F]/g, '_');
  link.href = url;
  link.download = `${cleanTitle}_${new Date().toISOString().slice(0, 10)}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Trigger native browser window printing (renders Times New Roman payment slip for authorized accounts)
 */
export function triggerPrint(records?: HarvestRecord[], settings?: Settings): void {
  if (records && isPaymentSlipAccount()) {
    const slip = buildPaymentSlipData(records, settings);
    const bodyHtml = buildPaymentSlipBodyHtml(slip, false);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <!doctype html>
        <html lang="vi">
          <head>
            <meta charset="UTF-8" />
            <title>PHIẾU THANH TOÁN TIỀN MỦ NƯỚC</title>
            <style>
              @page { size: A4 portrait; margin: 15mm; }
              body { margin: 0; padding: 0; background: #ffffff; font-family: ${PAYMENT_SLIP_FONT}; color: #000000; }
            </style>
          </head>
          <body>${bodyHtml}</body>
        </html>
      `);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1500);
      }, 250);
      return;
    }
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }

  window.print();
}

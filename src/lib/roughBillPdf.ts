import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RoughBillItem, Settings } from '@/types/invoice';

interface RoughBillData {
  billNumber: string;
  date: string;
  customerName: string;
  customerAddress?: string;
  items: RoughBillItem[];
  totalAmount: number;
  amountInWords: string;
}

function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

function formatDateDDMMYYYY(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return dateStr;
}

export async function previewRoughBillPDF(bill: RoughBillData, settings: Settings): Promise<void> {
  const doc = buildRoughBillDoc(bill, settings);
  const blobUrl = doc.output('bloburl');
  window.open(blobUrl as unknown as string, '_blank');
}

export async function generateRoughBillPDF(bill: RoughBillData, settings: Settings): Promise<void> {
  const doc = buildRoughBillDoc(bill, settings);
  doc.save(`${bill.billNumber}.pdf`);
}

function buildRoughBillDoc(bill: RoughBillData, settings: Settings): jsPDF {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  const primaryColor: [number, number, number] = [41, 98, 255];
  const darkText: [number, number, number] = [30, 30, 30];
  const grayText: [number, number, number] = [100, 100, 100];
  const lightBorder: [number, number, number] = [220, 220, 220];
  const headerBg: [number, number, number] = [248, 250, 252];

  let y = margin;

  // ============ HEADER ============
  // Logo
  if (settings.companyLogo) {
    try { doc.addImage(settings.companyLogo, 'PNG', margin, y, 28, 28); } catch {}
  }

  const companyX = pageWidth - margin;

  // Badge - says "INVOICE" not "Rough Bill"
  doc.setFillColor(...primaryColor);
  const badgeWidth = 30;
  doc.roundedRect(companyX - badgeWidth, y, badgeWidth, 7, 1, 1, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE', companyX - badgeWidth / 2, y + 5, { align: 'center' });

  // Company name
  doc.setTextColor(...darkText);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.companyName || 'ABC Solutions Pvt. Ltd.', companyX, y + 14, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text(settings.companyAddress, companyX, y + 19, { align: 'right' });
  doc.text(`Ph: ${settings.companyPhone}`, companyX, y + 24, { align: 'right' });

  y += 32 + 5;

  // Separator
  doc.setDrawColor(...lightBorder);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // ============ INVOICE DETAILS ROW ============
  doc.setFontSize(9);
  doc.setTextColor(...darkText);
  doc.setFont('helvetica', 'normal');
  doc.text('Invoice No:', margin, y);
  doc.setFont('helvetica', 'bold');
  doc.text(bill.billNumber, margin + 22, y);

  doc.setFont('helvetica', 'normal');
  doc.text('Date:', margin + 60, y);
  doc.setFont('helvetica', 'bold');
  doc.text(formatDateDDMMYYYY(bill.date), margin + 72, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.text('Customer:', margin, y);
  doc.setFont('helvetica', 'bold');
  doc.text(bill.customerName, margin + 22, y);

  if (bill.customerAddress) {
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...grayText);
    doc.setFontSize(8);
    const addressLines = doc.splitTextToSize(bill.customerAddress, 120);
    doc.text(addressLines, margin + 22, y);
    y += addressLines.length * 4;
    doc.setTextColor(...darkText);
    doc.setFontSize(9);
  }

  y += 8;

  // ============ ITEMS TABLE ============
  const tableData = bill.items.map((item, index) => [
    (index + 1).toString(),
    item.productName,
    item.quantity.toString(),
    item.unit,
    formatNumber(item.price),
    formatNumber(item.amount),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Description', 'Qty', 'Unit', 'Rate', 'Amount']],
    body: tableData,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: 3, textColor: darkText, lineColor: lightBorder, lineWidth: 0.1 },
    headStyles: { fillColor: headerBg, textColor: darkText, fontStyle: 'bold', halign: 'center', lineWidth: 0.3, lineColor: lightBorder },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 70 },
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'center', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 30 },
      5: { halign: 'right', cellWidth: 30 },
    },
    margin: { left: margin, right: margin },
    tableWidth: contentWidth,
  });

  y = (doc as any).lastAutoTable.finalY + 5;

  // ============ SUBTOTAL ============
  doc.setDrawColor(...lightBorder);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text('Subtotal:', pageWidth - margin - 55, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkText);
  doc.text(formatNumber(bill.totalAmount), pageWidth - margin, y, { align: 'right' });
  y += 8;

  // Grand Total Box
  doc.setFillColor(...primaryColor);
  doc.roundedRect(pageWidth - margin - 80, y - 2, 80, 10, 2, 2, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('GRAND TOTAL:', pageWidth - margin - 75, y + 4);
  doc.text(formatNumber(bill.totalAmount), pageWidth - margin - 3, y + 4, { align: 'right' });
  y += 14;

  // Amount in Words
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(...grayText);
  doc.text(`Amount in Words: ${bill.amountInWords}`, margin, y);
  y += 10;

  // ============ BANK DETAILS ============
  doc.setDrawColor(...lightBorder);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('BANK DETAILS', margin, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkText);
  doc.setFontSize(8);
  doc.text(`Bank: ${settings.bankName}`, margin, y);
  doc.text(`A/C No: ${settings.bankAccountNumber}`, margin + 70, y);
  doc.text(`IFSC: ${settings.bankIfsc}`, margin + 130, y);
  y += 10;

  // ============ TERMS & SIGNATURE ============
  doc.setDrawColor(...lightBorder);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  // Terms (left)
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...grayText);
  doc.text('Terms & Conditions:', margin, y);
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.text('1. These Prices are X-Factory Prices.', margin, y);
  y += 3.5;
  doc.text('2. Subject to Faridabad Jurisdiction only.', margin, y);
  y += 3.5;
  doc.text('E. & O.E.', margin, y);

  // Signature (right)
  const sigX = pageWidth - margin - 50;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkText);
  doc.setFontSize(8);
  doc.text('For ABC Solutions Pvt. Ltd.', sigX, y - 8);

  doc.setDrawColor(...lightBorder);
  doc.line(sigX, y + 8, sigX + 50, y + 8);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text('Authorized Signatory', sigX + 10, y + 12);

  // Computer Generated Invoice footer
  y += 20;
  doc.setDrawColor(...lightBorder);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(150, 150, 150);
  doc.text('This is a computer generated invoice', pageWidth / 2, y, { align: 'center' });

  return doc;
}

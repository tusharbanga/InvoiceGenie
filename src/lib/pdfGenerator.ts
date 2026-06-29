import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice, Settings } from '@/types/invoice';

interface TaxGroup {
  hsnSac: string;
  taxPercent: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
}

function groupTaxesByHsnAndRate(invoice: Invoice, isIGST: boolean): TaxGroup[] {
  const groups: Map<string, TaxGroup> = new Map();
  
  invoice.items.forEach(item => {
    const key = `${item.hsnSac}-${item.taxPercent}`;
    const existing = groups.get(key);
    
    const taxableAmount = item.amount;
    const taxAmount = taxableAmount * (item.taxPercent / 100);
    
    if (existing) {
      existing.taxableAmount += taxableAmount;
      if (isIGST) {
        existing.igst += taxAmount;
      } else {
        existing.cgst += taxAmount / 2;
        existing.sgst += taxAmount / 2;
      }
    } else {
      groups.set(key, {
        hsnSac: item.hsnSac,
        taxPercent: item.taxPercent,
        taxableAmount: taxableAmount,
        cgst: isIGST ? 0 : taxAmount / 2,
        sgst: isIGST ? 0 : taxAmount / 2,
        igst: isIGST ? taxAmount : 0,
      });
    }
  });
  
  return Array.from(groups.values());
}

function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  }).format(amount);
}

function formatDateDDMMYYYY(dateStr: string): string {
  // Handle YYYY-MM-DD format
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

export async function generateInvoicePDF(invoice: Invoice, settings: Settings, logoBase64?: string): Promise<void> {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - (margin * 2);
  
  // Colors
  const primaryColor: [number, number, number] = [41, 98, 255];
  const darkText: [number, number, number] = [30, 30, 30];
  const grayText: [number, number, number] = [100, 100, 100];
  const lightBorder: [number, number, number] = [220, 220, 220];
  const headerBg: [number, number, number] = [248, 250, 252];
  
  let y = margin;

  // ============ HEADER SECTION ============
  const headerHeight = 32;
  
  // Logo (left side)
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, y, 28, 28);
    } catch (e) {
      // Logo failed, continue
    }
  }

  // Company Info (right side)
  const companyX = pageWidth - margin;
  
  // Invoice Type Badge
  doc.setFillColor(...primaryColor);
  const invoiceTypeText = invoice.invoiceType === 'proforma' ? 'PROFORMA INVOICE' : 'TAX INVOICE';
  const badgeWidth = 45;
  doc.roundedRect(companyX - badgeWidth, y, badgeWidth, 7, 1, 1, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(invoiceTypeText, companyX - badgeWidth / 2, y + 5, { align: 'center' });

  // Company Name
  doc.setTextColor(...darkText);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('ABC Solutions Pvt. Ltd.', companyX, y + 14, { align: 'right' });

  // Company Details
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text(settings.companyAddress, companyX, y + 19, { align: 'right' });
  doc.text(`GSTIN: ${settings.companyGstin}  |  Ph: ${settings.companyPhone}`, companyX, y + 24, { align: 'right' });

  y += headerHeight + 5;

  // Separator line
  doc.setDrawColor(...lightBorder);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // ============ INVOICE DETAILS ROW ============
  doc.setFontSize(9);
  doc.setTextColor(...darkText);
  
  // Invoice Number
  doc.setFont('helvetica', 'normal');
  doc.text('Invoice No:', margin, y);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.invoiceNumber, margin + 22, y);
  
  // Date (DD-MM-YYYY format)
  doc.setFont('helvetica', 'normal');
  doc.text('Date:', margin + 60, y);
  doc.setFont('helvetica', 'bold');
  doc.text(formatDateDDMMYYYY(invoice.date), margin + 72, y);
  
  // Place of Supply
  doc.setFont('helvetica', 'normal');
  doc.text('Place of Supply:', pageWidth - margin - 60, y);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.placeOfSupply, pageWidth - margin, y, { align: 'right' });

  y += 8;

  // ============ BILL TO / SHIP TO SECTION ============
  const addressWidth = (contentWidth - 10) / 2;
  const addressStartY = y;
  const addressBoxHeight = 45; // Increased height for longer content
  
  // Bill To Box
  doc.setFillColor(...headerBg);
  doc.setDrawColor(...lightBorder);
  doc.roundedRect(margin, y, addressWidth, addressBoxHeight, 2, 2, 'FD');
  
  // Ship To Box
  doc.roundedRect(margin + addressWidth + 10, y, addressWidth, addressBoxHeight, 2, 2, 'FD');

  // Bill To Header
  doc.setFillColor(...primaryColor);
  doc.roundedRect(margin + 3, y + 2, 22, 5, 1, 1, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('Billed To', margin + 14, y + 5.5, { align: 'center' });

  // Ship To Header
  doc.setFillColor(...primaryColor);
  doc.roundedRect(margin + addressWidth + 13, y + 2, 26, 5, 1, 1, 'F');
  doc.setTextColor(255, 255, 255);
  doc.text('Shipped To', margin + addressWidth + 26, y + 5.5, { align: 'center' });

  // Bill To Content
  const billToX = margin + 5;
  let billY = y + 12;
  
  // Customer Name (bold, larger)
  doc.setTextColor(...darkText);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  const customerNameLines = doc.splitTextToSize(invoice.customerName || '', addressWidth - 10);
  doc.text(customerNameLines.slice(0, 2), billToX, billY);
  billY += customerNameLines.slice(0, 2).length * 4;
  
  // Address (normal, smaller)
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  const billedToLines = doc.splitTextToSize(invoice.billedTo, addressWidth - 10);
  doc.text(billedToLines.slice(0, 3), billToX, billY);
  billY += billedToLines.slice(0, 3).length * 3.5;
  
  if (invoice.customerPan) {
    doc.text(`PAN: ${invoice.customerPan}`, billToX, billY + 2);
    billY += 3.5;
  }
  if (invoice.customerGstin) {
    doc.text(`GSTIN: ${invoice.customerGstin}`, billToX, billY + 2);
    billY += 3.5;
  }
  doc.text(`State: ${invoice.customerState}`, billToX, billY + 2);

  // Ship To Content
  const shipToX = margin + addressWidth + 15;
  let shipY = y + 12;
  
  // Customer Name (bold, larger)
  doc.setTextColor(...darkText);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(customerNameLines.slice(0, 2), shipToX, shipY);
  shipY += customerNameLines.slice(0, 2).length * 4;
  
  // Use shippedTo, fallback to billedTo if empty
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  const shippedToAddress = invoice.shippedTo || invoice.billedTo;
  const shippedToLines = doc.splitTextToSize(shippedToAddress, addressWidth - 10);
  doc.text(shippedToLines.slice(0, 3), shipToX, shipY);
  shipY += shippedToLines.slice(0, 3).length * 3.5;
  
  if (invoice.customerPan) {
    doc.text(`PAN: ${invoice.customerPan}`, shipToX, shipY + 2);
    shipY += 3.5;
  }
  if (invoice.customerGstin) {
    doc.text(`GSTIN: ${invoice.customerGstin}`, shipToX, shipY + 2);
    shipY += 3.5;
  }
  doc.text(`State: ${invoice.customerState}`, shipToX, shipY + 2);

  y = addressStartY + addressBoxHeight + 4;

  // ============ ITEMS TABLE ============
  const isIGST = invoice.igst > 0;
  
  const tableData = invoice.items.map((item, index) => [
    (index + 1).toString(),
    item.productName,
    item.hsnSac,
    item.quantity.toString(),
    item.unit,
    formatNumber(item.price),
    `${item.taxPercent}%`,
    formatNumber(item.amount)
  ]);

  autoTable(doc, {
    startY: y,
    head: [['#', 'Description', 'HSN/SAC', 'Qty', 'Unit', 'Price', 'GST %', 'Amount']],
    body: tableData,
    theme: 'plain',
    styles: {
      fontSize: 8,
      cellPadding: 3,
      textColor: darkText,
      lineColor: lightBorder,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: headerBg,
      textColor: darkText,
      fontStyle: 'bold',
      halign: 'center',
      lineWidth: 0.3,
      lineColor: lightBorder,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 55 },
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'center', cellWidth: 15 },
      4: { halign: 'center', cellWidth: 15 },
      5: { halign: 'right', cellWidth: 28 },
      6: { halign: 'center', cellWidth: 18 },
      7: { halign: 'right', cellWidth: 28 },
    },
    margin: { left: margin, right: margin },
    tableWidth: contentWidth,
  });

  y = (doc as any).lastAutoTable.finalY + 5;

  // ============ SUBTOTAL ROW ============
  doc.setDrawColor(...lightBorder);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text('Subtotal:', pageWidth - margin - 55, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkText);
  doc.text(formatNumber(invoice.taxableAmount), pageWidth - margin, y, { align: 'right' });
  y += 6;

  // ============ TAX SUMMARY TABLE ============
  const taxGroups = groupTaxesByHsnAndRate(invoice, isIGST);
  
  let taxTableHeaders: string[];
  let taxTableData: string[][];
  
  if (isIGST) {
    taxTableHeaders = ['HSN/SAC', 'Taxable Amt', 'IGST %', 'IGST Amt'];
    taxTableData = taxGroups.map(group => [
      group.hsnSac,
      formatNumber(group.taxableAmount),
      `${group.taxPercent}%`,
      formatNumber(group.igst)
    ]);
  } else {
    taxTableHeaders = ['HSN/SAC', 'Taxable Amt', 'CGST %', 'CGST Amt', 'SGST %', 'SGST Amt'];
    taxTableData = taxGroups.map(group => [
      group.hsnSac,
      formatNumber(group.taxableAmount),
      `${group.taxPercent / 2}%`,
      formatNumber(group.cgst),
      `${group.taxPercent / 2}%`,
      formatNumber(group.sgst)
    ]);
  }

  autoTable(doc, {
    startY: y,
    head: [taxTableHeaders],
    body: taxTableData,
    theme: 'plain',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: darkText,
      lineColor: lightBorder,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [240, 245, 255],
      textColor: primaryColor,
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: isIGST ? {
      0: { halign: 'center' },
      1: { halign: 'right' },
      2: { halign: 'center' },
      3: { halign: 'right' },
    } : {
      0: { halign: 'center' },
      1: { halign: 'right' },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'center' },
      5: { halign: 'right' },
    },
    margin: { left: margin, right: margin },
    tableWidth: contentWidth,
  });

  y = (doc as any).lastAutoTable.finalY + 5;

  // ============ TOTAL TAX & GRAND TOTAL ============
  const totalTax = isIGST ? invoice.igst : (invoice.cgst + invoice.sgst);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text('Total Tax:', pageWidth - margin - 55, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkText);
  doc.text(formatNumber(totalTax), pageWidth - margin, y, { align: 'right' });
  y += 8;

  // Grand Total Box
  doc.setFillColor(...primaryColor);
  doc.roundedRect(pageWidth - margin - 80, y - 2, 80, 10, 2, 2, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('GRAND TOTAL:', pageWidth - margin - 75, y + 4);
  doc.text(formatNumber(invoice.totalAmount), pageWidth - margin - 3, y + 4, { align: 'right' });
  y += 14;

  // Amount in Words
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(...grayText);
  doc.text(`Amount in Words: ${invoice.amountInWords}`, margin, y);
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
  doc.text('ABC Solutions Pvt. Ltd.', sigX, y - 8);
  
  // Signature line
  doc.setDrawColor(...lightBorder);
  doc.line(sigX, y + 8, sigX + 50, y + 8);
  
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayText);
  doc.text('Authorized Signatory', sigX + 10, y + 12);

  // Computer Generated Invoice
  y += 20;
  doc.setDrawColor(...lightBorder);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(150, 150, 150);
  doc.text('This is a computer generated invoice', pageWidth / 2, y, { align: 'center' });

  // Save the PDF
  const fileName = `${invoice.invoiceNumber}.pdf`;
  doc.save(fileName);
}

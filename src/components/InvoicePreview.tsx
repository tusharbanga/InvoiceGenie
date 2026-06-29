import { useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, X } from 'lucide-react';
import { Invoice, Settings } from '@/types/invoice';

interface InvoicePreviewProps {
  open: boolean;
  onClose: () => void;
  invoice: Invoice;
  settings: Settings;
  logoBase64?: string;
  onDownload: () => void;
}

function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  }).format(amount);
}

function formatDateDDMMYYYY(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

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

export function InvoicePreview({ open, onClose, invoice, settings, logoBase64, onDownload }: InvoicePreviewProps) {
  const isIGST = invoice.igst > 0;
  const taxGroups = groupTaxesByHsnAndRate(invoice, isIGST);
  const totalTax = isIGST ? invoice.igst : (invoice.cgst + invoice.sgst);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="sticky top-0 bg-background z-10 p-4 border-b flex flex-row items-center justify-between">
          <DialogTitle>Invoice Preview</DialogTitle>
          <div className="flex gap-2">
            <Button onClick={onDownload} className="gap-2">
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
          </div>
        </DialogHeader>
        
        {/* Preview Content - A4 style */}
        <div className="bg-white text-black p-8 mx-4 mb-4 shadow-lg" style={{ fontFamily: 'Inter, sans-serif' }}>
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            {/* Logo */}
            <div className="w-24 h-24 flex items-center justify-center">
              {logoBase64 ? (
                <img src={logoBase64} alt="Company Logo" className="max-w-full max-h-full object-contain" />
              ) : (
                <div className="w-20 h-20 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">IMS</span>
                </div>
              )}
            </div>

            {/* Company Info */}
            <div className="text-right">
              <div className="inline-block bg-blue-600 text-white px-4 py-1 rounded text-sm font-bold mb-2">
                {invoice.invoiceType === 'proforma' ? 'PROFORMA INVOICE' : 'TAX INVOICE'}
              </div>
              <h2 className="text-xl font-bold text-gray-800">ABC Solutions Pvt. Ltd.</h2>
              <p className="text-xs text-gray-500">{settings.companyAddress}</p>
              <p className="text-xs text-gray-500">GSTIN: {settings.companyGstin} | Ph: {settings.companyPhone}</p>
            </div>
          </div>

          {/* Separator */}
          <div className="border-b border-gray-200 mb-4"></div>

          {/* Invoice Details Row */}
          <div className="flex justify-between text-sm mb-4">
            <div>
              <span className="text-gray-500">Invoice No: </span>
              <span className="font-bold">{invoice.invoiceNumber}</span>
            </div>
            <div>
              <span className="text-gray-500">Date: </span>
              <span className="font-bold">{formatDateDDMMYYYY(invoice.date)}</span>
            </div>
            <div>
              <span className="text-gray-500">Place of Supply: </span>
              <span className="font-bold">{invoice.placeOfSupply}</span>
            </div>
          </div>

          {/* Bill To / Ship To */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="inline-block bg-blue-600 text-white px-2 py-0.5 rounded text-xs font-bold mb-2">
                Billed To
              </div>
              <p className="font-bold text-sm break-words">{invoice.customerName}</p>
              <p className="text-xs text-gray-600 break-words">{invoice.billedTo}</p>
              {invoice.customerPan && <p className="text-xs text-gray-500">PAN: {invoice.customerPan}</p>}
              {invoice.customerGstin && <p className="text-xs text-gray-500">GSTIN: {invoice.customerGstin}</p>}
              <p className="text-xs text-gray-500">State: {invoice.customerState}</p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="inline-block bg-blue-600 text-white px-2 py-0.5 rounded text-xs font-bold mb-2">
                Shipped To
              </div>
              <p className="font-bold text-sm break-words">{invoice.customerName}</p>
              <p className="text-xs text-gray-600 break-words">{invoice.shippedTo || invoice.billedTo}</p>
              {invoice.customerPan && <p className="text-xs text-gray-500">PAN: {invoice.customerPan}</p>}
              {invoice.customerGstin && <p className="text-xs text-gray-500">GSTIN: {invoice.customerGstin}</p>}
              <p className="text-xs text-gray-500">State: {invoice.customerState}</p>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-sm border-collapse mb-4">
            <thead>
              <tr className="bg-gray-50">
                <th className="border border-gray-200 p-2 text-center">#</th>
                <th className="border border-gray-200 p-2 text-left">Description</th>
                <th className="border border-gray-200 p-2 text-center">HSN/SAC</th>
                <th className="border border-gray-200 p-2 text-center">Qty</th>
                <th className="border border-gray-200 p-2 text-center">Unit</th>
                <th className="border border-gray-200 p-2 text-right">Price</th>
                <th className="border border-gray-200 p-2 text-center">GST %</th>
                <th className="border border-gray-200 p-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index}>
                  <td className="border border-gray-200 p-2 text-center">{index + 1}</td>
                  <td className="border border-gray-200 p-2">{item.productName}</td>
                  <td className="border border-gray-200 p-2 text-center">{item.hsnSac}</td>
                  <td className="border border-gray-200 p-2 text-center">{item.quantity}</td>
                  <td className="border border-gray-200 p-2 text-center">{item.unit}</td>
                  <td className="border border-gray-200 p-2 text-right">{formatNumber(item.price)}</td>
                  <td className="border border-gray-200 p-2 text-center">{item.taxPercent}%</td>
                  <td className="border border-gray-200 p-2 text-right">{formatNumber(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Subtotal */}
          <div className="flex justify-end mb-4">
            <div className="text-sm">
              <span className="text-gray-500">Subtotal: </span>
              <span className="font-bold">{formatNumber(invoice.taxableAmount)}</span>
            </div>
          </div>

          {/* Tax Summary Table */}
          <table className="w-full text-xs border-collapse mb-4">
            <thead>
              <tr className="bg-blue-50">
                <th className="border border-gray-200 p-2 text-center text-blue-600">HSN/SAC</th>
                <th className="border border-gray-200 p-2 text-right text-blue-600">Taxable Amt</th>
                {isIGST ? (
                  <>
                    <th className="border border-gray-200 p-2 text-center text-blue-600">IGST %</th>
                    <th className="border border-gray-200 p-2 text-right text-blue-600">IGST Amt</th>
                  </>
                ) : (
                  <>
                    <th className="border border-gray-200 p-2 text-center text-blue-600">CGST %</th>
                    <th className="border border-gray-200 p-2 text-right text-blue-600">CGST Amt</th>
                    <th className="border border-gray-200 p-2 text-center text-blue-600">SGST %</th>
                    <th className="border border-gray-200 p-2 text-right text-blue-600">SGST Amt</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {taxGroups.map((group, index) => (
                <tr key={index}>
                  <td className="border border-gray-200 p-2 text-center">{group.hsnSac}</td>
                  <td className="border border-gray-200 p-2 text-right">{formatNumber(group.taxableAmount)}</td>
                  {isIGST ? (
                    <>
                      <td className="border border-gray-200 p-2 text-center">{group.taxPercent}%</td>
                      <td className="border border-gray-200 p-2 text-right">{formatNumber(group.igst)}</td>
                    </>
                  ) : (
                    <>
                      <td className="border border-gray-200 p-2 text-center">{group.taxPercent / 2}%</td>
                      <td className="border border-gray-200 p-2 text-right">{formatNumber(group.cgst)}</td>
                      <td className="border border-gray-200 p-2 text-center">{group.taxPercent / 2}%</td>
                      <td className="border border-gray-200 p-2 text-right">{formatNumber(group.sgst)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Total Tax & Grand Total */}
          <div className="flex justify-end mb-2">
            <div className="text-sm">
              <span className="text-gray-500">Total Tax: </span>
              <span className="font-bold">{formatNumber(totalTax)}</span>
            </div>
          </div>
          <div className="flex justify-end mb-4">
            <div className="bg-blue-600 text-white px-4 py-2 rounded font-bold">
              GRAND TOTAL: {formatNumber(invoice.totalAmount)}
            </div>
          </div>

          {/* Amount in Words */}
          <p className="text-xs italic text-gray-500 mb-4">
            Amount in Words: {invoice.amountInWords}
          </p>

          {/* Bank Details */}
          <div className="border-t border-gray-200 pt-4 mb-4">
            <p className="text-xs font-bold text-blue-600 mb-1">BANK DETAILS</p>
            <p className="text-xs text-gray-600">
              Bank: {settings.bankName} | A/C No: {settings.bankAccountNumber} | IFSC: {settings.bankIfsc}
            </p>
          </div>

          {/* Terms & Signature */}
          <div className="border-t border-gray-200 pt-4 flex justify-between">
            <div className="text-xs text-gray-500">
              <p className="font-bold mb-1">Terms & Conditions:</p>
              <p>1. These Prices are X-Factory Prices.</p>
              <p>2. Subject to Faridabad Jurisdiction only.</p>
              <p className="mt-2">E. & O.E.</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-gray-800 mb-8">For ABC Solutions Pvt. Ltd.</p>
              <div className="border-t border-gray-300 inline-block px-4">
                <p className="text-xs text-gray-500 mt-1">Authorized Signatory</p>
              </div>
            </div>
          </div>

          {/* Computer Generated Bill */}
          <div className="text-center mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 italic">This is a computer generated invoice</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

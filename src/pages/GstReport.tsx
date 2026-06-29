import { useState, useEffect, useMemo } from 'react';
import { Layout } from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FileSpreadsheet, Download, Building2, Users } from 'lucide-react';
import { Invoice } from '@/types/invoice';
import { getInvoices } from '@/lib/invoiceService';
import { toast } from 'sonner';

interface B2BRow {
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  customerGstin: string;
  state: string;
  gstPercent: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalValue: number;
}

interface B2CSummary {
  state: string;
  gstPercent: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalValue: number;
}

// Format date to DD-MM-YYYY
function formatDateDDMMYYYY(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

// Get month options for the last 24 months
function getMonthOptions(): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  
  for (let i = 0; i < 24; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const label = date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    options.push({ value, label });
  }
  
  return options;
}

// Format number to Indian format
function formatIndian(num: number): string {
  return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function GstReport() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const monthOptions = useMemo(() => getMonthOptions(), []);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const data = await getInvoices();
      setInvoices(data);
    } catch (error) {
      console.error('Failed to load invoices:', error);
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  // Filter invoices by selected month
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (!inv.date) return false;
      const invDate = inv.date.substring(0, 7); // YYYY-MM
      return invDate === selectedMonth;
    });
  }, [invoices, selectedMonth]);

  // Process B2B data (customers with GSTIN)
  const b2bData = useMemo((): B2BRow[] => {
    const rows: B2BRow[] = [];

    filteredInvoices.forEach((inv) => {
      // B2B: Has customer GSTIN
      if (!inv.customerGstin || inv.customerGstin.trim() === '') return;

      // Group items by GST percentage
      const gstGroups: Map<number, { taxable: number; cgst: number; sgst: number; igst: number }> = new Map();

      inv.items.forEach((item) => {
        const gstPercent = item.taxPercent || 0;
        const existing = gstGroups.get(gstPercent) || { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        
        existing.taxable += item.amount;
        gstGroups.set(gstPercent, existing);
      });

      // Calculate tax for each GST group
      const isIntraState = inv.customerState === 'Haryana';

      gstGroups.forEach((group, gstPercent) => {
        const taxAmount = (group.taxable * gstPercent) / 100;
        
        if (isIntraState) {
          group.cgst = taxAmount / 2;
          group.sgst = taxAmount / 2;
          group.igst = 0;
        } else {
          group.cgst = 0;
          group.sgst = 0;
          group.igst = taxAmount;
        }

        rows.push({
          invoiceNumber: inv.invoiceNumber,
          invoiceDate: inv.date,
          customerName: inv.customerName,
          customerGstin: inv.customerGstin,
          state: inv.customerState || inv.placeOfSupply,
          gstPercent,
          taxableValue: group.taxable,
          cgst: group.cgst,
          sgst: group.sgst,
          igst: group.igst,
          totalValue: group.taxable + group.cgst + group.sgst + group.igst,
        });
      });
    });

    // Sort by invoice number
    return rows.sort((a, b) => a.invoiceNumber.localeCompare(b.invoiceNumber, undefined, { numeric: true }));
  }, [filteredInvoices]);

  // Process B2C data (customers without GSTIN) - grouped by state and GST%
  const b2cData = useMemo((): B2CSummary[] => {
    const summaryMap: Map<string, B2CSummary> = new Map();

    filteredInvoices.forEach((inv) => {
      // B2C: No customer GSTIN
      if (inv.customerGstin && inv.customerGstin.trim() !== '') return;

      const state = inv.customerState || inv.placeOfSupply || 'Unknown';
      const isIntraState = state === 'Haryana';

      // Group items by GST percentage
      inv.items.forEach((item) => {
        const gstPercent = item.taxPercent || 0;
        const key = `${state}-${gstPercent}`;
        
        const existing = summaryMap.get(key) || {
          state,
          gstPercent,
          taxableValue: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalValue: 0,
        };

        const taxAmount = (item.amount * gstPercent) / 100;
        existing.taxableValue += item.amount;

        if (isIntraState) {
          existing.cgst += taxAmount / 2;
          existing.sgst += taxAmount / 2;
        } else {
          existing.igst += taxAmount;
        }

        existing.totalValue = existing.taxableValue + existing.cgst + existing.sgst + existing.igst;
        summaryMap.set(key, existing);
      });
    });

    return Array.from(summaryMap.values()).sort((a, b) => {
      if (a.state !== b.state) return a.state.localeCompare(b.state);
      return a.gstPercent - b.gstPercent;
    });
  }, [filteredInvoices]);

  // Calculate totals
  const b2bTotals = useMemo(() => {
    return b2bData.reduce(
      (acc, row) => ({
        taxableValue: acc.taxableValue + row.taxableValue,
        cgst: acc.cgst + row.cgst,
        sgst: acc.sgst + row.sgst,
        igst: acc.igst + row.igst,
        totalValue: acc.totalValue + row.totalValue,
      }),
      { taxableValue: 0, cgst: 0, sgst: 0, igst: 0, totalValue: 0 }
    );
  }, [b2bData]);

  const b2cTotals = useMemo(() => {
    return b2cData.reduce(
      (acc, row) => ({
        taxableValue: acc.taxableValue + row.taxableValue,
        cgst: acc.cgst + row.cgst,
        sgst: acc.sgst + row.sgst,
        igst: acc.igst + row.igst,
        totalValue: acc.totalValue + row.totalValue,
      }),
      { taxableValue: 0, cgst: 0, sgst: 0, igst: 0, totalValue: 0 }
    );
  }, [b2cData]);

  const grandTotals = useMemo(() => ({
    taxableValue: b2bTotals.taxableValue + b2cTotals.taxableValue,
    cgst: b2bTotals.cgst + b2cTotals.cgst,
    sgst: b2bTotals.sgst + b2cTotals.sgst,
    igst: b2bTotals.igst + b2cTotals.igst,
    totalValue: b2bTotals.totalValue + b2cTotals.totalValue,
  }), [b2bTotals, b2cTotals]);

  // Export to CSV
  const exportToCSV = () => {
    let csv = 'GST Report - GSTR-1 Format\n';
    csv += `Month: ${monthOptions.find(m => m.value === selectedMonth)?.label}\n\n`;

    // B2B Section
    csv += 'B2B INVOICES (Registered Customers)\n';
    csv += 'Invoice Number,Invoice Date,Customer Name,Customer GSTIN,State,GST %,Taxable Value,CGST,SGST,IGST,Total Value\n';
    b2bData.forEach((row) => {
      csv += `${row.invoiceNumber},${formatDateDDMMYYYY(row.invoiceDate)},${row.customerName},${row.customerGstin},${row.state},${row.gstPercent}%,${row.taxableValue.toFixed(2)},${row.cgst.toFixed(2)},${row.sgst.toFixed(2)},${row.igst.toFixed(2)},${row.totalValue.toFixed(2)}\n`;
    });
    csv += `,,,,B2B Total,,,${b2bTotals.taxableValue.toFixed(2)},${b2bTotals.cgst.toFixed(2)},${b2bTotals.sgst.toFixed(2)},${b2bTotals.igst.toFixed(2)},${b2bTotals.totalValue.toFixed(2)}\n\n`;

    // B2C Section
    csv += 'B2C SUMMARY (Unregistered Customers)\n';
    csv += 'State,GST %,Taxable Value,CGST,SGST,IGST,Total Value\n';
    b2cData.forEach((row) => {
      csv += `${row.state},${row.gstPercent}%,${row.taxableValue.toFixed(2)},${row.cgst.toFixed(2)},${row.sgst.toFixed(2)},${row.igst.toFixed(2)},${row.totalValue.toFixed(2)}\n`;
    });
    csv += `B2C Total,,,${b2cTotals.taxableValue.toFixed(2)},${b2cTotals.cgst.toFixed(2)},${b2cTotals.sgst.toFixed(2)},${b2cTotals.igst.toFixed(2)},${b2cTotals.totalValue.toFixed(2)}\n\n`;

    // Grand Total
    csv += `GRAND TOTAL,,,${grandTotals.taxableValue.toFixed(2)},${grandTotals.cgst.toFixed(2)},${grandTotals.sgst.toFixed(2)},${grandTotals.igst.toFixed(2)},${grandTotals.totalValue.toFixed(2)}\n`;

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GST_Report_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('GST Report exported successfully');
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <FileSpreadsheet className="h-6 w-6 text-primary" />
              GST Report (GSTR-1)
            </h1>
            <p className="text-muted-foreground">
              Monthly GST report with B2B and B2C sections
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select month" />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={exportToCSV} className="gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="glass">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Invoices</p>
                  <p className="text-2xl font-bold">{filteredInvoices.length}</p>
                </div>
                <Badge variant="outline">{monthOptions.find(m => m.value === selectedMonth)?.label}</Badge>
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Taxable Value</p>
                  <p className="text-2xl font-bold">{formatIndian(grandTotals.taxableValue)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total GST</p>
                  <p className="text-2xl font-bold">{formatIndian(grandTotals.cgst + grandTotals.sgst + grandTotals.igst)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* B2B Section */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              B2B Invoices (Registered Customers)
              <Badge variant="secondary" className="ml-2">{b2bData.length} entries</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {b2bData.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No B2B invoices found for this month
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice No.</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>GSTIN</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead className="text-right">GST %</TableHead>
                      <TableHead className="text-right">Taxable Value</TableHead>
                      <TableHead className="text-right">CGST</TableHead>
                      <TableHead className="text-right">SGST</TableHead>
                      <TableHead className="text-right">IGST</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {b2bData.map((row, idx) => (
                      <TableRow key={`${row.invoiceNumber}-${row.gstPercent}-${idx}`}>
                        <TableCell className="font-medium">{row.invoiceNumber}</TableCell>
                        <TableCell>{formatDateDDMMYYYY(row.invoiceDate)}</TableCell>
                        <TableCell className="max-w-[150px] truncate">{row.customerName}</TableCell>
                        <TableCell className="font-mono text-xs">{row.customerGstin}</TableCell>
                        <TableCell>{row.state}</TableCell>
                        <TableCell className="text-right">{row.gstPercent}%</TableCell>
                        <TableCell className="text-right">{formatIndian(row.taxableValue)}</TableCell>
                        <TableCell className="text-right">{formatIndian(row.cgst)}</TableCell>
                        <TableCell className="text-right">{formatIndian(row.sgst)}</TableCell>
                        <TableCell className="text-right">{formatIndian(row.igst)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatIndian(row.totalValue)}</TableCell>
                      </TableRow>
                    ))}
                    {/* B2B Totals Row */}
                    <TableRow className="bg-muted/50 font-semibold">
                      <TableCell colSpan={6} className="text-right">B2B Total</TableCell>
                      <TableCell className="text-right">{formatIndian(b2bTotals.taxableValue)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2bTotals.cgst)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2bTotals.sgst)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2bTotals.igst)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2bTotals.totalValue)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* B2C Section */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-accent" />
              B2C Summary (Unregistered Customers)
              <Badge variant="secondary" className="ml-2">{b2cData.length} groups</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {b2cData.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No B2C invoices found for this month
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>State</TableHead>
                      <TableHead className="text-right">GST %</TableHead>
                      <TableHead className="text-right">Total Taxable Value</TableHead>
                      <TableHead className="text-right">Total CGST</TableHead>
                      <TableHead className="text-right">Total SGST</TableHead>
                      <TableHead className="text-right">Total IGST</TableHead>
                      <TableHead className="text-right">Grand Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {b2cData.map((row, idx) => (
                      <TableRow key={`${row.state}-${row.gstPercent}-${idx}`}>
                        <TableCell className="font-medium">{row.state}</TableCell>
                        <TableCell className="text-right">{row.gstPercent}%</TableCell>
                        <TableCell className="text-right">{formatIndian(row.taxableValue)}</TableCell>
                        <TableCell className="text-right">{formatIndian(row.cgst)}</TableCell>
                        <TableCell className="text-right">{formatIndian(row.sgst)}</TableCell>
                        <TableCell className="text-right">{formatIndian(row.igst)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatIndian(row.totalValue)}</TableCell>
                      </TableRow>
                    ))}
                    {/* B2C Totals Row */}
                    <TableRow className="bg-muted/50 font-semibold">
                      <TableCell colSpan={2} className="text-right">B2C Total</TableCell>
                      <TableCell className="text-right">{formatIndian(b2cTotals.taxableValue)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2cTotals.cgst)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2cTotals.sgst)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2cTotals.igst)}</TableCell>
                      <TableCell className="text-right">{formatIndian(b2cTotals.totalValue)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Grand Total Card */}
        <Card className="glass border-primary/50">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h3 className="text-lg font-semibold">Grand Total (B2B + B2C)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Taxable</p>
                  <p className="font-bold">{formatIndian(grandTotals.taxableValue)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">CGST</p>
                  <p className="font-bold">{formatIndian(grandTotals.cgst)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">SGST</p>
                  <p className="font-bold">{formatIndian(grandTotals.sgst)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">IGST</p>
                  <p className="font-bold">{formatIndian(grandTotals.igst)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total</p>
                  <p className="font-bold text-primary">{formatIndian(grandTotals.totalValue)}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { CustomerSearch } from '@/components/CustomerSearch';
import { ProductSearch } from '@/components/ProductSearch';
import { InvoicePreview } from '@/components/InvoicePreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Calendar, Save, Download, FileText, Eye } from 'lucide-react';
import { Customer, Product, InvoiceItem, Invoice, Settings } from '@/types/invoice';
import { 
  getCustomers, 
  getProducts, 
  getSettings, 
  addInvoice, 
  updateInvoice,
  getInvoice,
  getNextInvoiceNumber 
} from '@/lib/invoiceService';
import { generateInvoicePDF } from '@/lib/pdfGenerator';
import { numberToWords } from '@/lib/numberToWords';
import { toast } from 'sonner';

export default function CreateInvoice() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [invoiceType, setInvoiceType] = useState<'tax' | 'proforma'>('tax');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [existingInvoice, setExistingInvoice] = useState<Invoice | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [customersData, productsData, settingsData] = await Promise.all([
        getCustomers(),
        getProducts(),
        getSettings(),
      ]);
      setCustomers(customersData);
      setProducts(productsData);
      setSettings(settingsData);

      if (id) {
        const invoice = await getInvoice(id);
        if (invoice) {
          setExistingInvoice(invoice);
          setInvoiceType(invoice.invoiceType);
          setInvoiceNumber(invoice.invoiceNumber);
          setInvoiceDate(invoice.date);
          setItems(invoice.items);
          
          const customer = customersData.find(c => c.id === invoice.customerId);
          if (customer) {
            setSelectedCustomer(customer);
          }
        }
      }
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshCustomers = async () => {
    const data = await getCustomers();
    setCustomers(data);
  };

  const refreshProducts = async () => {
    const data = await getProducts();
    setProducts(data);
  };

  // Indian number formatter (no currency symbol)
  const formatIndianNumber = (num: number) => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  // Calculate totals
  const taxableAmount = items.reduce((sum, item) => sum + item.amount, 0);
  const isHaryana = selectedCustomer?.state === 'Haryana';
  
  const taxDetails = items.reduce((acc, item) => {
    const taxAmount = (item.amount * item.taxPercent) / 100;
    if (isHaryana) {
      acc.cgst += taxAmount / 2;
      acc.sgst += taxAmount / 2;
    } else {
      acc.igst += taxAmount;
    }
    return acc;
  }, { cgst: 0, sgst: 0, igst: 0 });

  const totalAmount = taxableAmount + taxDetails.cgst + taxDetails.sgst + taxDetails.igst;
  const amountInWords = numberToWords(totalAmount);

  const handleSave = async () => {
    if (!selectedCustomer) {
      toast.error('Please select a customer');
      return;
    }

    if (items.length === 0) {
      toast.error('Please add at least one product');
      return;
    }

    try {
      setSaving(true);
      const currentSettings = settings || await getSettings();
      
      let finalInvoiceNumber = invoiceNumber;
      // Only auto-generate if invoice number is empty and not editing
      if (!finalInvoiceNumber && !isEditing) {
        finalInvoiceNumber = await getNextInvoiceNumber(invoiceType);
      }

      const invoiceData = {
        invoiceNumber: finalInvoiceNumber,
        invoiceType,
        date: invoiceDate,
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.name,
        customerPan: selectedCustomer.pan,
        customerGstin: selectedCustomer.gstin,
        customerState: selectedCustomer.state,
        placeOfSupply: selectedCustomer.placeOfSupply,
        billedTo: selectedCustomer.billedTo,
        shippedTo: selectedCustomer.shippedToSame ? selectedCustomer.billedTo : selectedCustomer.shippedTo,
        items,
        taxableAmount,
        cgst: taxDetails.cgst,
        sgst: taxDetails.sgst,
        igst: taxDetails.igst,
        totalAmount,
        amountInWords,
      };

      if (isEditing && existingInvoice) {
        await updateInvoice(existingInvoice.id, invoiceData);
        toast.success('Invoice updated successfully');
      } else {
        await addInvoice(invoiceData as any);
        toast.success('Invoice saved successfully');
      }

      // Generate PDF with logo
      await generateInvoicePDF(
        { ...invoiceData, id: id || '' } as Invoice, 
        currentSettings,
        currentSettings.companyLogo
      );

      navigate('/invoices');
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast.error('Failed to save invoice');
    } finally {
      setSaving(false);
    }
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {isEditing ? 'Edit Invoice' : 'Create New Invoice'}
            </h1>
            <p className="text-muted-foreground">
              Fill in the details to {isEditing ? 'update' : 'generate'} an invoice
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowPreview(true)} 
              disabled={!selectedCustomer || items.length === 0}
              className="gap-2"
            >
              <Eye className="h-4 w-4" />
              Preview
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save & Download
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Invoice Type & Date */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Invoice Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <Label className="text-sm font-medium mb-3 block">Invoice Type</Label>
                <RadioGroup
                  value={invoiceType}
                  onValueChange={(value) => setInvoiceType(value as 'tax' | 'proforma')}
                  className="flex gap-4"
                  disabled={isEditing}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="tax" id="tax" />
                    <Label htmlFor="tax" className="cursor-pointer">Tax Invoice</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="proforma" id="proforma" />
                    <Label htmlFor="proforma" className="cursor-pointer">Proforma Invoice</Label>
                  </div>
                </RadioGroup>
              </div>
              <div>
                <Label>Invoice Number</Label>
                <Input
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder={invoiceType === 'proforma' ? 'PI-XX' : 'Auto-generated'}
                  className="bg-background"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Leave empty to auto-generate on save
                </p>
              </div>
              <div>
                <Label>Invoice Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Customer Selection */}
        <Card className="glass">
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
          </CardHeader>
          <CardContent>
            <CustomerSearch
              customers={customers}
              onSelect={setSelectedCustomer}
              onRefresh={refreshCustomers}
              selectedCustomer={selectedCustomer}
            />
          </CardContent>
        </Card>

        {/* Products */}
        <Card className="glass">
          <CardHeader>
            <CardTitle>Products / Services</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductSearch
              products={products}
              items={items}
              onAddItem={(item) => setItems([...items, item])}
              onUpdateItem={(index, item) => {
                const newItems = [...items];
                newItems[index] = item;
                setItems(newItems);
              }}
              onRemoveItem={(index) => setItems(items.filter((_, i) => i !== index))}
              onRefresh={refreshProducts}
            />
          </CardContent>
        </Card>

        {/* Tax Summary */}
        {items.length > 0 && (
          <Card className="glass animate-slide-up">
            <CardHeader>
              <CardTitle>Tax Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Taxable Amount</span>
                    <span>{formatIndianNumber(taxableAmount)}</span>
                  </div>
                  {isHaryana ? (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">CGST</span>
                        <span>{formatIndianNumber(taxDetails.cgst)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">SGST</span>
                        <span>{formatIndianNumber(taxDetails.sgst)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">IGST</span>
                      <span>{formatIndianNumber(taxDetails.igst)}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-2 mt-2">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Grand Total</span>
                      <span className="text-primary">{formatIndianNumber(totalAmount)}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-secondary/30 rounded-lg p-4">
                  <Label className="text-sm text-muted-foreground">Amount in Words</Label>
                  <p className="font-medium mt-1">{amountInWords}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Invoice Preview Modal */}
        {showPreview && selectedCustomer && settings && (
          <InvoicePreview
            open={showPreview}
            onClose={() => setShowPreview(false)}
            invoice={{
              id: existingInvoice?.id || '',
              invoiceNumber: invoiceNumber || (invoiceType === 'proforma' ? 'PI-XX' : 'XXX'),
              invoiceType,
              date: invoiceDate,
              customerId: selectedCustomer.id,
              customerName: selectedCustomer.name,
              customerPan: selectedCustomer.pan,
              customerGstin: selectedCustomer.gstin,
              customerState: selectedCustomer.state,
              placeOfSupply: selectedCustomer.placeOfSupply,
              billedTo: selectedCustomer.billedTo,
              shippedTo: selectedCustomer.shippedToSame ? selectedCustomer.billedTo : selectedCustomer.shippedTo,
              items,
              taxableAmount,
              cgst: taxDetails.cgst,
              sgst: taxDetails.sgst,
              igst: taxDetails.igst,
              totalAmount,
              amountInWords,
              createdAt: new Date(),
              updatedAt: new Date(),
            }}
            settings={settings}
            logoBase64={settings.companyLogo}
            onDownload={handleSave}
          />
        )}
      </div>
    </Layout>
  );
}

import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Save, FileText, Trash2, Search, Eye, User } from 'lucide-react';
import { Customer, Product, RoughBillItem, Settings } from '@/types/invoice';
import { getProducts, getSettings, addRoughBill, getNextRoughBillNumber, getCustomers } from '@/lib/invoiceService';
import { generateRoughBillPDF, previewRoughBillPDF } from '@/lib/roughBillPdf';
import { numberToWords } from '@/lib/numberToWords';
import { toast } from 'sonner';

function QuantityInput({ value, onChange }: { value: number; onChange: (val: number) => void }) {
  const [localValue, setLocalValue] = useState(String(value));
  useEffect(() => { setLocalValue(String(value)); }, [value]);
  return (
    <Input
      type="text"
      inputMode="decimal"
      value={localValue}
      onChange={(e) => {
        const raw = e.target.value;
        if (/^\d*\.?\d*$/.test(raw)) {
          setLocalValue(raw);
          const parsed = parseFloat(raw);
          if (!isNaN(parsed)) onChange(parsed);
        }
      }}
      onBlur={() => {
        const parsed = parseFloat(localValue);
        if (isNaN(parsed) || parsed <= 0) onChange(0);
        else setLocalValue(String(parsed));
      }}
      className="w-20 text-center"
    />
  );
}

function PriceInput({ value, onChange }: { value: number; onChange: (val: number) => void }) {
  const [localValue, setLocalValue] = useState(String(value));
  useEffect(() => { setLocalValue(String(value)); }, [value]);
  return (
    <Input
      type="text"
      inputMode="decimal"
      value={localValue}
      onChange={(e) => {
        const raw = e.target.value;
        if (/^\d*\.?\d*$/.test(raw)) {
          setLocalValue(raw);
          const parsed = parseFloat(raw);
          if (!isNaN(parsed)) onChange(parsed);
        }
      }}
      onBlur={() => {
        const parsed = parseFloat(localValue);
        if (isNaN(parsed) || parsed <= 0) onChange(0);
        else setLocalValue(String(parsed));
      }}
      className="w-24 text-right"
    />
  );
}

export default function CreateRoughBill() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  const [billNumber, setBillNumber] = useState('');
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [items, setItems] = useState<RoughBillItem[]>([]);

  // Customer search
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const customerRef = useRef<HTMLDivElement>(null);

  // Product search
  const [productSearch, setProductSearch] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [productsData, settingsData, customersData] = await Promise.all([getProducts(), getSettings(), getCustomers()]);
      setProducts(productsData);
      setSettings(settingsData);
      setCustomers(customersData);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Close customer dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (customerRef.current && !customerRef.current.contains(e.target as Node)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(customerName.toLowerCase())
  );

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const addItem = (product: Product) => {
    setItems(prev => [...prev, {
      productName: product.name,
      quantity: 1,
      unit: product.unit,
      price: product.price,
      amount: product.price,
    }]);
    setProductSearch('');
    setShowProductDropdown(false);
  };

  const updateItemQuantity = (index: number, qty: number) => {
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, quantity: qty, amount: Math.round(qty * item.price * 100) / 100 } : item
    ));
  };

  const updateItemPrice = (index: number, price: number) => {
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, price, amount: Math.round(item.quantity * price * 100) / 100 } : item
    ));
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const formatIndianNumber = (num: number) =>
    new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  const amountInWords = numberToWords(totalAmount);

  const handleSave = async () => {
    if (!customerName.trim()) { toast.error('Please enter customer name'); return; }
    if (items.length === 0) { toast.error('Please add at least one product'); return; }

    try {
      setSaving(true);
      let finalBillNumber = billNumber;
      if (!finalBillNumber) finalBillNumber = await getNextRoughBillNumber();

      const billData: {
        billNumber: string;
        date: string;
        customerName: string;
        customerAddress?: string;
        items: RoughBillItem[];
        totalAmount: number;
        amountInWords: string;
      } = {
        billNumber: finalBillNumber,
        date: billDate,
        customerName: customerName.trim(),
        items,
        totalAmount,
        amountInWords,
      };
      if (customerAddress.trim()) billData.customerAddress = customerAddress.trim();

      await addRoughBill(billData);
      toast.success('Rough Bill saved successfully');

      const currentSettings = settings || await getSettings();
      await generateRoughBillPDF(billData, currentSettings);

      navigate('/rough-bills');
    } catch (error) {
      console.error(error);
      toast.error('Failed to save rough bill');
    } finally { setSaving(false); }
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
            <h1 className="text-2xl font-bold">Create Rough Bill</h1>
            <p className="text-muted-foreground">No GST — simple billing</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                if (!customerName.trim()) { toast.error('Please enter customer name'); return; }
                if (items.length === 0) { toast.error('Please add at least one product'); return; }
                const currentSettings = settings || await getSettings();
                await previewRoughBillPDF({
                  billNumber: billNumber || 'PREVIEW',
                  date: billDate,
                  customerName: customerName.trim(),
                  ...(customerAddress.trim() ? { customerAddress: customerAddress.trim() } : {}),
                  items,
                  totalAmount,
                  amountInWords,
                }, currentSettings);
              }}
              className="gap-2"
            >
              <Eye className="h-4 w-4" />Preview
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? (
                <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></div>Saving...</>
              ) : (
                <><Save className="h-4 w-4" />Save & Download</>
              )}
            </Button>
          </div>
        </div>

        {/* Bill Details */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Rough Bill Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <Label>Bill Number</Label>
                <Input value={billNumber} onChange={(e) => setBillNumber(e.target.value)} placeholder="Auto-generated" className="bg-background" />
                <p className="text-xs text-muted-foreground mt-1">Leave empty to auto-generate</p>
              </div>
              <div>
                <Label>Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} className="pl-10" />
                </div>
              </div>
              <div ref={customerRef} className="relative">
                <Label>Customer Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={customerName}
                    onChange={(e) => { setCustomerName(e.target.value); setShowCustomerDropdown(true); }}
                    onFocus={() => setShowCustomerDropdown(true)}
                    placeholder="Type or select customer..."
                    className="pl-10"
                  />
                </div>
                {showCustomerDropdown && (filteredCustomers.length > 0) && (
                  <div className="absolute z-20 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {filteredCustomers.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCustomerName(c.name);
                          setCustomerAddress(c.billedTo || '');
                          setShowCustomerDropdown(false);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-secondary text-sm"
                      >
                        <span className="font-medium">{c.name}</span>
                        {c.billedTo && <span className="block text-xs text-muted-foreground truncate">{c.billedTo}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-4">
              <Label>Customer Address <span className="text-muted-foreground text-xs">(Optional)</span></Label>
              <Input value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} placeholder="Enter customer address" />
            </div>
          </CardContent>
        </Card>

        {/* Products */}
        <Card className="glass">
          <CardHeader>
            <CardTitle>Products / Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Product Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search products to add..."
                value={productSearch}
                onChange={(e) => { setProductSearch(e.target.value); setShowProductDropdown(true); }}
                onFocus={() => setShowProductDropdown(true)}
                className="pl-10"
              />
              {showProductDropdown && productSearch && filteredProducts.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {filteredProducts.map(p => (
                    <button key={p.id} onClick={() => addItem(p)} className="w-full text-left px-4 py-2 hover:bg-secondary text-sm flex justify-between">
                      <span>{p.name}</span>
                      <span className="text-muted-foreground">₹{p.price} / {p.unit}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Items Table */}
            {items.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full">
                  <thead>
                    <tr className="bg-secondary/50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Product</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Qty</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Unit</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Rate</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Amount</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={index} className="border-t border-border">
                        <td className="px-4 py-3 text-sm">{index + 1}</td>
                        <td className="px-4 py-3 text-sm font-medium">{item.productName}</td>
                        <td className="px-4 py-3">
                          <QuantityInput value={item.quantity} onChange={(val) => updateItemQuantity(index, val)} />
                        </td>
                        <td className="px-4 py-3 text-sm text-center">{item.unit}</td>
                        <td className="px-4 py-3">
                          <PriceInput value={item.price} onChange={(val) => updateItemPrice(index, val)} />
                        </td>
                        <td className="px-4 py-3 text-sm text-right font-medium">₹{formatIndianNumber(item.amount)}</td>
                        <td className="px-4 py-3 text-center">
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeItem(index)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Total */}
        {items.length > 0 && (
          <Card className="glass animate-slide-up">
            <CardHeader>
              <CardTitle>Bill Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="border-t border-border pt-2">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total Amount</span>
                      <span className="text-primary">₹{formatIndianNumber(totalAmount)}</span>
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
      </div>
    </Layout>
  );
}

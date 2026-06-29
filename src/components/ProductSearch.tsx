import { useState, useMemo, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Product, InvoiceItem } from '@/types/invoice';
import { addProduct, updateProduct } from '@/lib/invoiceService';
import { toast } from 'sonner';

function QuantityInput({ value, onChange }: { value: number; onChange: (val: number) => void }) {
  const [localValue, setLocalValue] = useState(String(value));

  useEffect(() => {
    setLocalValue(String(value));
  }, [value]);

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
          if (!isNaN(parsed)) {
            onChange(parsed);
          }
        }
      }}
      onBlur={() => {
        const parsed = parseFloat(localValue);
        if (isNaN(parsed) || parsed <= 0) {
          onChange(0);
        } else {
          setLocalValue(String(parsed));
        }
      }}
      className="w-20 text-center"
    />
  );
}

interface ProductSearchProps {
  products: Product[];
  items: InvoiceItem[];
  onAddItem: (item: InvoiceItem) => void;
  onUpdateItem: (index: number, item: InvoiceItem) => void;
  onRemoveItem: (index: number) => void;
  onRefresh: () => void;
}

export function ProductSearch({ products, items, onAddItem, onUpdateItem, onRemoveItem, onRefresh }: ProductSearchProps) {
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    hsnSac: '',
    price: '',
    taxPercent: '',
    unit: 'Pcs',
  });

  const filteredProducts = useMemo(() => {
    if (!search) return products;
    const searchLower = search.toLowerCase();
    return products.filter(p => 
      p.name.toLowerCase().includes(searchLower) ||
      p.hsnSac.toLowerCase().includes(searchLower)
    );
  }, [products, search]);

  const handleSelectProduct = (product: Product) => {
    const existingIndex = items.findIndex(item => item.productId === product.id);
    
    if (existingIndex >= 0) {
      const existingItem = items[existingIndex];
      onUpdateItem(existingIndex, {
        ...existingItem,
        quantity: existingItem.quantity + 1,
        amount: (existingItem.quantity + 1) * existingItem.price,
      });
    } else {
      onAddItem({
        productId: product.id,
        productName: product.name,
        hsnSac: product.hsnSac,
        quantity: 1,
        unit: product.unit,
        price: product.price,
        taxPercent: product.taxPercent,
        amount: product.price,
      });
    }
    
    setSearch('');
    setShowDropdown(false);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setFormData({
      name: search,
      hsnSac: '',
      price: '',
      taxPercent: '18',
      unit: 'Pcs',
    });
    setDialogOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      hsnSac: product.hsnSac,
      price: product.price.toString(),
      taxPercent: product.taxPercent.toString(),
      unit: product.unit,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const productData = {
        name: formData.name,
        hsnSac: formData.hsnSac,
        price: parseFloat(formData.price) || 0,
        taxPercent: parseFloat(formData.taxPercent) || 0,
        unit: formData.unit,
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
        toast.success('Product updated successfully');
      } else {
        await addProduct(productData);
        toast.success('Product added successfully');
      }
      
      setDialogOpen(false);
      onRefresh();
    } catch (error) {
      toast.error('Failed to save product');
    }
  };

  const handleQuantityChange = (index: number, quantity: number) => {
    const item = items[index];
    if (quantity <= 0) {
      onRemoveItem(index);
    } else {
      const roundedQty = Math.round(quantity * 100) / 100;
      onUpdateItem(index, {
        ...item,
        quantity: roundedQty,
        amount: Math.round(roundedQty * item.price * 100) / 100,
      });
    }
  };

  const handlePriceChange = (index: number, price: number) => {
    const item = items[index];
    const newPrice = price || 0;
    onUpdateItem(index, {
      ...item,
      price: newPrice,
      amount: item.quantity * newPrice,
    });
  };

  const formatIndianNumber = (num: number): string => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search product by name or HSN/SAC..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => setShowDropdown(true)}
          className="pl-10"
        />
        
        {showDropdown && search && (
          <div className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-popover p-1 shadow-lg animate-scale-in">
            {filteredProducts.length > 0 ? (
              <>
                {filteredProducts.slice(0, 5).map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-accent cursor-pointer"
                    onClick={() => handleSelectProduct(product)}
                  >
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        HSN: {product.hsnSac} | {formatIndianNumber(product.price)} | Tax: {product.taxPercent}%
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditProduct(product);
                      }}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </>
            ) : (
              <div className="px-3 py-2 text-sm text-muted-foreground">
                No products found
              </div>
            )}
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 text-primary"
              onClick={handleAddNew}
            >
              <Plus className="h-4 w-4" />
              Add new product "{search}"
            </Button>
          </div>
        )}
      </div>

      {/* Items Table */}
      {items.length > 0 && (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full">
            <thead className="bg-secondary/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">S.No</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Product</th>
                <th className="px-4 py-3 text-left text-sm font-medium">HSN/SAC</th>
                <th className="px-4 py-3 text-center text-sm font-medium">Qty</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Unit</th>
                <th className="px-4 py-3 text-right text-sm font-medium">Price</th>
                <th className="px-4 py-3 text-right text-sm font-medium">Tax %</th>
                <th className="px-4 py-3 text-right text-sm font-medium">Amount</th>
                <th className="px-4 py-3 text-center text-sm font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index} className="border-t border-border hover:bg-secondary/20">
                  <td className="px-4 py-3 text-sm">{index + 1}</td>
                  <td className="px-4 py-3 text-sm font-medium">{item.productName}</td>
                  <td className="px-4 py-3 text-sm">{item.hsnSac}</td>
                  <td className="px-4 py-3">
                    <QuantityInput
                      value={item.quantity}
                      onChange={(val) => handleQuantityChange(index, val)}
                    />
                  </td>
                  <td className="px-4 py-3 text-sm">{item.unit}</td>
                  <td className="px-4 py-3">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.price}
                      onChange={(e) => handlePriceChange(index, parseFloat(e.target.value) || 0)}
                      className="w-24 text-right"
                    />
                  </td>
                  <td className="px-4 py-3 text-sm text-right">{item.taxPercent}%</td>
                  <td className="px-4 py-3 text-sm text-right font-medium">{formatIndianNumber(item.amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => onRemoveItem(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Product Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Product name"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>HSN/SAC Code *</Label>
                <Input
                  value={formData.hsnSac}
                  onChange={(e) => setFormData({ ...formData, hsnSac: e.target.value })}
                  placeholder="9022"
                />
              </div>
              <div>
                <Label>Unit</Label>
                <Input
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="Pcs, Kg, etc."
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Price (₹) *</Label>
                <Input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Tax % *</Label>
                <Input
                  type="number"
                  value={formData.taxPercent}
                  onChange={(e) => setFormData({ ...formData, taxPercent: e.target.value })}
                  placeholder="18"
                />
              </div>
            </div>
            <Button onClick={handleSubmit} className="w-full">
              {editingProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

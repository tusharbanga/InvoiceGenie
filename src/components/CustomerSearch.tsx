import { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Edit2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Customer, INDIAN_STATES } from '@/types/invoice';
import { addCustomer, updateCustomer } from '@/lib/invoiceService';
import { toast } from 'sonner';

interface CustomerSearchProps {
  customers: Customer[];
  onSelect: (customer: Customer) => void;
  onRefresh: () => void;
  selectedCustomer?: Customer | null;
}

export function CustomerSearch({ customers, onSelect, onRefresh, selectedCustomer }: CustomerSearchProps) {
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    pan: '',
    gstin: '',
    state: '',
    placeOfSupply: '',
    billedTo: '',
    shippedTo: '',
    shippedToSame: true,
  });

  const filteredCustomers = useMemo(() => {
    if (!search) return customers;
    const searchLower = search.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(searchLower) ||
      c.gstin.toLowerCase().includes(searchLower)
    );
  }, [customers, search]);

  const handleAddNew = () => {
    setEditingCustomer(null);
    setFormData({
      name: search,
      pan: '',
      gstin: '',
      state: '',
      placeOfSupply: '',
      billedTo: '',
      shippedTo: '',
      shippedToSame: true,
    });
    setDialogOpen(true);
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      pan: customer.pan,
      gstin: customer.gstin,
      state: customer.state,
      placeOfSupply: customer.placeOfSupply,
      billedTo: customer.billedTo,
      shippedTo: customer.shippedTo,
      shippedToSame: customer.shippedToSame,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const customerData = {
        ...formData,
        shippedTo: formData.shippedToSame ? formData.billedTo : formData.shippedTo,
      };

      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, customerData);
        toast.success('Customer updated successfully');
      } else {
        await addCustomer(customerData);
        toast.success('Customer added successfully');
      }
      
      setDialogOpen(false);
      onRefresh();
    } catch (error) {
      toast.error('Failed to save customer');
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search customer by name or GSTIN..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => setShowDropdown(true)}
          className="pl-10"
        />
        
        {showDropdown && search && (
          <div className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-popover p-1 shadow-lg animate-scale-in">
            {filteredCustomers.length > 0 ? (
              <>
                {filteredCustomers.slice(0, 5).map((customer) => (
                  <div
                    key={customer.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-accent cursor-pointer"
                    onClick={() => {
                      onSelect(customer);
                      setSearch(customer.name);
                      setShowDropdown(false);
                    }}
                  >
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-xs text-muted-foreground">{customer.gstin || 'No GSTIN'}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(customer);
                      }}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </>
            ) : (
              <div className="px-3 py-2 text-sm text-muted-foreground">
                No customers found
              </div>
            )}
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 text-primary"
              onClick={handleAddNew}
            >
              <Plus className="h-4 w-4" />
              Add new customer "{search}"
            </Button>
          </div>
        )}
      </div>

      {selectedCustomer && (
        <div className="rounded-lg border border-border bg-secondary/30 p-4 animate-fade-in">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-semibold">{selectedCustomer.name}</h4>
              <p className="text-sm text-muted-foreground mt-1">
                GSTIN: {selectedCustomer.gstin || 'N/A'} | PAN: {selectedCustomer.pan || 'N/A'}
              </p>
              <p className="text-sm text-muted-foreground">
                State: {selectedCustomer.state} | Place of Supply: {selectedCustomer.placeOfSupply}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => handleEdit(selectedCustomer)}>
              <Edit2 className="h-4 w-4 mr-1" />
              Edit
            </Button>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Customer name"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>PAN</Label>
                <Input
                  value={formData.pan}
                  onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                />
              </div>
              <div>
                <Label>GSTIN</Label>
                <Input
                  value={formData.gstin}
                  onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                  placeholder="06ABCDE1234F1ZX"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>State *</Label>
                <Select
                  value={formData.state}
                  onValueChange={(value) => setFormData({ ...formData, state: value, placeOfSupply: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((state) => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Place of Supply *</Label>
                <Input
                  value={formData.placeOfSupply}
                  onChange={(e) => setFormData({ ...formData, placeOfSupply: e.target.value })}
                  placeholder="City or area"
                />
              </div>
            </div>
            <div>
              <Label>Billed To Address *</Label>
              <Textarea
                value={formData.billedTo}
                onChange={(e) => setFormData({ ...formData, billedTo: e.target.value })}
                placeholder="Full billing address"
                rows={3}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={formData.shippedToSame}
                onCheckedChange={(checked) => setFormData({ ...formData, shippedToSame: checked })}
              />
              <Label>Shipped to address same as billed to</Label>
            </div>
            {!formData.shippedToSame && (
              <div>
                <Label>Shipped To Address</Label>
                <Textarea
                  value={formData.shippedTo}
                  onChange={(e) => setFormData({ ...formData, shippedTo: e.target.value })}
                  placeholder="Full shipping address"
                  rows={3}
                />
              </div>
            )}
            <Button onClick={handleSubmit} className="w-full">
              {editingCustomer ? 'Update Customer' : 'Add Customer'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { FileText, Search, Download, Calendar, User, IndianRupee, Trash2 } from 'lucide-react';
import { RoughBill, Settings } from '@/types/invoice';
import { getRoughBills, getSettings, deleteRoughBill } from '@/lib/invoiceService';
import { generateRoughBillPDF } from '@/lib/roughBillPdf';
import { toast } from 'sonner';

export default function RoughBills() {
  const navigate = useNavigate();
  const [bills, setBills] = useState<RoughBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingBill, setDeletingBill] = useState<RoughBill | null>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [billsData, settingsData] = await Promise.all([getRoughBills(), getSettings()]);
      setBills(billsData);
      setSettings(settingsData);
    } catch { toast.error('Failed to load rough bills'); }
    finally { setLoading(false); }
  };

  const handleDownload = async (bill: RoughBill) => {
    if (!settings) return;
    try {
      await generateRoughBillPDF(bill, settings);
      toast.success('PDF downloaded');
    } catch { toast.error('Failed to generate PDF'); }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingBill) return;
    try {
      await deleteRoughBill(deletingBill.id);
      toast.success('Rough bill deleted');
      setDeleteDialogOpen(false);
      setDeletingBill(null);
      loadData();
    } catch { toast.error('Failed to delete'); }
  };

  const filtered = bills.filter(b =>
    b.billNumber.toLowerCase().includes(search.toLowerCase()) ||
    b.customerName.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <Layout><div className="flex items-center justify-center h-[60vh]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div></Layout>;
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Rough Bills</h1>
            <p className="text-muted-foreground">View and manage rough bills</p>
          </div>
          <Button onClick={() => navigate('/create-rough-bill')} className="gap-2">
            <FileText className="h-4 w-4" />New Rough Bill
          </Button>
        </div>

        <Card className="glass">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search by bill number or customer..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
          </CardContent>
        </Card>

        {filtered.length === 0 ? (
          <Card className="glass">
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg">No rough bills found</h3>
              <p className="text-muted-foreground mt-1">{search ? 'Try a different search' : 'Create your first rough bill'}</p>
              {!search && <Button onClick={() => navigate('/create-rough-bill')} className="mt-4">Create Rough Bill</Button>}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filtered.map(bill => (
              <Card key={bill.id} className="glass hover:border-primary/50 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="h-12 w-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                        <FileText className="h-6 w-6 text-orange-500" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-bold text-lg">{bill.billNumber}</h3>
                          <Badge variant="outline" className="text-orange-600 border-orange-300">Rough Bill</Badge>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1"><User className="h-3 w-3" />{bill.customerName}</span>
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{bill.date}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total</p>
                        <p className="font-bold text-lg flex items-center"><IndianRupee className="h-4 w-4" />{bill.totalAmount.toFixed(2)}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleDownload(bill)}><Download className="h-4 w-4" /></Button>
                        <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => { setDeletingBill(bill); setDeleteDialogOpen(true); }}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Rough Bill</AlertDialogTitle>
              <AlertDialogDescription>Are you sure you want to delete "{deletingBill?.billNumber}"? This cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Layout>
  );
}

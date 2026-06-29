import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileText, 
  Users, 
  Package, 
  TrendingUp,
  Plus,
  ArrowRight,
  IndianRupee,
  AlertCircle
} from 'lucide-react';
import { Invoice } from '@/types/invoice';
import { getInvoices, getCustomers, getProducts } from '@/lib/invoiceService';
import { toast } from 'sonner';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalCustomers: 0,
    totalProducts: 0,
    totalRevenue: 0,
    recentInvoices: [] as Invoice[],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Add timeout for Firebase requests
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 10000)
      );

      const dataPromise = Promise.all([
        getInvoices(),
        getCustomers(),
        getProducts(),
      ]);

      const [invoices, customers, products] = await Promise.race([
        dataPromise,
        timeoutPromise.then(() => { throw new Error('timeout'); })
      ]) as [Invoice[], any[], any[]];

      const totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

      setStats({
        totalInvoices: invoices.length,
        totalCustomers: customers.length,
        totalProducts: products.length,
        totalRevenue,
        recentInvoices: invoices.slice(0, 5),
      });
    } catch (err: any) {
      console.error('Dashboard load error:', err);
      setError(err.message || 'Failed to connect to database');
      // Still show the dashboard with empty data
      setStats({
        totalInvoices: 0,
        totalCustomers: 0,
        totalProducts: 0,
        totalRevenue: 0,
        recentInvoices: [],
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="text-muted-foreground">Connecting to database...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        {/* Error Banner */}
        {error && (
          <Card className="border-warning bg-warning/10">
            <CardContent className="py-4 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-warning" />
              <div>
                <p className="font-medium">Database Connection Issue</p>
                <p className="text-sm text-muted-foreground">
                  {error}. You can still use the app - data will sync when connection is restored.
                </p>
              </div>
              <Button variant="outline" size="sm" className="ml-auto" onClick={loadStats}>
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome to ABC Solutions Pvt. Ltd.
            </p>
          </div>
          <Button onClick={() => navigate('/create-invoice')} className="gap-2">
            <Plus className="h-4 w-4" />
            New Invoice
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="glass hover:border-primary/50 transition-all duration-200 cursor-pointer" onClick={() => navigate('/invoices')}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Invoices</p>
                  <h3 className="text-3xl font-bold mt-1">{stats.totalInvoices}</h3>
                </div>
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass hover:border-primary/50 transition-all duration-200 cursor-pointer" onClick={() => navigate('/customers')}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Customers</p>
                  <h3 className="text-3xl font-bold mt-1">{stats.totalCustomers}</h3>
                </div>
                <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass hover:border-primary/50 transition-all duration-200 cursor-pointer" onClick={() => navigate('/products')}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Products</p>
                  <h3 className="text-3xl font-bold mt-1">{stats.totalProducts}</h3>
                </div>
                <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center">
                  <Package className="h-6 w-6 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <h3 className="text-2xl font-bold mt-1 flex items-center">
                    <IndianRupee className="h-5 w-5" />
                    {stats.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </h3>
                </div>
                <div className="h-12 w-12 rounded-full bg-warning/10 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions & Recent Invoices */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Quick Actions */}
          <Card className="glass">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                className="w-full justify-between h-14 text-left"
                onClick={() => navigate('/create-invoice')}
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">Create Tax Invoice</p>
                    <p className="text-xs text-muted-foreground">Generate a new GST tax invoice</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-between h-14 text-left"
                onClick={() => navigate('/customers')}
              >
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-accent" />
                  <div>
                    <p className="font-medium">Add Customer</p>
                    <p className="text-xs text-muted-foreground">Add a new customer to your database</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-between h-14 text-left"
                onClick={() => navigate('/products')}
              >
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-success" />
                  <div>
                    <p className="font-medium">Add Product</p>
                    <p className="text-xs text-muted-foreground">Add a new product to your catalog</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          {/* Recent Invoices */}
          <Card className="glass">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Invoices</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/invoices')}>
                View All
              </Button>
            </CardHeader>
            <CardContent>
              {stats.recentInvoices.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No invoices yet</p>
                  <Button variant="link" onClick={() => navigate('/create-invoice')}>
                    Create your first invoice
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.recentInvoices.map((invoice) => (
                    <div 
                      key={invoice.id} 
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/create-invoice/${invoice.id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <FileText className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{invoice.invoiceNumber}</p>
                          <p className="text-xs text-muted-foreground">{invoice.customerName}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold flex items-center">
                          <IndianRupee className="h-3 w-3" />
                          {invoice.totalAmount.toLocaleString('en-IN')}
                        </p>
                        <p className="text-xs text-muted-foreground">{invoice.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

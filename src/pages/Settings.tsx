import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { LogoUpload } from '@/components/LogoUpload';
import { Save, Building, CreditCard, Settings as SettingsIcon, Image } from 'lucide-react';
import { Settings as SettingsType } from '@/types/invoice';
import { getSettings, updateSettings } from '@/lib/invoiceService';
import { toast } from 'sonner';

export default function Settings() {
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await getSettings();
      setSettings(data);
    } catch (error) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings) return;
    
    try {
      setSaving(true);
      await updateSettings(settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save settings');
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

  if (!settings) return null;

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Settings</h1>
            <p className="text-muted-foreground">
              Configure your company and invoice settings
            </p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>

        {/* Company Logo */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="h-5 w-5 text-primary" />
              Company Logo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LogoUpload
              logoBase64={settings.companyLogo || null}
              onLogoChange={(base64) => setSettings({ ...settings, companyLogo: base64 || undefined })}
            />
          </CardContent>
        </Card>

        {/* Company Information */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5 text-primary" />
              Company Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Company Name</Label>
                <Input
                  value={settings.companyName}
                  onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input
                  value={settings.companyPhone}
                  onChange={(e) => setSettings({ ...settings, companyPhone: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>GSTIN</Label>
              <Input
                value={settings.companyGstin}
                onChange={(e) => setSettings({ ...settings, companyGstin: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Label>Address</Label>
              <Textarea
                value={settings.companyAddress}
                onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        {/* Bank Details */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Bank Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Bank Name</Label>
              <Input
                value={settings.bankName}
                onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Account Number</Label>
                <Input
                  value={settings.bankAccountNumber}
                  onChange={(e) => setSettings({ ...settings, bankAccountNumber: e.target.value })}
                />
              </div>
              <div>
                <Label>IFSC Code</Label>
                <Input
                  value={settings.bankIfsc}
                  onChange={(e) => setSettings({ ...settings, bankIfsc: e.target.value.toUpperCase() })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Numbering */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5 text-primary" />
              Invoice Numbering
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Last Tax Invoice Number</Label>
                <Input
                  type="number"
                  value={settings.lastTaxInvoiceNumber}
                  onChange={(e) => setSettings({ ...settings, lastTaxInvoiceNumber: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Next invoice will be: {settings.lastTaxInvoiceNumber + 1}
                </p>
              </div>
              <div>
                <Label>Last Proforma Invoice Number</Label>
                <Input
                  type="number"
                  value={settings.lastProformaInvoiceNumber}
                  onChange={(e) => setSettings({ ...settings, lastProformaInvoiceNumber: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Next invoice will be: PI-{settings.lastProformaInvoiceNumber + 1}
                </p>
              </div>
              {/* <div>
                <Label>Last Rough Bill Number</Label>
                <Input
                  type="number"
                  value={settings.lastRoughBillNumber || 0}
                  onChange={(e) => setSettings({ ...settings, lastRoughBillNumber: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Next rough bill will be: {(settings.lastRoughBillNumber || 0) + 1}
                </p>
              </div> */}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

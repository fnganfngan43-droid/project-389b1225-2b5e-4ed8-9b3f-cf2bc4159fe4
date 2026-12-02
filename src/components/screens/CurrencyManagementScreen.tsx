import { useState } from 'react';
import { useAccounting } from '@/contexts/AccountingContext';
import { Currency } from '@/types/accounting';
import { ActionToolbar } from '@/components/ActionToolbar';
import { ScrollableTable } from '@/components/ui/ScrollableTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Coins, Warehouse } from 'lucide-react';
import { toast } from 'sonner';

const emptyForm = {
  name: '', symbol: '', fractionName: '', currencyType: 'local' as 'local' | 'foreign',
  exchangeRate: '1', upperLimit: '', lowerLimit: '', inventoryCurrencyId: '',
};

export function CurrencyManagementScreen() {
  const { currencies, addCurrency, updateCurrency, deleteCurrency, accounts, vouchers, openingBalances, invoices, currencyExchanges } = useAccounting();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  const filteredCurrencies = currencies.filter(currency =>
    currency.name.includes(searchTerm) ||
    currency.symbol.includes(searchTerm)
  );

  const resetForm = () => {
    setFormData({ ...emptyForm });
    setIsAdding(false);
    setSelectedCurrency(null);
  };

  const handleSave = () => {
    if (!formData.name.trim() || !formData.symbol.trim()) {
      toast.error('يرجى إدخال اسم العملة والرمز');
      return;
    }

    // Check for duplicate symbol
    const isDuplicate = currencies.some(c => 
      c.symbol === formData.symbol.trim() && c.id !== selectedCurrency?.id
    );
    if (isDuplicate) {
      toast.error('رمز العملة موجود مسبقاً');
      return;
    }

    const currencyData = {
      name: formData.name.trim(),
      symbol: formData.symbol.trim(),
      fractionName: formData.fractionName.trim(),
      currencyType: formData.currencyType,
      exchangeRate: Number(formData.exchangeRate),
      upperLimit: formData.upperLimit === '' ? undefined : Number(formData.upperLimit),
      lowerLimit: formData.lowerLimit === '' ? undefined : Number(formData.lowerLimit),
      inventoryCurrencyId: formData.inventoryCurrencyId || undefined,
    };
    if (selectedCurrency) {
      updateCurrency(selectedCurrency.id, currencyData);
      toast.success('تم تعديل العملة بنجاح');
    } else {
      addCurrency(currencyData);
      toast.success('تم إضافة العملة بنجاح');
    }
    resetForm();
  };

  const handleEdit = () => {
    if (selectedCurrency) {
      setFormData({
        name: selectedCurrency.name,
        symbol: selectedCurrency.symbol,
        fractionName: selectedCurrency.fractionName ?? '',
        currencyType: selectedCurrency.currencyType ?? 'local',
        exchangeRate: String(selectedCurrency.exchangeRate ?? 1),
        upperLimit: selectedCurrency.upperLimit === undefined ? '' : String(selectedCurrency.upperLimit),
        lowerLimit: selectedCurrency.lowerLimit === undefined ? '' : String(selectedCurrency.lowerLimit),
        inventoryCurrencyId: selectedCurrency.inventoryCurrencyId ?? '',
      });
      setIsAdding(true);
    }
  };

  const handleDelete = () => {
    if (selectedCurrency) {
      // Check if currency is used in any account
      const usedInAccounts = accounts.some(a => a.currency === selectedCurrency.symbol);
      const usedInVouchers = vouchers.some(v => 
        v.currency === selectedCurrency.symbol || 
        v.debitCurrency === selectedCurrency.symbol || 
        v.creditCurrency === selectedCurrency.symbol
      );
      const usedInOpeningBalances = openingBalances.some(ob => ob.currency === selectedCurrency.symbol);
      const usedInInvoices = invoices.some(inv => inv.currency === selectedCurrency.symbol);
      const usedInExchanges = currencyExchanges.some(ce => 
        ce.fromCurrency === selectedCurrency.symbol || ce.toCurrency === selectedCurrency.symbol
      );

      if (usedInAccounts || usedInVouchers || usedInOpeningBalances || usedInInvoices || usedInExchanges) {
        toast.error(`عذراً، العملة "${selectedCurrency.name}" مستخدمة ولا يمكن حذفها`);
        return;
      }

      deleteCurrency(selectedCurrency.id);
      setSelectedCurrency(null);
      toast.success('تم حذف العملة بنجاح');
    }
  };

  const columns = [
    { 
      key: 'name', 
      header: 'اسم العملة', 
      render: (item: Currency) => item.name 
    },
    { 
      key: 'symbol', 
      header: 'الرمز', 
      render: (item: Currency) => (
        <span className="font-semibold text-primary">{item.symbol}</span>
      )
    },
  ];

  return (
    <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
      <ActionToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="بحث في العملات..."
        onAdd={() => {
          resetForm();
          setIsAdding(true);
        }}
        onEdit={selectedCurrency ? handleEdit : undefined}
        onDelete={selectedCurrency ? handleDelete : undefined}
      />

      <Dialog open={isAdding} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent dir="rtl" aria-describedby={undefined} className="w-[calc(100%-1.5rem)] max-w-xl max-h-[90dvh] overflow-y-auto p-0 gap-0 rounded-lg [&>button]:right-auto [&>button]:left-4 [&>button]:text-primary-foreground">
          <DialogHeader className="bg-primary text-primary-foreground px-6 py-5 border-b border-border">
            <DialogTitle className="text-right tracking-normal pr-0 pl-8">
              {selectedCurrency ? 'تعديل عملة' : 'إضافة عملة'}
            </DialogTitle>
          </DialogHeader>
          <form className="p-4 sm:p-6" onSubmit={(event) => { event.preventDefault(); handleSave(); }}>
            <div className="grid grid-cols-2 gap-x-3 sm:gap-x-5 gap-y-4 [&>div]:min-w-0">
              <div className="space-y-2">
                <Label htmlFor="currencyName">اسم العملة</Label>
                <Input
                  id="currencyName"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currencySymbol">رمز العملة</Label>
                <Input
                  id="currencySymbol"
                  required
                  value={formData.symbol}
                  onChange={(e) => setFormData(prev => ({ ...prev, symbol: e.target.value }))}
                  className="text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currencyFraction">الفكة</Label>
                <Input id="currencyFraction" value={formData.fractionName} onChange={(e) => setFormData(prev => ({ ...prev, fractionName: e.target.value }))} placeholder="مثل: فلس، سنت" className="text-right" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currencyType">نوع العملة</Label>
                <Select dir="rtl" value={formData.currencyType} onValueChange={(value) => {
                  if (value !== 'local' && value !== 'foreign') return;
                  setFormData(prev => ({ ...prev, currencyType: value, exchangeRate: value === 'local' ? '1' : prev.exchangeRate }));
                }}>
                  <SelectTrigger id="currencyType"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="local">محلية</SelectItem><SelectItem value="foreign">أجنبية</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="currencyRate">سعر الصرف</Label>
                <Input id="currencyRate" type="number" step="any" required readOnly={formData.currencyType === 'local'} value={formData.exchangeRate} onChange={(e) => setFormData(prev => ({ ...prev, exchangeRate: e.target.value }))} className={`text-right ${formData.currencyType === 'local' ? 'bg-muted text-muted-foreground' : ''}`} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currencyUpperLimit">الحد الأعلى</Label>
                <Input id="currencyUpperLimit" type="number" step="any" value={formData.upperLimit} onChange={(e) => setFormData(prev => ({ ...prev, upperLimit: e.target.value }))} className="text-right" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currencyLowerLimit">الحد الأدنى</Label>
                <Input id="currencyLowerLimit" type="number" step="any" value={formData.lowerLimit} onChange={(e) => setFormData(prev => ({ ...prev, lowerLimit: e.target.value }))} className="text-right" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inventoryCurrency">عملة المخزون</Label>
                <Select dir="rtl" value={formData.inventoryCurrencyId || 'none'} onValueChange={(value) => setFormData(prev => ({ ...prev, inventoryCurrencyId: value === 'none' ? '' : value }))}>
                  <SelectTrigger id="inventoryCurrency"><SelectValue placeholder="اختيار" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none"><span className="flex items-center gap-2"><Warehouse className="w-4 h-4" />اختيار</span></SelectItem>
                    {currencies.map(currency => <SelectItem key={currency.id} value={currency.id}>{currency.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-6">
              <Button type="submit" className="w-full">
                <Save className="w-4 h-4 ml-2" />
                حفظ
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Card className="flex-1 flex flex-col overflow-hidden glass-card">
        <CardHeader className="py-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Coins className="w-4 h-4 text-primary" />
            قائمة العملات ({filteredCurrencies.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollableTable
            columns={columns}
            data={filteredCurrencies}
            selectedId={selectedCurrency?.id}
            onRowClick={(item) => setSelectedCurrency(item)}
            getItemId={(item) => item.id}
            emptyTitle="لا توجد عملات"
            emptyDescription="اضغط على إضافة لإنشاء عملة جديدة"
          />
        </CardContent>
      </Card>
    </div>
  );
}

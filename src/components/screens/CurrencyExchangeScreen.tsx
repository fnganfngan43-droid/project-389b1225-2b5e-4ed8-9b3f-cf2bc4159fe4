import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ActionToolbar } from '@/components/ActionToolbar';
import { useAccounting } from '@/contexts/AccountingContext';
import { SubAccountFields } from '@/components/SubAccountFields';
import { ScrollableTable } from '@/components/ui/ScrollableTable';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, X, ArrowLeftRight } from 'lucide-react';

import { toast } from 'sonner';
import { useDuplicateReferenceCheck } from '@/hooks/useDuplicateReferenceCheck';
import { DuplicateReferenceDialog } from '@/components/DuplicateReferenceDialog';

import { CurrencyExchange } from '@/types/accounting';
import { buildExchangeDescriptions } from '@/utils/exchangeDescriptions';

export function CurrencyExchangeScreen() {
  const { accounts, groups, currencies, currencyExchanges, addCurrencyExchange, updateCurrencyExchange, deleteCurrencyExchange } = useAccounting();
  const { dialogOpen, duplicateRef, checkAndProceed, handleConfirm, handleCancel } = useDuplicateReferenceCheck();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedExchange, setSelectedExchange] = useState<CurrencyExchange | null>(null);
  const [editingExchange, setEditingExchange] = useState<CurrencyExchange | null>(null);
  const [fromRefEdited, setFromRefEdited] = useState(false);

  const filteredExchanges = currencyExchanges.filter(e => 
    e.fromAccountName.includes(searchTerm) || 
    e.toAccountName.includes(searchTerm) ||
    e.exchangeNumber.includes(searchTerm)
  );

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    exchangeNumber: String(currencyExchanges.length + 1).padStart(4, '0'),
    fromGroupName: '',
    fromAccountNumber: '',
    fromAccountName: '',
    fromAmount: '',
    fromCurrency: '',
    fromReference: '',
    toGroupName: '',
    toAccountNumber: '',
    toAccountName: '',
    toAmount: '',
    toCurrency: '',
    toReference: '',
    rate: '',
  });

  const fromAccounts = accounts.filter(a => a.groupName === formData.fromGroupName);
  const toAccounts = accounts.filter(a => a.groupName === formData.toGroupName);

  const fmt = (n: number) => (isFinite(n) && n > 0 ? String(Math.round(n * 1e6) / 1e6) : '');
  const rateOf = (sym: string) => currencies.find(c => c.symbol === sym)?.exchangeRate || 0;
  // Rate = larger currency rate / smaller currency rate
  const autoRate = (from: string, to: string) => {
    const a = rateOf(from), b = rateOf(to);
    if (!a || !b) return 0;
    return Math.max(a, b) / Math.min(a, b);
  };
  const currencyName = (sym: string) => currencies.find(c => c.symbol === sym)?.name || sym;
  // البيان التلقائي لطرفي العملية: مبتاع / وارد شراء
  const withDescriptions = (next: typeof formData) => ({
    ...next,
    ...buildExchangeDescriptions({
      fromAmount: next.fromAmount,
      toAmount: next.toAmount,
      fromCurrency: next.fromCurrency,
      toCurrency: next.toCurrency,
      rate: next.rate,
      currencyName,
    }),
  });
  const updateCurrency = (field: 'fromCurrency' | 'toCurrency', val: string) => {
    setFormData(prev => {
      const next = { ...prev, [field]: val };
      const r = autoRate(next.fromCurrency, next.toCurrency);
      const amt = parseFloat(next.fromAmount);
      return withDescriptions({ ...next, rate: fmt(r), toAmount: r && amt ? fmt(amt * r) : next.toAmount });
    });
  };
  const updateFromAmount = (val: string) => {
    setFormData(prev => {
      const r = parseFloat(prev.rate);
      const amt = parseFloat(val);
      return withDescriptions({ ...prev, fromAmount: val, toAmount: r && amt ? fmt(amt * r) : prev.toAmount });
    });
  };
  const updateToAmount = (val: string) => {
    setFormData(prev => {
      const amt = parseFloat(prev.fromAmount);
      const to = parseFloat(val);
      return withDescriptions({ ...prev, toAmount: val, rate: amt && to ? fmt(to / amt) : prev.rate });
    });
  };

  const performSave = () => {
    if (editingExchange) {
      updateCurrencyExchange(editingExchange.id, {
        date: formData.date,
        exchangeNumber: formData.exchangeNumber,
        fromAccountName: formData.fromAccountName,
        fromGroupName: formData.fromGroupName,
        fromAmount: parseFloat(formData.fromAmount),
        fromCurrency: formData.fromCurrency,
        toAccountName: formData.toAccountName,
        toGroupName: formData.toGroupName,
        toAmount: parseFloat(formData.toAmount),
        toCurrency: formData.toCurrency,
        reference: formData.fromReference,
        description: formData.toReference || 'صرف عملة',
      });
      toast.success('تم تحديث عملية الصرف بنجاح');
    } else {
      addCurrencyExchange({
        date: formData.date,
        exchangeNumber: formData.exchangeNumber,
        fromAccountName: formData.fromAccountName,
        fromGroupName: formData.fromGroupName,
        fromAmount: parseFloat(formData.fromAmount),
        fromCurrency: formData.fromCurrency,
        toAccountName: formData.toAccountName,
        toGroupName: formData.toGroupName,
        toAmount: parseFloat(formData.toAmount),
        toCurrency: formData.toCurrency,
        reference: formData.fromReference,
        description: formData.toReference || 'صرف عملة',
      });
      toast.success('تم حفظ عملية الصرف بنجاح');
    }
    resetForm();
  };

  const handleSave = () => {
    if (!formData.fromAccountName || !formData.toAccountName || !formData.fromAmount || !formData.toAmount) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    const refsToCheck = fromRefEdited && formData.fromReference ? [formData.fromReference] : [];
    const existingRefs = currencyExchanges
      .filter(e => e.id !== editingExchange?.id)
      .map(e => e.reference).filter(Boolean) as string[];
    checkAndProceed(refsToCheck, existingRefs, performSave);
  };

  const handleEdit = () => {
    if (selectedExchange) {
      setEditingExchange(selectedExchange);
      setFormData({
        date: selectedExchange.date,
        exchangeNumber: selectedExchange.exchangeNumber,
        fromGroupName: selectedExchange.fromGroupName,
        fromAccountNumber: accounts.find(a => a.accountName === selectedExchange.fromAccountName)?.accountNumber || '',
        fromAccountName: selectedExchange.fromAccountName,
        fromAmount: selectedExchange.fromAmount.toString(),
        fromCurrency: selectedExchange.fromCurrency,
        fromReference: selectedExchange.reference || '',
        toGroupName: selectedExchange.toGroupName,
        toAccountNumber: accounts.find(a => a.accountName === selectedExchange.toAccountName)?.accountNumber || '',
        toAccountName: selectedExchange.toAccountName,
        toAmount: selectedExchange.toAmount.toString(),
        toCurrency: selectedExchange.toCurrency,
        toReference: '',
        rate: selectedExchange.fromAmount ? fmt(selectedExchange.toAmount / selectedExchange.fromAmount) : '',
      });
      setFromRefEdited(false);
      setIsAdding(true);
    }
  };

  const handleDelete = () => {
    if (selectedExchange) {
      deleteCurrencyExchange(selectedExchange.id);
      setSelectedExchange(null);
      toast.success('تم حذف العملية بنجاح');
    }
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      exchangeNumber: String(currencyExchanges.length + 2).padStart(4, '0'),
      fromGroupName: '',
      fromAccountNumber: '',
      fromAccountName: '',
      fromAmount: '',
      fromCurrency: '',
      fromReference: '',
      toGroupName: '',
      toAccountNumber: '',
      toAccountName: '',
      toAmount: '',
      toCurrency: '',
      toReference: '',
      rate: '',
    });
    setIsAdding(false);
    setEditingExchange(null);
    setFromRefEdited(false);
  };

  const columns = [
    {
      key: 'exchangeNumber',
      header: 'رقم العملية',
      render: (exchange: CurrencyExchange) => (
        <span className="font-mono text-sm bg-secondary px-2 py-1 rounded">#{exchange.exchangeNumber}</span>
      ),
    },
    {
      key: 'date',
      header: 'التاريخ',
      render: (exchange: CurrencyExchange) => exchange.date,
    },
    {
      key: 'fromAccountName',
      header: 'من حساب',
      render: (exchange: CurrencyExchange) => (
        <span className="font-semibold">{exchange.fromAccountName}</span>
      ),
    },
    {
      key: 'fromAmount',
      header: 'المبلغ (من)',
      render: (exchange: CurrencyExchange) => (
        <span className="text-destructive font-bold">
          {exchange.fromAmount.toLocaleString()} {exchange.fromCurrency}
        </span>
      ),
    },
    {
      key: 'toAccountName',
      header: 'إلى حساب',
      render: (exchange: CurrencyExchange) => (
        <span className="font-semibold">{exchange.toAccountName}</span>
      ),
    },
    {
      key: 'toAmount',
      header: 'المبلغ (إلى)',
      render: (exchange: CurrencyExchange) => (
        <span className="text-success font-bold">
          {exchange.toAmount.toLocaleString()} {exchange.toCurrency}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden min-h-0">
      <div className="shrink-0 px-4 pt-2">
        <ActionToolbar
          iconLayout
          onAdd={() => setIsAdding(true)}
          onEdit={selectedExchange ? handleEdit : undefined}
          onDelete={selectedExchange ? handleDelete : undefined}
          onImport={() => toast.info('سيتم إضافة خاصية الاستيراد قريباً')}
          showDuplicate
          showCalculator
          onDuplicate={() => toast.info('سيتم إضافة هذه الخاصية قريباً')}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="بحث في عمليات الصرف..."
        />
      </div>

      {/* Scrollable Content Area - Form + Table */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* Add Form */}
        {isAdding && (
          <div className="fixed inset-0 z-50 bg-black/60 overflow-y-auto flex items-start justify-center p-4 animate-in fade-in">
          <Card className="animate-slide-up border-2 border-primary/20 w-full max-w-4xl mt-4 mb-4 shadow-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5" />
                {editingExchange ? 'تعديل عملية صرف' : 'صرف عملة جديد'}
              </div>
              <Button variant="ghost" size="icon-sm" onClick={resetForm}>
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Row 1 - Date & Number */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">التاريخ</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">رقم العملية</label>
                <Input
                  value={formData.exchangeNumber}
                  readOnly
                  className="text-left bg-secondary"
                  dir="ltr"
                />
              </div>
            </div>

            {/* FROM Section */}
            <div className="bg-primary/5 p-4 rounded-xl border border-primary/20">
              <p className="text-sm font-semibold text-primary mb-3">الطرف المحول منه</p>
              <div className="grid grid-cols-2 gap-3">
                <SubAccountFields
                  subAccountName={formData.fromGroupName}
                  analyticName={formData.fromAccountName}
                  onChange={({ subAccountName, analyticName }) => setFormData(prev => ({ ...prev, fromGroupName: subAccountName, fromAccountName: analyticName, toGroupName: subAccountName, toAccountName: analyticName }))}
                />
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">المبلغ (بعملة المصدر)</label>
                  <Input type="number" value={formData.fromAmount} onChange={(e) => updateFromAmount(e.target.value)} placeholder="0" className="text-left" dir="ltr" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">من عملة</label>
                  <Select value={formData.fromCurrency} onValueChange={(val) => updateCurrency('fromCurrency', val)}>
                    <SelectTrigger><SelectValue placeholder="من عملة" /></SelectTrigger>
                    <SelectContent>
                      {currencies.map(curr => (<SelectItem key={curr.id} value={curr.symbol}>{curr.symbol}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">إلى عملة</label>
                  <Select value={formData.toCurrency} onValueChange={(val) => updateCurrency('toCurrency', val)}>
                    <SelectTrigger><SelectValue placeholder="إلى عملة" /></SelectTrigger>
                    <SelectContent>
                      {currencies.map(curr => (<SelectItem key={curr.id} value={curr.symbol}>{curr.symbol}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">سعر الصرف</label>
                  <Input value={formData.rate} readOnly placeholder="سعر الصرف" className="text-left bg-secondary" dir="ltr" />
                </div>
                <div className="col-span-2">
                  <label className="text-sm text-muted-foreground mb-1 block">البيان</label>
                  <Input value={formData.fromReference} onChange={(e) => { setFromRefEdited(true); setFormData(prev => ({ ...prev, fromReference: e.target.value })); }} placeholder="البيان" />
                </div>
              </div>
            </div>

            {/* TO Section */}
            <div className="bg-accent/10 p-4 rounded-xl border border-accent/30">
              <p className="text-sm font-semibold text-primary mb-3">الطرف المحول إليه</p>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">الحساب</label>
                  <Input value={formData.toAccountName} readOnly placeholder="الحساب" className="bg-secondary" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">المبلغ (بعملة الوجهة)</label>
                    <Input type="number" value={formData.toAmount} onChange={(e) => updateToAmount(e.target.value)} placeholder="0" className="text-left" dir="ltr" />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">البيان</label>
                  <Input value={formData.toReference} onChange={(e) => setFormData(prev => ({ ...prev, toReference: e.target.value }))} placeholder="البيان" />
                </div>
              </div>
            </div>

            <Button onClick={handleSave} className="w-full" size="lg">
              <Save className="w-4 h-4" />
              حفظ
            </Button>
          </CardContent>
        </Card>
        </div>
        )}

        {/* Exchanges Table */}
        <div className="min-h-[300px]">
          <ScrollableTable
          data={filteredExchanges}
          columns={columns}
          onRowClick={(exchange) => setSelectedExchange(selectedExchange?.id === exchange.id ? null : exchange)}
          selectedId={selectedExchange?.id}
          getItemId={(exchange) => exchange.id}
          emptyIcon={<ArrowLeftRight className="w-12 h-12 mx-auto mb-3 opacity-30" />}
            emptyTitle="لا توجد عمليات صرف"
            emptyDescription="اضغط على 'إضافة' لإنشاء عملية صرف جديدة"
          />
        </div>
      </div>

      <DuplicateReferenceDialog
        open={dialogOpen}
        referenceNumber={duplicateRef}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
}

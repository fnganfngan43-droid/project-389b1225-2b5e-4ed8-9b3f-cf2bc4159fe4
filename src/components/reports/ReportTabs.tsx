import { ReactNode, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { useAccounting } from '@/contexts/AccountingContext';
import { avgBaseCost, loadSalesDocs, stockByWarehouse, toBaseQty, unitFactors, useInventory } from '@/utils/inventory';
import { chartBalances, ledgerEntries } from '@/utils/ledger';
import { printTableReport } from '@/utils/printService';
import { Btn, DataTable, Field, Sel, inputCls } from '@/components/inventory/kit';
import type { ChartAccount } from '@/types/accounting';

const fmt = (n: number) => Number((n || 0).toFixed(2)).toLocaleString();
const today = () => new Date().toISOString().slice(0, 10);
type Cell = string | number;

/** Filters + print button + table shared by every report tab. */
function Shell({ title, filters, columns, rows, info }: { title: string; filters: ReactNode; columns: string[]; rows: Cell[][]; info: { label: string; value: string }[] }) {
  const { settings } = useAccounting();
  const data = rows.map((r, i) => ({ id: String(i), r }));
  return <div className="flex-1 flex flex-col overflow-hidden min-h-0">
    <div className="p-2 bg-card border-b border-border grid grid-cols-2 gap-2 shrink-0">
      {filters}
      <div className="col-span-2 flex gap-2 justify-end">
        <Btn onClick={() => printTableReport({ title, info, columns, rows, settings })}><Printer className="w-4 h-4 ml-1" />طباعة</Btn>
      </div>
    </div>
    <DataTable<{ id: string; r: Cell[] }> cols={columns.map((label, i) => ({ label, render: (x: { r: Cell[] }) => typeof x.r[i] === 'number' ? fmt(x.r[i] as number) : x.r[i] }))} rows={data} />
  </div>;
}
const Txt = ({ value, onChange, type = 'text', placeholder }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) =>
  <input className={inputCls} type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />;
const useCurrencies = () => { const { currencies } = useAccounting(); return currencies.map(c => ({ value: c.symbol, label: `${c.name} (${c.symbol})` })); };

export function JournalReport() {
  const ctx = useAccounting(); const cur = useCurrencies();
  const [from, setFrom] = useState(today()); const [to, setTo] = useState(today());
  const [currency, setCurrency] = useState(''); const [docType, setDocType] = useState(''); const [q, setQ] = useState('');
  const all = useMemo(() => ledgerEntries(ctx), [ctx]);
  const list = all.filter(e => (!from || e.date >= from) && (!to || e.date <= to) && (!currency || e.currency === currency) && (!docType || e.docType === docType)
    && (!q || [e.accountName, e.subAccount, e.description, e.docNumber].some(v => v.includes(q))));
  const rows: Cell[][] = list.map(e => [e.date, e.docType, e.docNumber, e.subAccount, e.accountName, e.debit, e.credit, e.currency, e.description]);
  if (list.length) rows.push(['الإجمالي', '', '', '', '', list.reduce((s, e) => s + e.debit, 0), list.reduce((s, e) => s + e.credit, 0), currency || '', '']);
  return <Shell title="تقرير اليومية" info={[{ label: 'الفترة', value: `من ${from} إلى ${to}` }, { label: 'العملة', value: currency || 'الكل' }]}
    columns={['التاريخ', 'نوع العملية', 'رقم المستند', 'الحساب الفرعي', 'الحساب', 'مدين', 'دائن', 'العملة', 'البيان']} rows={rows}
    filters={<>
      <Field label="من تاريخ"><Txt type="date" value={from} onChange={setFrom} /></Field>
      <Field label="إلى تاريخ"><Txt type="date" value={to} onChange={setTo} /></Field>
      <Field label="العملة"><Sel value={currency} onChange={setCurrency} options={cur} placeholder="الكل" /></Field>
      <Field label="نوع العملية"><Sel value={docType} onChange={setDocType} options={['رصيد افتتاحي', 'سند', 'مبيعات', 'خصم', 'صرف عملة']} placeholder="الكل" /></Field>
      <Field label="بحث" full><Txt value={q} onChange={setQ} placeholder="اسم الحساب أو البيان أو رقم المستند" /></Field>
    </>} />;
}

export function StockBalanceReport() {
  const { data } = useInventory();
  const [wh, setWh] = useState(''); const [q, setQ] = useState(''); const [hideZero, setHideZero] = useState('لا');
  const sales = useMemo(loadSalesDocs, [data]);
  const names = data.warehouses.map(w => w.name);
  const rows: Cell[][] = [];
  data.items.filter(i => !q || i.number.includes(q) || i.name.includes(q)).forEach(item => {
    const stock = stockByWarehouse(item, data.openings, sales, wh ? [wh] : names); const cost = avgBaseCost(item, data.openings);
    Object.entries(stock).forEach(([w, qty]) => { if (hideZero === 'نعم' && !qty) return; rows.push([item.number, item.name, item.units[0]?.unit || '', w, qty, cost, qty * cost]); });
  });
  if (rows.length) rows.push(['الإجمالي', '', '', '', rows.reduce((s, r) => s + (r[4] as number), 0), '', rows.reduce((s, r) => s + (r[6] as number), 0)]);
  return <Shell title="تقرير رصيد المخزون" info={[{ label: 'المخزن', value: wh || 'الكل' }]}
    columns={['رقم الصنف', 'اسم الصنف', 'الوحدة', 'المخزن', 'الكمية', 'تكلفة الوحدة', 'إجمالي التكلفة']} rows={rows}
    filters={<>
      <Field label="المخزن"><Sel value={wh} onChange={setWh} options={names} placeholder="الكل" /></Field>
      <Field label="إخفاء الأصناف الصفرية"><Sel value={hideZero} onChange={setHideZero} options={['لا', 'نعم']} /></Field>
      <Field label="بحث عن صنف" full><Txt value={q} onChange={setQ} placeholder="رقم أو اسم الصنف" /></Field>
    </>} />;
}

function useStatement(reportType: ChartAccount['reportType']) {
  const ctx = useAccounting(); const cur = useCurrencies();
  const [currency, setCurrency] = useState(ctx.currencies[0]?.symbol || ''); const [to, setTo] = useState(today());
  const entries = useMemo(() => ledgerEntries(ctx), [ctx]);
  const bal = chartBalances(ctx.chartAccounts, entries, currency, to);
  const accounts = ctx.chartAccounts.filter(a => a.reportType === reportType).sort((a, b) => a.accountNumber.localeCompare(b.accountNumber));
  const shown = (a: ChartAccount) => (a.nature === 'دائن' ? -1 : 1) * (bal[a.accountNumber] || 0);
  const pl = ctx.chartAccounts.filter(a => a.reportType === 'أرباح وخسائر' && a.kind === 'فرعي').reduce((s, a) => s - (bal[a.accountNumber] || 0), 0);
  const filters = <>
    <Field label="العملة"><Sel value={currency} onChange={setCurrency} options={cur} /></Field>
    <Field label="حتى تاريخ"><Txt type="date" value={to} onChange={setTo} /></Field>
  </>;
  const rows: Cell[][] = accounts.map(a => [a.accountNumber, `${'  '.repeat(a.rank - 1)}${a.accountName}`, a.kind, a.nature || '', shown(a)]);
  return { rows, filters, pl, accounts, shown, bal, info: [{ label: 'العملة', value: currency }, { label: 'حتى تاريخ', value: to }] };
}
const stmtCols = ['رقم الحساب', 'اسم الحساب', 'النوع', 'الطبيعة', 'الرصيد'];

export function IncomeStatementReport() {
  const s = useStatement('أرباح وخسائر');
  return <Shell title="قائمة الدخل" info={s.info} columns={stmtCols} filters={s.filters}
    rows={[...s.rows, ['', s.pl >= 0 ? 'صافي الربح' : 'صافي الخسارة', '', '', Math.abs(s.pl)]]} />;
}

export function BalanceSheetReport() {
  const s = useStatement('ميزانية عمومية');
  const leaves = s.accounts.filter(a => a.kind === 'فرعي');
  const debit = leaves.filter(a => a.nature !== 'دائن').reduce((t, a) => t + s.shown(a), 0);
  const credit = leaves.filter(a => a.nature === 'دائن').reduce((t, a) => t + s.shown(a), 0);
  return <Shell title="الميزانية العمومية" info={s.info} columns={stmtCols} filters={s.filters}
    rows={[...s.rows, ['', 'صافي ربح/خسارة الفترة', '', 'دائن', s.pl], ['', 'إجمالي الحسابات المدينة', '', '', debit], ['', 'إجمالي الحسابات الدائنة + الربح', '', '', credit + s.pl]]} />;
}

export function PricingReport() {
  const { data } = useInventory(); const [q, setQ] = useState('');
  const sales = useMemo(loadSalesDocs, [data]);
  const rows: Cell[][] = [];
  data.items.filter(i => !q || i.number.includes(q) || i.name.includes(q)).forEach(item => {
    const base = avgBaseCost(item, data.openings); const f = unitFactors(item.units);
    item.units.forEach(u => {
      const last = [...sales].reverse().flatMap(s => s.isReturn ? [] : s.lines).find(l => l.itemNumber === item.number && l.unit === u.unit);
      const cost = base * (f[u.unit] || 1); const price = last ? last.price : 0;
      rows.push([item.number, item.name, u.unit, toBaseQty(item, u.unit, 1), cost, price, price ? price - cost : '']);
    });
  });
  return <Shell title="تقرير التسعير" info={[]} columns={['رقم الصنف', 'اسم الصنف', 'الوحدة', 'العبوة', 'تكلفة الوحدة', 'آخر سعر بيع', 'هامش الربح']} rows={rows}
    filters={<Field label="بحث عن صنف" full><Txt value={q} onChange={setQ} placeholder="رقم أو اسم الصنف" /></Field>} />;
}

export function ChartReport() {
  const { chartAccounts } = useAccounting();
  const [kind, setKind] = useState(''); const [rt, setRt] = useState(''); const [rank, setRank] = useState(''); const [q, setQ] = useState('');
  const rows: Cell[][] = chartAccounts.filter(a => (!kind || a.kind === kind) && (!rt || a.reportType === rt) && (!rank || String(a.rank) === rank) && (!q || a.accountName.includes(q) || a.accountNumber.includes(q)))
    .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
    .map(a => [a.accountNumber, a.accountName, a.rank, a.kind, a.parentNumber || '', a.reportType || '', a.nature || '', a.analyticType || '']);
  return <Shell title="تقرير الدليل المحاسبي" info={[{ label: 'النوع', value: kind || 'الكل' }]}
    columns={['رقم الحساب', 'اسم الحساب', 'المرتبة', 'النوع', 'الحساب الأب', 'نوع التقرير', 'الطبيعة', 'نوع التحليلي']} rows={rows}
    filters={<>
      <Field label="نوع الحساب"><Sel value={kind} onChange={setKind} options={['رئيسي', 'فرعي']} placeholder="الكل" /></Field>
      <Field label="نوع التقرير"><Sel value={rt} onChange={setRt} options={['ميزانية عمومية', 'أرباح وخسائر']} placeholder="الكل" /></Field>
      <Field label="المرتبة"><Sel value={rank} onChange={setRank} options={['1', '2', '3', '4', '5', '6']} placeholder="الكل" /></Field>
      <Field label="بحث"><Txt value={q} onChange={setQ} placeholder="رقم أو اسم الحساب" /></Field>
    </>} />;
}

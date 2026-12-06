import type { ChartAccount, CurrencyExchange, DiscountEntry, Invoice, OpeningBalance, Voucher } from '@/types/accounting';

export interface LedgerEntry { date: string; docType: string; docNumber: string; accountName: string; subAccount: string; debit: number; credit: number; currency: string; description: string }
export interface LedgerSource { openingBalances: OpeningBalance[]; vouchers: Voucher[]; invoices: Invoice[]; currencyExchanges: CurrencyExchange[]; discounts: DiscountEntry[] }

/** Flattens every saved operation into debit/credit lines (Receipt=Credit, Payment=Debit, Sales=Debit). */
export function ledgerEntries(s: LedgerSource): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  s.openingBalances.forEach(o => out.push({ date: o.date, docType: 'رصيد افتتاحي', docNumber: '', accountName: o.accountName, subAccount: '', debit: +o.debit || 0, credit: +o.credit || 0, currency: o.currency, description: 'رصيد افتتاحي' }));
  s.vouchers.forEach(v => {
    const t = v.voucherNumber;
    if (v.debitAccountName) out.push({ date: v.date, docType: 'سند', docNumber: t, accountName: v.debitAccountName, subAccount: v.debitGroupName || '', debit: +v.debitAmount || 0, credit: 0, currency: v.debitCurrency, description: v.debitDescription || '' });
    if (v.creditAccountName) out.push({ date: v.date, docType: 'سند', docNumber: t, accountName: v.creditAccountName, subAccount: v.creditGroupName || '', debit: 0, credit: +v.creditAmount || 0, currency: v.creditCurrency, description: v.creditDescription || '' });
  });
  s.invoices.forEach(i => out.push({ date: i.date, docType: 'مبيعات', docNumber: i.invoiceNumber, accountName: i.accountName, subAccount: i.groupName || '', debit: +i.amount || 0, credit: 0, currency: i.currency, description: i.description || '' }));
  s.discounts.forEach(d => out.push({ date: d.date, docType: 'خصم', docNumber: d.discountNumber, accountName: d.accountName, subAccount: d.groupName || '', debit: 0, credit: +d.amount || 0, currency: d.currency, description: d.description || '' }));
  s.currencyExchanges.forEach(x => {
    out.push({ date: x.date, docType: 'صرف عملة', docNumber: x.exchangeNumber, accountName: x.fromAccountName, subAccount: x.fromGroupName || '', debit: 0, credit: +x.fromAmount || 0, currency: x.fromCurrency, description: x.description || '' });
    out.push({ date: x.date, docType: 'صرف عملة', docNumber: x.exchangeNumber, accountName: x.toAccountName, subAccount: x.toGroupName || '', debit: +x.toAmount || 0, credit: 0, currency: x.toCurrency, description: x.description || '' });
  });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Debit-minus-credit per chart account number for one currency, rolled up to parent accounts. */
export function chartBalances(chart: ChartAccount[], entries: LedgerEntry[], currency: string, toDate?: string): Record<string, number> {
  const byName = new Map(chart.map(a => [a.accountName, a]));
  const bal: Record<string, number> = {};
  entries.filter(e => e.currency === currency && (!toDate || e.date <= toDate)).forEach(e => {
    let acc = byName.get(e.subAccount) || byName.get(e.accountName);
    const amount = e.debit - e.credit;
    const seen = new Set<string>();
    while (acc && !seen.has(acc.accountNumber)) {
      seen.add(acc.accountNumber);
      bal[acc.accountNumber] = (bal[acc.accountNumber] || 0) + amount;
      acc = acc.parentNumber ? chart.find(a => a.accountNumber === acc!.parentNumber) : undefined;
    }
  });
  return bal;
}

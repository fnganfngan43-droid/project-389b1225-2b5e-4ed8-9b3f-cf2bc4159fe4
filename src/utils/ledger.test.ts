import { describe, expect, it } from 'vitest';
import { chartBalances, ledgerEntries } from './ledger';
import type { ChartAccount } from '@/types/accounting';

const chart = [
  { id: '1', rank: 1, kind: 'رئيسي', accountName: 'الأصول', accountNumber: '1' },
  { id: '2', rank: 2, kind: 'فرعي', accountName: 'العملاء', accountNumber: '11', parentNumber: '1' },
] as ChartAccount[];

describe('ledger', () => {
  it('receipt credits the account, sale debits it, and balances roll up to parents', () => {
    const e = ledgerEntries({ openingBalances: [], currencyExchanges: [], discounts: [],
      invoices: [{ id: 'i', invoiceNumber: '1', date: '2026-01-01', accountName: 'أحمد', groupName: 'العملاء', amount: 100, currency: 'ر.ي', type: 'credit', description: '' }],
      vouchers: [{ id: 'v', voucherNumber: '1', date: '2026-01-02', debitAccountName: '', debitGroupName: '', debitAmount: 0, debitCurrency: 'ر.ي', creditAccountName: 'أحمد', creditGroupName: 'العملاء', creditAmount: 30, creditCurrency: 'ر.ي' } as any] });
    expect(e.map(x => [x.debit, x.credit])).toEqual([[100, 0], [0, 30]]);
    expect(chartBalances(chart, e, 'ر.ي')).toEqual({ '11': 70, '1': 70 });
    expect(chartBalances(chart, e, '$')).toEqual({});
  });
});

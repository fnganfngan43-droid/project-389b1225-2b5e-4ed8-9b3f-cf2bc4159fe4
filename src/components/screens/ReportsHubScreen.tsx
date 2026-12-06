import { useState } from 'react';
import { ArrowRight, FileText, CalendarDays, Boxes, ArrowLeftRight, TrendingUp, Scale, Tags, FolderTree } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ReportsScreen } from '@/components/screens/ReportsScreen';
import { MovementTab } from '@/components/inventory/MovementTab';
import { BalanceSheetReport, ChartReport, IncomeStatementReport, JournalReport, PricingReport, StockBalanceReport } from '@/components/reports/ReportTabs';

const tabs = [
  { id: 'statement', label: 'تقرير كشف', icon: FileText, el: <ReportsScreen /> },
  { id: 'journal', label: 'تقارير اليومية', icon: CalendarDays, el: <JournalReport /> },
  { id: 'stock', label: 'رصيد المخزون', icon: Boxes, el: <StockBalanceReport /> },
  { id: 'movement', label: 'حركة المخزون', icon: ArrowLeftRight, el: <MovementTab /> },
  { id: 'income', label: 'قائمة الدخل', icon: TrendingUp, el: <IncomeStatementReport /> },
  { id: 'balance', label: 'الميزانية العمومية', icon: Scale, el: <BalanceSheetReport /> },
  { id: 'pricing', label: 'تقرير التسعير', icon: Tags, el: <PricingReport /> },
  { id: 'chart', label: 'تقرير الدليل المحاسبي', icon: FolderTree, el: <ChartReport /> },
];

export function ReportsHubScreen({ onBack }: { onBack: () => void }) {
  const [active, setActive] = useState('statement');
  const [visited, setVisited] = useState(new Set([active]));
  const open = (id: string) => { setActive(id); setVisited(v => new Set(v).add(id)); };
  const current = tabs.find(t => t.id === active)!;
  return <div className="flex-1 flex flex-col overflow-hidden min-h-0">
    <div className="bg-card border-b-2 border-border shadow-soft px-4 py-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold text-foreground">التقارير - {current.label}</h2>
      <Button variant="outline" size="sm" onClick={onBack} className="min-h-[44px] gap-2"><ArrowRight className="w-4 h-4" />رجوع</Button>
    </div>
    <div className="bg-card border-b border-border flex overflow-x-auto py-2 px-2 gap-2 shrink-0">
      {tabs.map(t => { const Icon = t.icon; const on = active === t.id; return (
        <button key={t.id} onClick={() => open(t.id)} className={cn('flex flex-col items-center min-w-[90px] px-3 py-3 rounded-xl', on ? 'gradient-primary text-primary-foreground shadow-glow' : 'bg-secondary text-secondary-foreground')}>
          <Icon className="w-5 h-5 mb-1" /><span className="text-xs font-medium whitespace-nowrap">{t.label}</span>
        </button>); })}
    </div>
    <main className="flex-1 flex flex-col overflow-hidden min-h-0">
      {tabs.filter(t => visited.has(t.id)).map(t => <div key={t.id} className={cn('flex-1 flex flex-col overflow-hidden min-h-0', active !== t.id && 'hidden')}>{t.el}</div>)}
    </main>
  </div>;
}


import React, { useState, useEffect } from 'react';
import { TransactionType, Sale, Purchase, Expense, AccountingState } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import LedgerTable from './components/LedgerTable';
import MonthlyReports from './components/MonthlyReports';
import AIInsights from './components/AIInsights';
import { PrinterIcon, Download, Smartphone, HelpCircle, FileSpreadsheet, Monitor } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [state, setState] = useState<AccountingState>(() => {
    const saved = localStorage.getItem('accounting_data');
    if (saved) return JSON.parse(saved);
    return { sales: [], purchases: [], expenses: [] };
  });

  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkStandalone = () => {
      const isStandaloneMode = 
        window.matchMedia('(display-mode: standalone)').matches || 
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://');
      
      setIsStandalone(isStandaloneMode);
    };
    
    checkStandalone();

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = (e: MediaQueryListEvent) => setIsStandalone(e.matches);
    
    try {
      mediaQuery.addEventListener('change', handleMediaChange);
    } catch (e) {
      mediaQuery.addListener(handleMediaChange);
    }

    const isIosDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIosDevice);

    const beforeInstallHandler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', beforeInstallHandler);

    const appInstalledHandler = () => {
      setIsStandalone(true);
      setInstallPrompt(null);
      console.log('App installed successfully');
    };
    window.addEventListener('appinstalled', appInstalledHandler);

    return () => {
      try {
        mediaQuery.removeEventListener('change', handleMediaChange);
      } catch (e) {
        mediaQuery.removeListener(handleMediaChange);
      }
      window.removeEventListener('beforeinstallprompt', beforeInstallHandler);
      window.removeEventListener('appinstalled', appInstalledHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } else if (isIOS) {
      alert("📲 لتثبيت التطبيق على آيفون:\n\n1. اضغط على زر 'مشاركة' (Share) في أسفل المتصفح (سفاري).\n2. اسحب للقائمة واختر 'إضافة إلى الشاشة الرئيسية' (Add to Home Screen).");
    } else {
      alert("💻 لتثبيت التطبيق على سطح المكتب:\n\n1. انقر على أيقونة التثبيت (🖥️+) في شريط العنوان أعلى المتصفح.\n2. اضغط على 'تثبيت' (Install).\n\nهذا سيسمح لك بفتح النظام بنقرة واحدة من سطح المكتب.");
    }
  };

  useEffect(() => {
    localStorage.setItem('accounting_data', JSON.stringify(state));
  }, [state]);

  const addSale = (sale: Omit<Sale, 'id' | 'total'>) => {
    const newSale: Sale = {
      ...sale,
      id: crypto.randomUUID(),
      total: sale.cash + sale.visa
    };
    setState(prev => ({ ...prev, sales: [...prev.sales, newSale] }));
  };

  const addPurchase = (purchase: Omit<Purchase, 'id'>) => {
    const newPurchase: Purchase = {
      ...purchase,
      id: crypto.randomUUID()
    };
    setState(prev => ({ ...prev, purchases: [...prev.purchases, newPurchase] }));
  };

  const addExpense = (expense: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...expense,
      id: crypto.randomUUID()
    };
    setState(prev => ({ ...prev, expenses: [...prev.expenses, newExpense] }));
  };

  const deleteItem = (type: TransactionType, id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
    setState(prev => {
      switch (type) {
        case TransactionType.SALE:
          return { ...prev, sales: prev.sales.filter(i => i.id !== id) };
        case TransactionType.PURCHASE:
          return { ...prev, purchases: prev.purchases.filter(i => i.id !== id) };
        case TransactionType.EXPENSE:
          return { ...prev, expenses: prev.expenses.filter(i => i.id !== id) };
        default:
          return prev;
      }
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = {
      sales: ['التاريخ', 'كاش', 'فيزا', 'الإجمالي', 'التوقيع'],
      purchases: ['التاريخ', 'الصنف', 'الكمية', 'المبلغ', 'التوقيع'],
      expenses: ['التاريخ', 'بيان الصرف', 'المبلغ', 'التوقيع']
    };

    let csvContent = '\uFEFF'; 

    csvContent += 'سجل المبيعات\n';
    csvContent += headers.sales.join(',') + '\n';
    state.sales.forEach(s => {
      csvContent += `${s.date},${s.cash},${s.visa},${s.total},"${s.signature || ''}"\n`;
    });
    csvContent += '\n';

    csvContent += 'سجل المشتريات\n';
    csvContent += headers.purchases.join(',') + '\n';
    state.purchases.forEach(p => {
      csvContent += `${p.date},"${p.item}",${p.quantity},${p.amount},"${p.signature || ''}"\n`;
    });
    csvContent += '\n';

    csvContent += 'سجل المصروفات\n';
    csvContent += headers.expenses.join(',') + '\n';
    state.expenses.forEach(e => {
      csvContent += `${e.date},"${e.description}",${e.amount},"${e.signature || ''}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    
    link.setAttribute('href', url);
    link.setAttribute('download', `بيانات_المحاسبة_${dateStr}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex bg-gray-50 text-gray-800">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 no-print gap-4">
          <div>
            <h1 className="text-2xl font-bold text-indigo-900">نظام المحاسبة الذكي</h1>
            <p className="text-gray-500">أدر مشروعك الصغير بكل سهولة ودقة</p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {!isStandalone && (
              <button 
                onClick={handleInstall}
                className="group flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white border-0 px-5 py-2.5 rounded-xl hover:shadow-lg transition-all active:scale-95 animate-pulse hover:animate-none"
                title="تثبيت كتطبيق لسهولة الوصول"
              >
                {installPrompt ? <Monitor size={20} className="group-hover:scale-110 transition-transform"/> : (isIOS ? <Smartphone size={20}/> : <Download size={20}/>)}
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-[10px] opacity-80 uppercase font-bold tracking-wider">نقرة واحدة للتثبيت</span>
                  <span className="font-bold">تثبيت التطبيق</span>
                </div>
              </button>
            )}

            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl hover:bg-gray-50 transition-all shadow-sm text-green-700 hover:border-green-300"
              title="تصدير البيانات إلى ملف CSV"
            >
              <FileSpreadsheet size={20} />
              <span className="hidden sm:inline font-medium">تصدير CSV</span>
            </button>

            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl hover:bg-gray-50 transition-all shadow-sm"
            >
              <PrinterIcon size={20} />
              <span className="hidden sm:inline font-medium">طباعة</span>
            </button>
            <AIInsights data={state} />
          </div>
        </header>

        <div className="max-w-7xl mx-auto">
          {activeTab === 'dashboard' && <Dashboard state={state} />}
          
          {activeTab === 'sales' && (
            <LedgerTable 
              title="سجل المبيعات"
              type={TransactionType.SALE}
              data={state.sales}
              onAdd={addSale}
              onDelete={(id) => deleteItem(TransactionType.SALE, id)}
            />
          )}

          {activeTab === 'purchases' && (
            <LedgerTable 
              title="سجل المشتريات"
              type={TransactionType.PURCHASE}
              data={state.purchases}
              onAdd={addPurchase}
              onDelete={(id) => deleteItem(TransactionType.PURCHASE, id)}
            />
          )}

          {activeTab === 'expenses' && (
            <LedgerTable 
              title="سجل المصروفات"
              type={TransactionType.EXPENSE}
              data={state.expenses}
              onAdd={addExpense}
              onDelete={(id) => deleteItem(TransactionType.EXPENSE, id)}
            />
          )}

          {activeTab === 'reports' && (
            <MonthlyReports state={state} />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;

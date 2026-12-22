import { useContext, useEffect, useMemo, useState } from 'react';
import { Banknote, CalendarDays, ChartNoAxesCombined, Package, Plus, Trash2, Wallet } from 'lucide-react';
import { Context } from '../Context/ContextProvider';
import { useBusinessLedger, useCreateLedgerEntry, useDeleteLedgerEntry, useUpdateLedgerBalances } from '../api/useBusinessLedger';

const money = value => `৳${Number(value || 0).toLocaleString('en-BD')}`;
const today = () => new Date().toISOString().slice(0, 10);
const blankEntry = () => ({ date: today(), product: '', sold: '', buyPrice: '', sellPrice: '', expense: '0', stock: '', note: '' });

const BusinessLedgerPage = () => {
  const { shop } = useContext(Context);
  const [form, setForm] = useState(blankEntry);
  const [month, setMonth] = useState(today().slice(0, 7));
  const [activeTab, setActiveTab] = useState('sale');
  const { data, isLoading, isError } = useBusinessLedger(shop?._id, month);
  const createEntry = useCreateLedgerEntry();
  const deleteEntry = useDeleteLedgerEntry();
  const updateBalances = useUpdateLedgerBalances();
  const entries = data?.entries || [];
  const balances = data?.balances || { receivable: 0, payable: 0 };
  const receivable = Number(balances.receivable) || 0;
  const payable = Number(balances.payable) || 0;
  const [balanceForm, setBalanceForm] = useState({ receivable: 0, payable: 0 });

  useEffect(() => setBalanceForm({ receivable, payable }), [receivable, payable]);

  const totals = useMemo(() => entries.reduce((sum, item) => {
    const sold = Number(item.sold) || 0;
    const buy = Number(item.buyPrice) || 0;
    const sell = Number(item.sellPrice) || 0;
    const expense = Number(item.expense) || 0;
    sum.sold += sold;
    sum.invest += sold * buy;
    sum.revenue += sold * sell;
    sum.expenses += expense;
    sum.profit += sold * (sell - buy) - expense;
    sum.stock += Number(item.stock) || 0;
    return sum;
  }, { sold: 0, invest: 0, revenue: 0, expenses: 0, profit: 0, stock: 0 }), [entries]);

  const addEntry = async event => {
    event.preventDefault();
    if (!shop?._id || !form.product.trim()) return;
    await createEntry.mutateAsync({
      shopId: shop._id,
      ...form,
      sold: Number(form.sold) || 0,
      buyPrice: Number(form.buyPrice) || 0,
      sellPrice: Number(form.sellPrice) || 0,
      expense: Number(form.expense) || 0,
      stock: Number(form.stock) || 0,
    });
    setMonth(form.date.slice(0, 7));
    setForm(blankEntry());
    setActiveTab('sale');
  };

  const saveBalances = () => updateBalances.mutate({ shopId: shop._id, ...balanceForm });
  const card = (label, value, icon, tone = 'text-(--color-primary)') => (
    <div className="rounded-2xl border border-(--color-border-light) bg-(--color-base-100) p-4">
      <div className="flex items-center justify-between"><span className="text-sm text-(--color-text-muted)">{label}</span><span className={tone}>{icon}</span></div>
      <div className="mt-3 text-2xl font-bold text-(--color-base-content)">{value}</div>
    </div>
  );
  const inputClass = 'mt-1 w-full rounded-xl border border-(--color-border-light) bg-(--color-base-200) p-3 text-(--color-base-content) outline-none focus:border-(--color-primary)';
  const tabs = [{ id: 'sale', label: 'Sale' }, { id: 'costs', label: 'Costs & stock' }, { id: 'notes', label: 'Notes' }];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8 text-(--color-base-content)">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold tracking-widest text-(--color-primary)">BUSINESS</p><h1 className="mt-1 text-2xl font-bold md:text-3xl">Business ledger</h1><p className="mt-1 text-sm text-(--color-text-muted)">Track sales, costs, stock and balances by month.</p></div>
        <label className="flex items-center gap-2 self-start rounded-xl border border-(--color-border-light) bg-(--color-base-100) px-3 py-2 text-sm sm:self-auto"><CalendarDays size={17}/><input aria-label="Select month" type="month" value={month} onChange={event => setMonth(event.target.value)} className="bg-transparent outline-none"/></label>
      </header>

      {!shop?._id && <div className="rounded-xl border border-(--color-border-light) bg-(--color-base-100) p-4">Shop information is unavailable. Please sign in again.</div>}
      {isError && <div className="rounded-xl border border-(--color-error)/30 bg-(--color-error)/10 p-4 text-(--color-error)">Could not load ledger data. Check that the business ledger API is available.</div>}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card('Sales revenue', money(totals.revenue), <Banknote size={19}/>)}
        {card('Estimated profit', money(totals.profit), <ChartNoAxesCombined size={19}/>, totals.profit < 0 ? 'text-(--color-error)' : 'text-(--color-success)')}
        {card('Expenses', money(totals.expenses), <Wallet size={19}/>, 'text-(--color-warning)')}
        {card('Units sold', `${totals.sold} pcs`, <Package size={19}/>)}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-2xl border border-(--color-border-light) bg-(--color-base-100) p-4 md:p-5">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold">Add daily entry</h2><p className="text-sm text-(--color-text-muted)">Enter one product and its daily figures.</p></div><span className="rounded-lg bg-(--color-accent) px-2.5 py-1 text-xs font-semibold text-(--color-secondary)">Step {tabs.findIndex(tab => tab.id === activeTab) + 1} of 3</span></div>
          <div className="mb-4 grid grid-cols-3 rounded-xl bg-(--color-base-200) p-1">{tabs.map(tab => <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`rounded-lg px-2 py-2 text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-(--color-base-100) text-(--color-primary) shadow-sm' : 'text-(--color-text-muted)'}`}>{tab.label}</button>)}</div>
          <form onSubmit={addEntry}>
            {activeTab === 'sale' && <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Date<input required type="date" value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} className={inputClass}/></label><label className="text-sm">Product name<input required value={form.product} onChange={event => setForm({ ...form, product: event.target.value })} placeholder="Enter any product" className={inputClass}/></label><label className="text-sm">Quantity sold<input type="number" min="0" value={form.sold} onChange={event => setForm({ ...form, sold: event.target.value })} placeholder="0" className={inputClass}/></label><label className="text-sm">Selling price per unit<input type="number" min="0" value={form.sellPrice} onChange={event => setForm({ ...form, sellPrice: event.target.value })} placeholder="৳ 0" className={inputClass}/></label></div>}
            {activeTab === 'costs' && <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Purchase cost per unit<input type="number" min="0" value={form.buyPrice} onChange={event => setForm({ ...form, buyPrice: event.target.value })} placeholder="৳ 0" className={inputClass}/></label><label className="text-sm">Other expenses<input type="number" min="0" value={form.expense} onChange={event => setForm({ ...form, expense: event.target.value })} placeholder="৳ 0" className={inputClass}/></label><label className="text-sm sm:col-span-2">Closing stock (units)<input type="number" min="0" value={form.stock} onChange={event => setForm({ ...form, stock: event.target.value })} placeholder="0" className={inputClass}/></label></div>}
            {activeTab === 'notes' && <label className="text-sm">Entry note<textarea rows="4" value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} placeholder="Optional details about this entry" className={inputClass}/></label>}
            <div className="mt-4 flex justify-between gap-2"><button type="button" disabled={activeTab === 'sale'} onClick={() => setActiveTab(tabs[Math.max(0, tabs.findIndex(tab => tab.id === activeTab) - 1)].id)} className="rounded-xl border border-(--color-border-light) px-4 py-2.5 text-sm font-semibold disabled:opacity-40">Back</button>{activeTab !== 'notes' ? <button type="button" onClick={() => setActiveTab(tabs[tabs.findIndex(tab => tab.id === activeTab) + 1].id)} className="rounded-xl bg-(--color-base-300) px-4 py-2.5 text-sm font-semibold">Continue</button> : <button disabled={createEntry.isPending || !shop?._id} className="flex items-center gap-2 rounded-xl bg-(--color-primary) px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Plus size={17}/>{createEntry.isPending ? 'Saving…' : 'Save entry'}</button>}</div>
          </form>
        </section>

        <section className="rounded-2xl border border-(--color-border-light) bg-(--color-base-100) p-4 md:p-5"><h2 className="text-lg font-bold">Balances</h2><p className="mb-4 mt-1 text-sm text-(--color-text-muted)">Keep track of money owed to you and money you owe.</p><label className="mb-3 block text-sm">Receivable<input type="number" min="0" value={balanceForm.receivable} onChange={event => setBalanceForm({ ...balanceForm, receivable: Number(event.target.value) || 0 })} className={inputClass}/></label><label className="mb-3 block text-sm">Payable<input type="number" min="0" value={balanceForm.payable} onChange={event => setBalanceForm({ ...balanceForm, payable: Number(event.target.value) || 0 })} className={inputClass}/></label><button onClick={saveBalances} disabled={updateBalances.isPending || !shop?._id} className="mb-4 w-full rounded-xl bg-(--color-base-300) px-4 py-2.5 text-sm font-semibold disabled:opacity-50">{updateBalances.isPending ? 'Saving…' : 'Save balances'}</button><div className="space-y-2 rounded-xl bg-(--color-base-200) p-4 text-sm"><div className="flex justify-between"><span>Net balance</span><strong className="text-(--color-success)">{money(receivable - payable)}</strong></div><div className="flex justify-between"><span>Recorded investment</span><strong>{money(totals.invest)}</strong></div><div className="flex justify-between"><span>Closing stock total</span><strong>{totals.stock} pcs</strong></div></div></section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-(--color-border-light) bg-(--color-base-100)"><div className="flex items-center justify-between border-b border-(--color-border-light) p-4 md:p-5"><div><h2 className="text-lg font-bold">Monthly entries</h2><p className="text-sm text-(--color-text-muted)">{entries.length} entries</p></div><span className="rounded-full bg-(--color-accent) px-3 py-1 text-sm font-semibold text-(--color-secondary)">{money(totals.profit)} profit</span></div>{isLoading ? <div className="p-8 text-center text-sm text-(--color-text-muted)">Loading entries…</div> : entries.length ? <div className="divide-y divide-(--color-border-light)">{entries.map(item => { const profit = item.sold * (item.sellPrice - item.buyPrice) - item.expense; return <article key={item._id || item.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><strong>{item.product}</strong><span className="text-xs text-(--color-text-muted)">{item.date}</span></div><p className="mt-1 text-sm text-(--color-text-muted)">{item.sold} units · Cost {money(item.buyPrice)} / unit · Sale {money(item.sellPrice)} / unit · Expenses {money(item.expense)} · Stock {item.stock}{item.note ? ` · ${item.note}` : ''}</p></div><div className="flex items-center justify-between gap-4 md:justify-end"><div className="text-right"><div className="font-bold">{money(item.sold * item.sellPrice)}</div><div className={`text-sm ${profit < 0 ? 'text-(--color-error)' : 'text-(--color-success)'}`}>Profit {money(profit)}</div></div><button title="Delete entry" onClick={() => deleteEntry.mutate({ id: item._id || item.id, shopId: shop._id })} className="rounded-lg p-2 text-(--color-error) hover:bg-(--color-error)/10"><Trash2 size={17}/></button></div></article>; })}</div> : <div className="p-8 text-center text-sm text-(--color-text-muted)">No entries for this month. Add a daily entry to get started.</div>}</section>
    </div>
  );
};

export default BusinessLedgerPage;

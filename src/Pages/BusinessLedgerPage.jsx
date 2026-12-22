import { useContext, useMemo, useState } from 'react';
import { Banknote, CalendarDays, Package, Plus, Trash2 } from 'lucide-react';
import { Context } from '../Context/ContextProvider';
import { useBusinessLedger, useCreateLedgerEntry, useDeleteLedgerEntry, useUpdateLedgerBalances } from '../api/useBusinessLedger';

const money = value => `৳${Number(value || 0).toLocaleString('en-BD')}`;
const today = () => new Date().toISOString().slice(0, 10);
const isPurchase = entry => Number(entry.sold) === 0 && Number(entry.sellPrice) === 0;

const BusinessLedgerPage = () => {
  const { shop } = useContext(Context);
  const [month, setMonth] = useState(today().slice(0, 7));
  const [tab, setTab] = useState('sell');
  const [formOpen, setFormOpen] = useState(false);
  const [productForm, setProductForm] = useState({ date: today(), name: '', quantity: '', buyPrice: '' });
  const [saleForm, setSaleForm] = useState({ date: today(), product: '', quantity: '', sellPrice: '', credit: false });
  const { data, isLoading, isError } = useBusinessLedger(shop?._id, month);
  const { data: productData } = useBusinessLedger(shop?._id, undefined);
  const createEntry = useCreateLedgerEntry();
  const deleteEntry = useDeleteLedgerEntry();
  const updateBalances = useUpdateLedgerBalances();
  const entries = data?.entries || [];
  const allEntries = productData?.entries || [];
  const products = Object.values(allEntries.filter(isPurchase).reduce((result, entry) => {
    const name = entry.product;
    if (!result[name]) result[name] = { ...entry, stockIn: 0, soldAll: 0 };
    result[name].stockIn += Number(entry.stock) || 0;
    return result;
  }, {})).map(product => {
    product.soldAll = allEntries.filter(entry => entry.product === product.product && !isPurchase(entry)).reduce((sum, entry) => sum + (Number(entry.sold) || 0), 0);
    product.availableStock = Math.max(0, product.stockIn - product.soldAll);
    return product;
  }).filter(product => product.availableStock > 0);
  const balances = data?.balances || { receivable: 0, payable: 0 };
  const [balanceForm, setBalanceForm] = useState(null);
  const shownBalance = balanceForm || balances;
  const totals = useMemo(() => entries.reduce((sum, entry) => {
    const qty = Number(entry.sold) || 0;
    const sell = Number(entry.sellPrice) || 0;
    const buy = Number(entry.buyPrice) || 0;
    sum.sales += qty * sell;
    if (isPurchase(entry)) sum.invest += Number(entry.stock) * buy;
    sum.profit += qty * (sell - buy);
    sum.loss += Math.max(0, qty * (buy - sell));
    sum.credit += entry.note === 'বাকি বিক্রি' ? qty * sell : 0;
    return sum;
  }, { sales: 0, invest: 0, profit: 0, loss: 0, credit: 0 }), [entries]);

  const submitProduct = async event => {
    event.preventDefault();
    await createEntry.mutateAsync({ shopId: shop._id, date: productForm.date, product: productForm.name.trim(), sold: 0, buyPrice: Number(productForm.buyPrice), sellPrice: 0, expense: 0, stock: Number(productForm.quantity), note: 'পণ্য যোগ' });
    setMonth(productForm.date.slice(0, 7));
    setProductForm({ date: today(), name: '', quantity: '', buyPrice: '' });
  };
  const submitSale = async event => {
    event.preventDefault();
    const product = products.find(item => String(item._id) === saleForm.product || item.product === saleForm.product);
    if (!product) return;
    await createEntry.mutateAsync({ shopId: shop._id, date: saleForm.date, product: product.product, sold: 1, buyPrice: Number(product.buyPrice), sellPrice: Number(saleForm.sellPrice), expense: 0, stock: Math.max(0, Number(product.availableStock) - 1), note: saleForm.credit ? 'বাকি বিক্রি' : '' });
    setSaleForm({ date: today(), product: '', quantity: '', sellPrice: '', credit: false });
    setMonth(saleForm.date.slice(0, 7));
  };
  const [balanceOpen, setBalanceOpen] = useState(false);
  const saveBalances = () => updateBalances.mutate({ shopId: shop._id, receivable: Number(shownBalance.receivable) || 0, payable: Number(shownBalance.payable) || 0 });
  const dayGroups = entries.filter(entry => entry.sold > 0).reduce((groups, entry) => {
    groups[entry.date] ||= [];
    groups[entry.date].push(entry);
    return groups;
  }, {});
  const monthSold = entries.reduce((sum, entry) => sum + (Number(entry.sold) || 0), 0);
  const currentStock = products.reduce((sum, product) => sum + product.availableStock, 0);
  const input = 'mt-1 w-full rounded-xl border border-(--color-border-light) bg-(--color-base-200) p-3 outline-none focus:border-(--color-primary)';
  const summary = (title, value, icon, color = 'text-(--color-primary)') => <div className="rounded-2xl border border-(--color-border-light) bg-(--color-base-100) p-4"><div className="flex justify-between text-sm text-(--color-text-muted)">{title}<span className={color}>{icon}</span></div><div className="mt-2 text-2xl font-bold">{value}</div></div>;

  return <div className="mx-auto max-w-5xl space-y-5 pb-8 text-(--color-base-content)">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold tracking-widest text-(--color-primary)">PONNO KHATA</p><h1 className="mt-1 text-2xl font-bold">ব্যবসার হিসাব</h1><p className="mt-1 text-sm text-(--color-text-muted)">পণ্য যোগ করুন, প্রতিদিনের বিক্রি লিখুন, মাসের হিসাব দেখুন।</p></div><label className="flex items-center gap-2 rounded-xl border border-(--color-border-light) bg-(--color-base-100) px-3 py-2 text-sm"><CalendarDays size={17}/><input aria-label="মাস বাছাই" type="month" value={month} onChange={event => setMonth(event.target.value)} className="bg-transparent outline-none"/></label></header>
    {isError && <div className="rounded-xl border border-(--color-error)/30 bg-(--color-error)/10 p-3 text-sm text-(--color-error)">হিসাব লোড হয়নি। Backend API চালু আছে কি না দেখুন।</div>}
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">{summary('বর্তমান স্টক', `${currentStock} পিস`, <Package size={18}/>)}{summary('এই মাসে কেনা', money(totals.invest), <Banknote size={18}/>)}{summary('এই মাসে বিক্রি', `${monthSold} পিস`, <Banknote size={18}/>)}{summary('এই মাসের লাভ', money(totals.profit), <Banknote size={18}/>, 'text-(--color-success)')}{summary('এই মাসের ক্ষতি', money(totals.loss), <Banknote size={18}/>, 'text-(--color-error)')}</section>

    <section className="rounded-2xl border border-(--color-border-light) bg-(--color-base-100) p-4 md:p-5"><div className="flex items-center justify-between"><div><h2 className="font-bold">হিসাব যোগ করুন</h2><p className="text-sm text-(--color-text-muted)">কেনাকাটা বা বিক্রি</p></div><button onClick={() => setFormOpen(!formOpen)} className="flex items-center gap-2 rounded-xl bg-(--color-primary) px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16}/>{formOpen ? 'বন্ধ করুন' : 'নতুন হিসাব'}</button></div>{formOpen && <><div className="mb-4 mt-4 flex gap-2 border-b border-(--color-border-light) pb-3"><button onClick={() => setTab('sell')} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === 'sell' ? 'bg-(--color-primary) text-white' : 'bg-(--color-base-200)'}`}>দৈনিক বিক্রি</button><button onClick={() => setTab('product')} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === 'product' ? 'bg-(--color-primary) text-white' : 'bg-(--color-base-200)'}`}>পণ্য কেনা</button></div>
      {tab === 'product' ? <form onSubmit={submitProduct} className="grid gap-3 sm:grid-cols-2"><label className="text-sm">কেনার তারিখ<input required type="date" value={productForm.date} onChange={event => setProductForm({ ...productForm, date: event.target.value })} className={input}/></label><label className="text-sm">পণ্যের নাম<input required value={productForm.name} onChange={event => setProductForm({ ...productForm, name: event.target.value })} placeholder="যেমন: পানির বোতল" className={input}/></label><label className="text-sm">কয়টি কিনেছেন<input required min="1" type="number" value={productForm.quantity} onChange={event => setProductForm({ ...productForm, quantity: event.target.value })} className={input}/></label><label className="text-sm">প্রতি পিস কেনা দাম<input required min="0" type="number" value={productForm.buyPrice} onChange={event => setProductForm({ ...productForm, buyPrice: event.target.value })} placeholder="৳" className={input}/></label><button disabled={createEntry.isPending} className="sm:col-span-2 flex items-center justify-center gap-2 rounded-xl bg-(--color-primary) px-4 py-3 font-semibold text-white disabled:opacity-50"><Plus size={17}/>{createEntry.isPending ? 'সংরক্ষণ হচ্ছে…' : 'পণ্য সংরক্ষণ'}</button></form> : <form onSubmit={submitSale} className="grid gap-3 sm:grid-cols-2"><label className="text-sm">তারিখ<input required type="date" value={saleForm.date} onChange={event => setSaleForm({ ...saleForm, date: event.target.value })} className={input}/></label><label className="text-sm">পণ্য<select required value={saleForm.product} onChange={event => setSaleForm({ ...saleForm, product: event.target.value })} className={input}><option value="">পণ্য বাছাই করুন</option>{products.map(product => <option key={product._id || product.product} value={product._id || product.product}>{product.product} · {product.availableStock} পিস</option>)}</select></label><label className="text-sm sm:col-span-2">বিক্রির দাম<input required min="0" type="number" value={saleForm.sellPrice} onChange={event => setSaleForm({ ...saleForm, sellPrice: event.target.value })} placeholder="এই বিক্রির দাম লিখুন" className={input}/></label><label className="flex items-center gap-2 rounded-xl bg-(--color-base-200) p-3 text-sm"><input type="checkbox" checked={saleForm.credit} onChange={event => setSaleForm({ ...saleForm, credit: event.target.checked })}/>বাকিতে বিক্রি</label><button disabled={createEntry.isPending || !products.length} className="flex items-center justify-center gap-2 rounded-xl bg-(--color-primary) px-4 py-3 font-semibold text-white disabled:opacity-50"><Plus size={17}/>{createEntry.isPending ? 'যোগ হচ্ছে…' : 'বিক্রি যোগ করুন'}</button></form>}</>}
    </section>

    <section className="rounded-2xl border border-(--color-border-light) bg-(--color-base-100)"><button onClick={() => setBalanceOpen(!balanceOpen)} className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold">পাওনা ও দেনা<span>{balanceOpen ? '−' : '+'}</span></button>{balanceOpen && <div className="border-t border-(--color-border-light) p-4"><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">আমার পাওনা<input type="number" min="0" value={shownBalance.receivable} onChange={event => setBalanceForm({ ...shownBalance, receivable: event.target.value })} className={input}/></label><label className="text-sm">আমার দেনা<input type="number" min="0" value={shownBalance.payable} onChange={event => setBalanceForm({ ...shownBalance, payable: event.target.value })} className={input}/></label></div><button onClick={saveBalances} className="mt-3 rounded-xl bg-(--color-base-300) px-4 py-2 text-sm font-semibold">সংরক্ষণ</button></div>}</section>

    <section className="overflow-hidden rounded-2xl border border-(--color-border-light) bg-(--color-base-100)"><div className="border-b border-(--color-border-light) p-4"><h2 className="font-bold">এই মাসের কেনাকাটা</h2><p className="text-sm text-(--color-text-muted)">{entries.filter(isPurchase).length}টি কেনাকাটা · মোট {money(totals.invest)}</p></div>{entries.filter(isPurchase).length ? <div className="divide-y divide-(--color-border-light)">{entries.filter(isPurchase).map(entry => <div key={entry._id} className="flex items-center justify-between gap-3 px-4 py-3"><div><div className="font-semibold">{entry.product} <span className="text-xs font-normal text-(--color-text-muted)">{entry.date}</span></div><p className="text-sm text-(--color-text-muted)">{entry.stock} পিস × {money(entry.buyPrice)} = {money(entry.stock * entry.buyPrice)}</p></div><button title="পণ্য ও সংশ্লিষ্ট হিসাব মুছুন" onClick={() => deleteEntry.mutate({ id: entry._id, shopId: shop._id })} className="rounded-lg p-2 text-(--color-error) hover:bg-(--color-error)/10"><Trash2 size={17}/></button></div>)}</div> : <p className="p-6 text-center text-sm text-(--color-text-muted)">এই মাসে কেনাকাটা নেই।</p>}</section>
    <section className="overflow-hidden rounded-2xl border border-(--color-border-light) bg-(--color-base-100)"><div className="flex items-center justify-between border-b border-(--color-border-light) p-4"><div><h2 className="font-bold">দিন অনুযায়ী বিক্রি</h2><p className="text-sm text-(--color-text-muted)">{monthSold}টি পিস বিক্রি</p></div><Package className="text-(--color-primary)" size={19}/></div>{isLoading ? <p className="p-5 text-sm text-(--color-text-muted)">লোড হচ্ছে…</p> : Object.keys(dayGroups).length ? <div className="divide-y divide-(--color-border-light)">{Object.entries(dayGroups).sort(([a], [b]) => a.localeCompare(b)).map(([date, dayEntries]) => <div key={date} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-5"><span className="min-w-28 text-sm font-semibold">{date.split('-').reverse().join('/')}</span><span className="text-sm text-(--color-text-muted)">{dayEntries.map(entry => entry.sellPrice).join(' + ')}</span><strong className="sm:ml-auto">{money(dayEntries.reduce((sum, entry) => sum + Number(entry.sellPrice), 0))}</strong></div>)}</div> : <p className="p-8 text-center text-sm text-(--color-text-muted)">এই মাসে বিক্রির হিসাব নেই।</p>}</section>
  </div>;
};

export default BusinessLedgerPage;

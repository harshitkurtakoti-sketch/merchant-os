'use client';

import { useState } from 'react';
import { Plus, X, CheckCircle2 } from 'lucide-react';

interface QuickCreateModalProps {
  businessId?: string;
  onSuccess?: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function QuickCreateModal({ businessId, onSuccess, isOpen, onClose }: QuickCreateModalProps) {
  const [activeTab, setActiveTab] = useState<'transaction' | 'product' | 'receivable'>('transaction');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [txnType, setTxnType] = useState<'income' | 'expense'>('income');
  const [txnCategory, setTxnCategory] = useState('Sales');
  const [txnAmount, setTxnAmount] = useState('');
  const [txnCounterparty, setTxnCounterparty] = useState('');
  const [txnPaymentMethod, setTxnPaymentMethod] = useState('upi');

  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategory, setProdCategory] = useState('Staples');
  const [prodCostPrice, setProdCostPrice] = useState('');
  const [prodSellingPrice, setProdSellingPrice] = useState('');

  const [recType, setRecType] = useState<'receivable' | 'payable'>('receivable');
  const [recInvoiceRef, setRecInvoiceRef] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCounterparty, setRecCounterparty] = useState('');
  const [recDueDate, setRecDueDate] = useState('');

  if (!isOpen) return null;

  const handleSubmitTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txnAmount) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/business/${businessId}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: txnType,
          category: txnCategory,
          amount: Number(txnAmount),
          counterparty: txnCounterparty || 'General Counterparty',
          payment_method: txnPaymentMethod,
          transaction_date: new Date().toISOString(),
        }),
      });
      if (res.ok) {
        setSuccessMsg('Transaction committed. Twin models recomputed live!');
        setTimeout(() => {
          setSuccessMsg('');
          onSuccess?.();
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodSellingPrice) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/business/${businessId}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: prodName,
          sku: prodSku || `SKU-${Math.floor(Math.random() * 9000 + 1000)}`,
          category: prodCategory,
          cost_price: Number(prodCostPrice || 0),
          selling_price: Number(prodSellingPrice),
        }),
      });
      if (res.ok) {
        setSuccessMsg('Product added. True Contribution Margins updated!');
        setTimeout(() => {
          setSuccessMsg('');
          onSuccess?.();
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReceivable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recAmount || !recInvoiceRef) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/business/${businessId}/receivables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: recType,
          invoice_ref: recInvoiceRef,
          amount: Number(recAmount),
          counterparty: recCounterparty || 'Customer / Supplier',
          due_date: recDueDate || new Date(Date.now() + 14 * 86400000).toISOString(),
        }),
      });
      if (res.ok) {
        setSuccessMsg(`${recType === 'receivable' ? 'Receivable' : 'Payable'} logged. Working capital updated!`);
        setTimeout(() => {
          setSuccessMsg('');
          onSuccess?.();
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans overflow-y-auto">
      <div className="bg-white border border-[#E8E5DD] rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 my-auto text-[#13221C]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3.5">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-[#0B2A20]">
            <Plus className="w-5 h-5 text-[#059669] shrink-0" />
            <span>Record Business Entry</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#6B7280] hover:text-[#0B2A20] hover:bg-[#F3F3ED] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-[#F3F3ED] p-1 rounded-xl font-numeral text-xs font-bold border border-[#E8E5DD]">
          <button
            onClick={() => setActiveTab('transaction')}
            className={`py-2 rounded-lg transition-all ${activeTab === 'transaction' ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs' : 'text-[#6B7280] hover:text-[#0B2A20]'}`}
          >
            Transaction
          </button>
          <button
            onClick={() => setActiveTab('product')}
            className={`py-2 rounded-lg transition-all ${activeTab === 'product' ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs' : 'text-[#6B7280] hover:text-[#0B2A20]'}`}
          >
            Product SKU
          </button>
          <button
            onClick={() => setActiveTab('receivable')}
            className={`py-2 rounded-lg transition-all ${activeTab === 'receivable' ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs' : 'text-[#6B7280] hover:text-[#0B2A20]'}`}
          >
            Due / Invoice
          </button>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-numeral font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" /> {successMsg}
          </div>
        )}

        {/* Tab 1: Transaction */}
        {activeTab === 'transaction' && (
          <form onSubmit={handleSubmitTransaction} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Entry Type</label>
                <select
                  value={txnType}
                  onChange={e => setTxnType(e.target.value as 'income' | 'expense')}
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-medium"
                >
                  <option value="income">Income (Sale / Collection)</option>
                  <option value="expense">Expense (Purchase / OpEx)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Amount (₹)</label>
                <input
                  type="number"
                  value={txnAmount}
                  onChange={e => setTxnAmount(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral font-bold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Category</label>
                <input
                  type="text"
                  value={txnCategory}
                  onChange={e => setTxnCategory(e.target.value)}
                  placeholder="e.g. Sales, Rent, Inventory"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20]"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Payment Method</label>
                <select
                  value={txnPaymentMethod}
                  onChange={e => setTxnPaymentMethod(e.target.value)}
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-medium"
                >
                  <option value="upi">UPI / Instant Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="bank_transfer">Bank Transfer / NEFT</option>
                  <option value="cod">Cash on Delivery</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[#4B5563] font-bold mb-1">Counterparty (Customer / Supplier)</label>
              <input
                type="text"
                value={txnCounterparty}
                onChange={e => setTxnCounterparty(e.target.value)}
                placeholder="e.g. Shree Laxmi Wholesalers, Walk-in"
                className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-md active:scale-[0.98] mt-2"
            >
              {loading ? 'Committing...' : 'Commit Transaction Entry'}
            </button>
          </form>
        )}

        {/* Tab 2: Product */}
        {activeTab === 'product' && (
          <form onSubmit={handleSubmitProduct} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#4B5563] font-bold mb-1">Product Title</label>
              <input
                type="text"
                value={prodName}
                onChange={e => setProdName(e.target.value)}
                placeholder="e.g. Basmati Rice 25kg"
                className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1">SKU Identifier</label>
                <input
                  type="text"
                  value={prodSku}
                  onChange={e => setProdSku(e.target.value)}
                  placeholder="e.g. RICE-25KG"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Category</label>
                <input
                  type="text"
                  value={prodCategory}
                  onChange={e => setProdCategory(e.target.value)}
                  placeholder="e.g. Grains &amp; Staples"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Cost Price (₹)</label>
                <input
                  type="number"
                  value={prodCostPrice}
                  onChange={e => setProdCostPrice(e.target.value)}
                  placeholder="e.g. 1800"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Selling Price (₹)</label>
                <input
                  type="number"
                  value={prodSellingPrice}
                  onChange={e => setProdSellingPrice(e.target.value)}
                  placeholder="e.g. 2400"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-md active:scale-[0.98] mt-2"
            >
              {loading ? 'Adding...' : 'Add Product to Catalog'}
            </button>
          </form>
        )}

        {/* Tab 3: Receivable / Payable */}
        {activeTab === 'receivable' && (
          <form onSubmit={handleSubmitReceivable} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Credit Direction</label>
                <select
                  value={recType}
                  onChange={e => setRecType(e.target.value as 'receivable' | 'payable')}
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-medium"
                >
                  <option value="receivable">Receivable (Customer owes you)</option>
                  <option value="payable">Payable (You owe supplier)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Invoice / Reference #</label>
                <input
                  type="text"
                  value={recInvoiceRef}
                  onChange={e => setRecInvoiceRef(e.target.value)}
                  placeholder="e.g. INV-2026-104"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Amount (₹)</label>
                <input
                  type="number"
                  value={recAmount}
                  onChange={e => setRecAmount(e.target.value)}
                  placeholder="e.g. 45000"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral"
                  required
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1">Counterparty</label>
                <input
                  type="text"
                  value={recCounterparty}
                  onChange={e => setRecCounterparty(e.target.value)}
                  placeholder="e.g. Apex Grocers"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[#4B5563] font-bold mb-1">Due Date</label>
              <input
                type="date"
                value={recDueDate}
                onChange={e => setRecDueDate(e.target.value)}
                className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-md active:scale-[0.98] mt-2"
            >
              {loading ? 'Recording...' : 'Record Due Entry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

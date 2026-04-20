import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

function BudgetModal({ categories, month, year, onClose, onSave }) {
  const [form, setForm]     = useState({ category_id: '', amount: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const expenseCats = categories.filter(c => c.type === 'expense');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await axios.post('/api/budgets', { ...form, month, year });
      onSave();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-gray-900">Set Budget</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={form.category_id}
              onChange={e => setForm({ ...form, category_id: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            >
              <option value="">Select category</option>
              {expenseCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Budget Amount ($)</label>
            <input
              type="number" step="0.01" min="1"
              value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="500.00" required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-medium disabled:opacity-50">
              {saving ? 'Saving…' : 'Set Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Budgets() {
  const now = new Date();
  const [month, setMonth]           = useState(now.getMonth() + 1);
  const [year, setYear]             = useState(now.getFullYear());
  const [budgets, setBudgets]       = useState([]);
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal]   = useState(false);
  const [loading, setLoading]       = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        axios.get(`/api/budgets?month=${month}&year=${year}`),
        axios.get('/api/categories'),
      ]);
      setBudgets(bRes.data);
      setCategories(cRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this budget?')) return;
    await axios.delete(`/api/budgets/${id}`);
    setBudgets(prev => prev.filter(b => b.id !== id));
  };

  const totalBudget = budgets.reduce((s, b) => s + Number(b.amount), 0);
  const totalSpent  = budgets.reduce((s, b) => s + Number(b.spent),  0);

  return (
    <div className="space-y-6">
      {showModal && (
        <BudgetModal
          categories={categories}
          month={month} year={year}
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); fetchData(); }}
        />
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + Set Budget
        </button>
      </div>

      <div className="flex gap-3">
        <select value={month} onChange={e => setMonth(Number(e.target.value))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <select value={year} onChange={e => setYear(Number(e.target.value))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
          {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {budgets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total Budget</p>
            <p className="text-2xl font-bold text-indigo-600">
              ${totalBudget.toLocaleString('en', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total Spent</p>
            <p className={`text-2xl font-bold ${totalSpent > totalBudget ? 'text-red-600' : 'text-green-600'}`}>
              ${totalSpent.toLocaleString('en', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        </div>
      ) : budgets.length === 0 ? (
        <div className="bg-white rounded-xl p-12 shadow-sm border border-gray-100 text-center text-gray-400">
          <p className="text-base">No budgets set for this period</p>
          <p className="text-sm mt-1">Click &ldquo;+ Set Budget&rdquo; to create one</p>
        </div>
      ) : (
        <div className="space-y-4">
          {budgets.map(budget => {
            const pct  = Math.min((Number(budget.spent) / Number(budget.amount)) * 100, 100);
            const over = Number(budget.spent) > Number(budget.amount);
            const remaining = Number(budget.amount) - Number(budget.spent);
            return (
              <div key={budget.id} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: budget.category_color || '#6366f1' }} />
                    <span className="font-semibold text-gray-900">{budget.category_name}</span>
                    {over && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                        Over budget
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(budget.id)}
                    className="text-gray-300 hover:text-red-500 text-xl leading-none transition-colors"
                    title="Delete budget"
                  >
                    ×
                  </button>
                </div>

                <div className="w-full bg-gray-100 rounded-full h-2.5 mb-3">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-500 ${over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex justify-between text-sm text-gray-600">
                  <span>${Number(budget.spent).toLocaleString('en', { minimumFractionDigits: 2 })} spent</span>
                  <span className={over ? 'text-red-600 font-medium' : 'text-gray-500'}>
                    {over
                      ? `$${Math.abs(remaining).toLocaleString('en', { minimumFractionDigits: 2 })} over`
                      : `$${remaining.toLocaleString('en', { minimumFractionDigits: 2 })} left`}
                  </span>
                  <span>${Number(budget.amount).toLocaleString('en', { minimumFractionDigits: 2 })} budget</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

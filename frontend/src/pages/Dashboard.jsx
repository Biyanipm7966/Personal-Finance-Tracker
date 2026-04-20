import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../context/AuthContext';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function StatCard({ label, value, colorClass }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colorClass}`}>
        ${Number(value).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year,  setYear]  = useState(now.getFullYear());
  const [summary, setSummary]   = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      axios.get(`/api/transactions/summary?month=${month}&year=${year}`),
      axios.get(`/api/transactions?month=${month}&year=${year}&limit=5`),
    ])
      .then(([s, t]) => { setSummary(s.data); setRecentTx(t.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [month, year]);

  const income  = Number(summary?.totals.find(t => t.type === 'income')?.total  || 0);
  const expense = Number(summary?.totals.find(t => t.type === 'expense')?.total || 0);
  const net     = income - expense;

  const expenseByCategory = (summary?.byCategory || [])
    .filter(c => c.type === 'expense')
    .map(c => ({ name: c.name || 'Uncategorized', value: Number(c.total), fill: c.color || '#6366f1' }));

  const monthlyData = MONTH_NAMES.map((name, i) => {
    const m = i + 1;
    const inc = summary?.monthly?.find(r => Number(r.month) === m && r.type === 'income')?.total  || 0;
    const exp = summary?.monthly?.find(r => Number(r.month) === m && r.type === 'expense')?.total || 0;
    return { name, Income: Number(inc), Expenses: Number(exp) };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm">Welcome back, {user?.name}!</p>
        </div>
        <div className="flex gap-2">
          <select
            value={month}
            onChange={e => setMonth(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <select
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard label="Total Income"   value={income}  colorClass="text-green-600" />
            <StatCard label="Total Expenses" value={expense} colorClass="text-red-600" />
            <StatCard label="Net Savings"    value={net}     colorClass={net >= 0 ? 'text-indigo-600' : 'text-red-600'} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-base font-semibold text-gray-800 mb-4">Monthly Overview ({year})</h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={monthlyData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={v => `$${Number(v).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="Income"   fill="#22c55e" radius={[3,3,0,0]} />
                  <Bar dataKey="Expenses" fill="#ef4444" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-base font-semibold text-gray-800 mb-4">Expenses by Category</h2>
              {expenseByCategory.length === 0 ? (
                <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
                  No expense data for this period
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      cx="50%" cy="50%"
                      innerRadius={55} outerRadius={95}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {expenseByCategory.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => `$${Number(v).toLocaleString()}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Recent Transactions</h2>
            {recentTx.length === 0 ? (
              <p className="text-gray-400 text-center py-6 text-sm">No transactions this period</p>
            ) : (
              <div className="space-y-1">
                {recentTx.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-1.5 h-8 rounded-full flex-shrink-0"
                        style={{ backgroundColor: tx.category_color || '#6366f1' }}
                      />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{tx.description || 'No description'}</p>
                        <p className="text-xs text-gray-500">
                          {tx.category_name || 'Uncategorized'} · {tx.date?.slice(0, 10)}
                        </p>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toLocaleString('en', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

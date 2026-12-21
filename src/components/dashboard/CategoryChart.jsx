import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = ['#22C55E', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899', '#F97316', '#06B6D4', '#EF4444', '#6366F1', '#94A3B8'];

const CategoryChart = ({ summary, loading }) => {
  if (loading && !summary) return <div className="card" style={{ minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  const categories = summary?.categories || [];
  if (categories.length === 0) return <div className="card" style={{ textAlign: 'center', padding: '24px' }}><p style={{ color: 'var(--text-secondary)' }}>No spending data yet</p></div>;

  const data = categories.map(cat => ({ name: cat.category, value: Number(cat.total) }));

  return <div className="card">
    <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>Spending by Category</h3>
    <div style={{ height: '220px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`} outerRadius={70} dataKey="value">
            {data.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
          </Pie>
          <Tooltip formatter={(value) => `KSh ${Number(value).toLocaleString()}`} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
          <Legend formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{value}</span>} wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  </div>;
};

export default CategoryChart;
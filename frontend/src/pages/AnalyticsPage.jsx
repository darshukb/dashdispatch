import React, { useEffect, useState } from 'react';
import { Download, BarChart3, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import StatCard from '../components/StatCard';

const COLORS = ['#10B981', '#F97316', '#0B162C', '#3B82F6'];

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const { pushToast } = useRealtime();

  useEffect(() => {
    api
      .getAnalytics()
      .then(setData)
      .catch((err) => pushToast(err.message, 'error'));
  }, [pushToast]);

  const handleDownloadCsv = () => {
    window.open(api.exportCsvUrl(), '_blank');
    pushToast('Downloading CSV delivery performance report...');
  };

  if (!data) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
        Loading analytics &amp; reports...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-500" /> Analytics &amp; Reports
          </h2>
          <p className="text-sm text-slate-500">
            Performance insights across Food, Hospitality, and Event delivery operations.
          </p>
        </div>
        <button
          onClick={handleDownloadCsv}
          className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm flex items-center gap-2 shadow-md self-start"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Avg Assignment Time"
          value={`${data.avg_assignment_time_sec}s`}
          subtitle="Creation to rider match"
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title="Completion Percentage"
          value={`${data.completion_percentage}%`}
          subtitle={`${data.total_completed} delivered`}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Unassigned Orders"
          value={data.unassigned_count}
          subtitle="Pending engine dispatch"
          icon={AlertCircle}
          accent="orange"
        />
        <StatCard
          title="Cancelled Orders"
          value={data.total_cancelled}
          subtitle="Historical + active"
          icon={BarChart3}
          accent="rose"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
          <h3 className="font-bold text-navy-900 mb-1">Daily Orders (Last 7 Days)</h3>
          <p className="text-xs text-slate-500 mb-4">Total incoming vs delivered vs cancelled</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily_orders}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="orders" name="Orders" fill="#0B162C" radius={[6, 6, 0, 0]} />
                <Bar dataKey="delivered" name="Delivered" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="cancelled" name="Cancelled" fill="#F97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
          <h3 className="font-bold text-navy-900 mb-1">Weekly Deliveries Trend</h3>
          <p className="text-xs text-slate-500 mb-4">4-week completed delivery volume</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.weekly_deliveries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="deliveries"
                  name="Completed Deliveries"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#10B981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
          <h3 className="font-bold text-navy-900 mb-1">Rider Performance Comparison</h3>
          <p className="text-xs text-slate-500 mb-4">Total completed deliveries by top fleet riders</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.rider_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="completed" name="Completed Deliveries" fill="#F97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card flex flex-col">
          <h3 className="font-bold text-navy-900 mb-1">Orders by Domain</h3>
          <p className="text-xs text-slate-500 mb-2">Food vs Hospitality vs Event</p>
          <div className="h-60 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.order_type_breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {data.order_type_breakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Unassigned Order Analysis */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
        <h3 className="font-bold text-navy-900 mb-3">Unassigned Order Analysis (by Priority)</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          {data.unassigned_by_priority.map((item) => (
            <div key={item.priority} className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="font-semibold text-slate-700 text-sm">{item.priority} Priority</span>
              <span className="text-xl font-extrabold text-navy-900">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

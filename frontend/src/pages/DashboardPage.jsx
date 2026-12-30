import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Truck,
  UserCheck,
  Users,
  CheckCircle2,
  Clock,
  Timer,
  TrendingUp,
  Zap,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigningAll, setAssigningAll] = useState(false);
  const { lastEvent, pushToast } = useRealtime();
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    try {
      const [s, o] = await Promise.all([api.getDashboardStats(), api.getOrders()]);
      setStats(s);
      setRecentOrders(o.slice(0, 6));
    } catch (err) {
      pushToast(err.message || 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData, lastEvent]);

  const handleAutoAssignAll = async () => {
    setAssigningAll(true);
    try {
      const res = await api.autoAssignAll();
      if (res.assigned_count > 0) {
        pushToast(`Assigned ${res.assigned_count} pending order(s) using Nearest-Rider Engine.`);
      } else {
        pushToast('No pending orders could be assigned right now.', 'info');
      }
      await loadData();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setAssigningAll(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-sm">
        Loading live dashboard metrics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-navy-900 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Operations Dashboard
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Real-time overview of orders, rider availability, and intelligent dispatch performance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleAutoAssignAll}
            disabled={assigningAll || !stats?.pending_assignments}
            className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold transition-all flex items-center gap-2 shadow-md"
          >
            <Zap className="w-4 h-4" />
            {assigningAll ? 'Assigning...' : `Auto-Assign Pending (${stats?.pending_assignments || 0})`}
          </button>
          <button
            onClick={() => navigate('/orders')}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold transition-all flex items-center gap-2"
          >
            <Package className="w-4 h-4" /> Manage Orders
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Orders"
          value={stats?.total_orders ?? 0}
          subtitle="All active + historical"
          icon={Package}
          accent="navy"
        />
        <StatCard
          title="Active Deliveries"
          value={stats?.active_deliveries ?? 0}
          subtitle="Assigned & in transit"
          icon={Truck}
          accent="blue"
        />
        <StatCard
          title="Available Riders"
          value={stats?.available_riders ?? 0}
          subtitle={`Out of ${stats?.total_riders ?? 0} total riders`}
          icon={UserCheck}
          accent="green"
        />
        <StatCard
          title="Busy Riders"
          value={stats?.busy_riders ?? 0}
          subtitle={`${stats?.offline_riders ?? 0} currently offline`}
          icon={Users}
          accent="orange"
        />
        <StatCard
          title="Completed Deliveries"
          value={stats?.completed_deliveries ?? 0}
          subtitle="Successfully delivered"
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Pending Assignments"
          value={stats?.pending_assignments ?? 0}
          subtitle="Awaiting rider dispatch"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Average Delivery Time"
          value={`${stats?.avg_delivery_time_min ?? 0}m`}
          subtitle="Actual trip duration"
          icon={Timer}
          accent="blue"
        />
        <StatCard
          title="Delivery Success Rate"
          value={`${stats?.delivery_success_rate ?? 0}%`}
          subtitle={`${stats?.cancelled_orders ?? 0} cancelled`}
          icon={TrendingUp}
          accent="green"
          trend="Healthy"
        />
      </div>

      {/* Chart + Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-navy-900">Live Delivery Activity</h3>
              <p className="text-xs text-slate-500">Orders created vs completed over the last 7 days</p>
            </div>
            <button
              onClick={() => navigate('/analytics')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.activity_chart || []}>
                <defs>
                  <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B162C" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0B162C" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="orders"
                  name="Total Orders"
                  stroke="#0B162C"
                  strokeWidth={2.5}
                  fill="url(#colorOrders)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#colorCompleted)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dispatch Quick Links */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-navy-900 mb-1">Dispatch Shortcuts</h3>
            <p className="text-xs text-slate-500 mb-4">Jump directly into key operational tools</p>
            <div className="space-y-2.5">
              <button
                onClick={() => navigate('/assignment-engine')}
                className="w-full p-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-emerald-900">Assignment Engine</p>
                  <p className="text-xs text-emerald-700">Inspect top-3 ranked riders &amp; scores</p>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>
              <button
                onClick={() => navigate('/live-tracking')}
                className="w-full p-3.5 rounded-xl bg-orange-50 hover:bg-orange-100/80 border border-orange-200 text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-orange-900">Live Tracking Map</p>
                  <p className="text-xs text-orange-700">OpenStreetMap with simulated telemetry</p>
                </div>
                <MapPin className="w-4 h-4 text-orange-700" />
              </button>
              <button
                onClick={() => navigate('/riders')}
                className="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-navy-900">Fleet Management</p>
                  <p className="text-xs text-slate-600">Add riders or toggle availability</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-600" />
              </button>
            </div>
          </div>

          <div className="mt-5 p-3.5 rounded-xl bg-navy-900 text-white text-xs">
            <p className="font-semibold text-emerald-400">Haversine Weighted Scoring</p>
            <p className="text-slate-300 mt-1">
              Distance 40% • ETA 30% • Availability &amp; Workload 20% • Rating 10%
            </p>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-navy-900">Recent Incoming Orders</h3>
            <p className="text-xs text-slate-500">Latest food, hospitality, and event dispatches</p>
          </div>
          <button
            onClick={() => navigate('/orders')}
            className="text-xs font-semibold text-navy-900 hover:text-emerald-600 flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Rider</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-3.5 font-bold text-navy-900">{o.order_code}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-900">{o.customer_name}</p>
                    <p className="text-xs text-slate-500">{o.customer_contact}</p>
                  </td>
                  <td className="px-4 py-3.5 max-w-[260px]">
                    <p className="text-xs font-medium text-slate-700 truncate">{o.pickup_location}</p>
                    <p className="text-xs text-slate-400 truncate">→ {o.delivery_address}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge label={o.order_type} />
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge label={o.priority} />
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 font-medium">
                    {o.assigned_rider_name || (
                      <span className="text-amber-600 text-xs font-semibold">Unassigned</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge label={o.status} dot />
                  </td>
                </tr>
              ))}
              {!recentOrders.length && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                    No orders found. Create your first delivery order.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import StatusBadge from '../components/StatusBadge';

export default function HistoryPage() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const { pushToast, lastEvent } = useRealtime();

  useEffect(() => {
    api
      .getAssignmentHistory()
      .then(setRecords)
      .catch((err) => pushToast(err.message, 'error'));
  }, [lastEvent, pushToast]);

  const filtered = records.filter((r) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      (r.order_code || '').toLowerCase().includes(s) ||
      (r.rider_name || '').toLowerCase().includes(s) ||
      (r.pickup_location || '').toLowerCase().includes(s) ||
      (r.delivery_address || '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2">
            <History className="w-6 h-6 text-emerald-500" /> Assignment History
          </h2>
          <p className="text-sm text-slate-500">
            Audit trail of automatic engine dispatches and manual admin overrides.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, rider, location..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-4 py-3">Assigned Rider</th>
                <th className="px-4 py-3">Pickup → Delivery</th>
                <th className="px-4 py-3">Distance</th>
                <th className="px-4 py-3">ETA</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-navy-900">{a.order_code}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-800">{a.rider_name}</p>
                    <p className="text-[11px] text-slate-400">{a.rider_code}</p>
                  </td>
                  <td className="px-4 py-3.5 max-w-[240px]">
                    <p className="text-xs font-medium text-slate-700 truncate">{a.pickup_location}</p>
                    <p className="text-xs text-slate-400 truncate">→ {a.delivery_address}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700">{a.distance_km} km</td>
                  <td className="px-4 py-3.5 text-slate-700">{a.eta_minutes} min</td>
                  <td className="px-4 py-3.5 font-bold text-emerald-600">{a.suitability_score}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge label={a.assignment_method} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(a.assigned_at).toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge label={a.status} dot />
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-slate-400">
                    No assignment records found.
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

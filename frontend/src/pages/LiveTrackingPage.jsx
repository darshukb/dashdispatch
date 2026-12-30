import React, { useEffect, useState, useCallback } from 'react';
import { Radio, RefreshCw, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import LiveMap from '../components/LiveMap';
import StatusBadge from '../components/StatusBadge';

export default function LiveTrackingPage() {
  const [riders, setRiders] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const { liveRiders, connected, trackingMode, lastEvent, pushToast } = useRealtime();

  const loadData = useCallback(async () => {
    try {
      const [r, o] = await Promise.all([api.getRiders(), api.getOrders()]);
      setRiders(r);
      setOrders(o.filter((item) => item.status !== 'Delivered' && item.status !== 'Cancelled'));
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    loadData();
  }, [loadData, lastEvent]);

  // Merge live WebSocket coordinates into rider records smoothly
  const mergedRiders = riders.map((r) => {
    const live = liveRiders.find((lr) => lr.id === r.id);
    if (!live) return r;
    return {
      ...r,
      current_lat: live.current_lat,
      current_lng: live.current_lng,
      availability_status: live.availability_status ?? r.availability_status,
      active_order_id: live.active_order_id ?? r.active_order_id,
    };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">Live Delivery Tracking</h2>
          <p className="text-sm text-slate-500">
            Interactive OpenStreetMap view of pickup hubs, drop-offs, routes, and rider positions.
          </p>
        </div>
        <button
          onClick={loadData}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-navy-900 flex items-center gap-2 self-start"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Map
        </button>
      </div>

      {/* Clear disclaimer distinguishing simulated tracking from actual GPS */}
      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            SIMULATED TRACKING MODE — Rider coordinates are simulated server-side for demonstration purposes (not live hardware GPS).
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-amber-300 font-bold">
          <Radio className={`w-3.5 h-3.5 ${connected ? 'text-emerald-500' : 'text-slate-400'}`} />
          {connected ? `WebSocket Active (${trackingMode})` : 'Connecting...'}
        </span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600 bg-white px-4 py-2.5 rounded-xl border border-slate-200">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500" /> Rider (Available)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-orange-500" /> Rider (Busy) / Pickup (P)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-navy-900" /> Destination (D)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-500" /> Rider (Offline)
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl p-3 border border-slate-200 shadow-card">
          <LiveMap
            riders={mergedRiders}
            orders={orders}
            height="560px"
            selectedOrderId={selectedOrderId}
          />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card">
            <h3 className="font-bold text-navy-900 text-sm mb-3">
              Active Deliveries ({orders.length})
            </h3>
            <div className="space-y-2 max-h-[260px] overflow-y-auto custom-scrollbar pr-1">
              {orders.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedOrderId(o.id === selectedOrderId ? null : o.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                    selectedOrderId === o.id
                      ? 'bg-emerald-50 border-emerald-400'
                      : 'bg-slate-50 border-slate-100 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900">{o.order_code}</span>
                    <StatusBadge label={o.status} dot />
                  </div>
                  <p className="text-slate-600 truncate mt-1">{o.pickup_location}</p>
                  <p className="text-slate-400 truncate">→ {o.delivery_address}</p>
                  {o.assigned_rider_name && (
                    <p className="text-emerald-700 font-semibold mt-1">Rider: {o.assigned_rider_name}</p>
                  )}
                </button>
              ))}
              {!orders.length && (
                <p className="text-xs text-slate-400 py-4 text-center">No active orders.</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card">
            <h3 className="font-bold text-navy-900 text-sm mb-3">
              Fleet Telemetry ({mergedRiders.length})
            </h3>
            <div className="space-y-2 max-h-[240px] overflow-y-auto custom-scrollbar pr-1">
              {mergedRiders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div>
                    <p className="font-bold text-navy-900">{r.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {r.current_lat.toFixed(4)}, {r.current_lng.toFixed(4)}
                    </p>
                  </div>
                  <StatusBadge label={r.availability_status} dot />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

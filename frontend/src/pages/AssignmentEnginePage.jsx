import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Cpu,
  Zap,
  Award,
  MapPin,
  Clock,
  Star,
  CheckCircle2,
  UserCog,
  Info,
} from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import StatusBadge from '../components/StatusBadge';
import LiveMap from '../components/LiveMap';

export default function AssignmentEnginePage() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [loadingRec, setLoadingRec] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [overrideReason, setOverrideReason] = useState('Preferred rider for VIP logistics');
  const { pushToast, lastEvent } = useRealtime();

  const loadBase = useCallback(async () => {
    try {
      const [allOrders, allRiders] = await Promise.all([api.getOrders(), api.getRiders()]);
      const active = allOrders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled');
      setOrders(active);
      setRiders(allRiders);
      const paramId = Number(searchParams.get('order'));
      if (paramId && active.some((o) => o.id === paramId)) {
        setSelectedOrderId(paramId);
      } else if (!selectedOrderId && active.length > 0) {
        const firstPending = active.find((o) => o.status === 'Pending') || active[0];
        setSelectedOrderId(firstPending.id);
      }
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [searchParams, selectedOrderId, pushToast]);

  useEffect(() => {
    loadBase();
  }, [loadBase, lastEvent]);

  const loadRecommendations = useCallback(async (orderId) => {
    if (!orderId) return;
    setLoadingRec(true);
    try {
      const data = await api.getRecommendations(orderId);
      setRecommendation(data);
    } catch (err) {
      setRecommendation(null);
      pushToast(err.message, 'error');
    } finally {
      setLoadingRec(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (selectedOrderId) loadRecommendations(selectedOrderId);
  }, [selectedOrderId, loadRecommendations]);

  const handleAutoAssign = async () => {
    if (!selectedOrderId) return;
    setAssigning(true);
    try {
      const res = await api.autoAssign(selectedOrderId);
      pushToast(`Auto-assigned ${res.rider_name} (Score: ${res.suitability_score}/100) to ${res.order_code}!`);
      await loadBase();
      await loadRecommendations(selectedOrderId);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleManualOverride = async (riderId, riderName) => {
    if (!selectedOrderId) return;
    setAssigning(true);
    try {
      const res = await api.manualAssign({
        order_id: selectedOrderId,
        rider_id: riderId,
        reason: overrideReason || 'Manual override by admin',
      });
      pushToast(`Manual override: ${riderName} assigned to ${res.order_code}.`, 'info');
      await loadBase();
      await loadRecommendations(selectedOrderId);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setAssigning(false);
    }
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-navy-900 rounded-2xl p-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
            <Cpu className="w-4 h-4" /> Haversine Multi-Criteria Engine
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            Intelligent Nearest-Rider Assignment Engine
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Ranks eligible riders using weighted scoring: Distance ({Math.round((recommendation?.weights_used?.distance ?? 0.4) * 100)}%),
            ETA ({Math.round((recommendation?.weights_used?.eta ?? 0.3) * 100)}%),
            Workload ({Math.round((recommendation?.weights_used?.workload ?? 0.2) * 100)}%),
            and Rating ({Math.round((recommendation?.weights_used?.rating ?? 0.1) * 100)}%).
          </p>
        </div>
        {selectedOrder && (
          <button
            onClick={handleAutoAssign}
            disabled={assigning || !recommendation?.top_recommendations?.length}
            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-sm flex items-center gap-2 shadow-lg shrink-0"
          >
            <Zap className="w-4 h-4" />
            {assigning ? 'Dispatching...' : `Auto-Assign Best Rider`}
          </button>
        )}
      </div>

      {/* Order Selector + Map */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wider">
            Select Order to Evaluate ({orders.length})
          </h3>
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto custom-scrollbar pr-1">
            {orders.map((o) => {
              const active = o.id === selectedOrderId;
              return (
                <button
                  key={o.id}
                  onClick={() => setSelectedOrderId(o.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    active
                      ? 'bg-navy-900 text-white border-navy-900 shadow-lg'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{o.order_code}</span>
                    <div className="flex gap-1.5">
                      <StatusBadge label={o.priority} />
                      <StatusBadge label={o.status} />
                    </div>
                  </div>
                  <p className={`text-sm font-semibold mt-1.5 ${active ? 'text-white' : 'text-navy-900'}`}>
                    {o.customer_name} • {o.order_type}
                  </p>
                  <p className={`text-xs mt-1 truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {o.pickup_location} → {o.delivery_address}
                  </p>
                  {o.assigned_rider_name && (
                    <p className={`text-xs mt-2 font-semibold ${active ? 'text-emerald-400' : 'text-emerald-600'}`}>
                      Currently assigned: {o.assigned_rider_name}
                    </p>
                  )}
                </button>
              );
            })}
            {!orders.length && (
              <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-400">
                No active or pending orders to evaluate.
              </div>
            )}
          </div>
        </div>

        {/* Right: Top 3 Recommendations */}
        <div className="lg:col-span-7 space-y-5">
          {recommendation && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-navy-900 font-semibold">
                <Info className="w-4 h-4 text-emerald-600" />
                Evaluated {recommendation.eligible_count} eligible rider(s) • Filtered out {recommendation.filtered_out_count} (offline/busy/conflict)
              </div>
              <span className="font-semibold text-orange-600">
                Top 3 Ranked Candidates
              </span>
            </div>
          )}

          {loadingRec ? (
            <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
              Running Haversine distance &amp; weighted scoring engine...
            </div>
          ) : recommendation?.top_recommendations?.length ? (
            <div className="space-y-4">
              {recommendation.top_recommendations.map((cand) => {
                const isTop = cand.rank === 1;
                return (
                  <div
                    key={cand.rider_id}
                    className={`bg-white rounded-2xl p-5 border-2 transition-all shadow-card ${
                      isTop ? 'border-emerald-500' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${
                            isTop
                              ? 'bg-emerald-500 text-white shadow-md'
                              : 'bg-navy-900 text-white'
                          }`}
                        >
                          #{cand.rank}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-navy-900 text-base">{cand.name}</h4>
                            <span className="text-xs font-semibold text-slate-500">({cand.rider_code})</span>
                            {isTop && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                <Award className="w-3 h-3" /> Best Match
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-orange-500" />
                              {cand.distance_to_pickup_km} km to pickup
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-blue-500" />
                              ~{cand.eta_to_pickup_min}m pickup ETA ({cand.estimated_delivery_min}m total)
                            </span>
                            <span className="flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {cand.rating}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                          Suitability Score
                        </p>
                        <p className={`text-2xl font-extrabold ${isTop ? 'text-emerald-600' : 'text-navy-900'}`}>
                          {cand.suitability_score}
                          <span className="text-sm font-medium text-slate-400">/100</span>
                        </p>
                      </div>
                    </div>

                    {/* Score Bars */}
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {[
                        { label: 'Distance', val: cand.distance_score, color: 'bg-emerald-500' },
                        { label: 'ETA', val: cand.eta_score, color: 'bg-orange-500' },
                        { label: 'Workload', val: cand.workload_score, color: 'bg-blue-500' },
                        { label: 'Rating', val: cand.rating_score, color: 'bg-navy-900' },
                      ].map((bar) => (
                        <div key={bar.label} className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                          <div className="flex justify-between font-semibold mb-1">
                            <span className="text-slate-500">{bar.label}</span>
                            <span className="text-navy-900">{bar.val}</span>
                          </div>
                          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.val}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Explanation */}
                    <p className="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3 leading-relaxed">
                      <strong className="text-navy-900">Why selected:</strong> {cand.explanation}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {cand.vehicle_type} • Load {cand.current_workload}/{cand.max_workload} • {cand.current_location_name}
                      </span>
                      <button
                        onClick={() => handleManualOverride(cand.rider_id, cand.name)}
                        disabled={assigning}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                          isTop
                            ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                            : 'bg-navy-900 hover:bg-navy-800 text-white'
                        }`}
                      >
                        {isTop ? <CheckCircle2 className="w-3.5 h-3.5" /> : <UserCog className="w-3.5 h-3.5" />}
                        {isTop ? 'Assign #1 Match' : 'Manual Override Assign'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Override reason input */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Manual Override Reason (logged in Assignment History)
                </label>
                <input
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-500"
                  placeholder="Enter reason for manual rider selection..."
                />
              </div>
            </div>
          ) : (
            <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-sm text-amber-700">
              No eligible riders available for this order right now. Try setting a rider to Available.
            </div>
          )}
        </div>
      </div>

      {/* Contextual Map Preview */}
      {selectedOrder && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
          <h3 className="font-bold text-navy-900 mb-3">
            Spatial Proximity Map — {selectedOrder.order_code}
          </h3>
          <LiveMap
            riders={riders}
            orders={[selectedOrder]}
            height="340px"
            selectedOrderId={selectedOrder.id}
            center={[selectedOrder.pickup_lat, selectedOrder.pickup_lng]}
            zoom={12}
          />
        </div>
      )}
    </div>
  );
}

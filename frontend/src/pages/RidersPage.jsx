import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Star,
  MapPin,
  Phone,
  Edit3,
  Trash2,
  Power,
  Truck,
} from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const HUB_PRESETS = [
  { name: 'MG Road Hub', lat: 12.9716, lng: 77.5946 },
  { name: 'Indiranagar 100ft Rd', lat: 12.9784, lng: 77.6408 },
  { name: 'Koramangala 4th Block', lat: 12.9352, lng: 77.6245 },
  { name: 'HSR Layout Sec 2', lat: 12.9279, lng: 77.6271 },
  { name: 'Malleshwaram Circle', lat: 12.9901, lng: 77.5525 },
  { name: 'Marathahalli Bridge', lat: 12.9592, lng: 77.6974 },
];

const EMPTY_RIDER = {
  name: '',
  phone: '',
  vehicle_type: 'Bike',
  current_location_name: HUB_PRESETS[0].name,
  current_lat: HUB_PRESETS[0].lat,
  current_lng: HUB_PRESETS[0].lng,
  availability_status: 'Available',
  max_workload: 3,
  rating: 4.8,
  speed_kmh: 28,
};

export default function RidersPage() {
  const [riders, setRiders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRider, setEditingRider] = useState(null);
  const [form, setForm] = useState(EMPTY_RIDER);
  const [saving, setSaving] = useState(false);
  const { pushToast, lastEvent } = useRealtime();

  const loadRiders = useCallback(async () => {
    try {
      const data = await api.getRiders({ status: statusFilter, search });
      setRiders(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [statusFilter, search, pushToast]);

  useEffect(() => {
    loadRiders();
  }, [loadRiders, lastEvent]);

  const openCreate = () => {
    setEditingRider(null);
    setForm(EMPTY_RIDER);
    setModalOpen(true);
  };

  const openEdit = (rider) => {
    setEditingRider(rider);
    setForm({
      name: rider.name,
      phone: rider.phone,
      vehicle_type: rider.vehicle_type,
      current_location_name: rider.current_location_name,
      current_lat: rider.current_lat,
      current_lng: rider.current_lng,
      availability_status: rider.availability_status,
      max_workload: rider.max_workload,
      rating: rider.rating,
      speed_kmh: rider.speed_kmh,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        current_lat: parseFloat(form.current_lat),
        current_lng: parseFloat(form.current_lng),
        max_workload: parseInt(form.max_workload, 10),
        rating: parseFloat(form.rating),
        speed_kmh: parseFloat(form.speed_kmh),
      };
      if (editingRider) {
        await api.updateRider(editingRider.id, payload);
        pushToast(`Rider ${editingRider.rider_code} updated.`);
      } else {
        const created = await api.createRider(payload);
        pushToast(`Rider ${created.name} (${created.rider_code}) added to fleet.`);
      }
      setModalOpen(false);
      loadRiders();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rider) => {
    const nextStatus = rider.availability_status === 'Offline' ? 'Available' : 'Offline';
    try {
      await api.toggleRiderStatus(rider.id, nextStatus);
      pushToast(`${rider.name} is now ${nextStatus}.`, 'info');
      loadRiders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleDelete = async (rider) => {
    if (!window.confirm(`Remove rider ${rider.name} (${rider.rider_code})?`)) return;
    try {
      await api.deleteRider(rider.id);
      pushToast(`Rider ${rider.name} removed.`, 'info');
      loadRiders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">Rider Management</h2>
          <p className="text-sm text-slate-500">
            Manage delivery fleet availability, workload capacity, vehicle types, and ratings.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm flex items-center gap-2 shadow-md self-start"
        >
          <Plus className="w-4 h-4" /> Add New Rider
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rider name, ID, or location..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-emerald-500 outline-none"
          />
        </div>
        <div className="flex gap-2">
          {['All', 'Available', 'Busy', 'Offline'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                statusFilter === st
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Rider Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {riders.map((r) => (
          <div
            key={r.id}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-navy-900 text-white font-bold text-sm flex items-center justify-center">
                    {r.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-900">{r.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{r.rider_code} • {r.vehicle_type}</p>
                  </div>
                </div>
                <StatusBadge label={r.availability_status} dot />
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {r.phone}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" /> {r.current_location_name}
                </p>
                <p className="flex items-center gap-2">
                  <Truck className="w-3.5 h-3.5 text-slate-400" /> Avg speed: {r.speed_kmh} km/h
                </p>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Workload</p>
                  <p className="text-sm font-bold text-navy-900">
                    {r.current_workload}/{r.max_workload}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Completed</p>
                  <p className="text-sm font-bold text-navy-900">{r.completed_deliveries}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Rating</p>
                  <p className="text-sm font-bold text-amber-600 flex items-center justify-center gap-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {r.rating.toFixed(1)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                onClick={() => handleToggle(r)}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                  r.availability_status === 'Offline'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {r.availability_status === 'Offline' ? 'Set Available' : 'Set Offline'}
              </button>
              <button
                onClick={() => openEdit(r)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                title="Edit Rider"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(r)}
                className="p-1.5 rounded-lg border border-slate-200 text-rose-500 hover:bg-rose-50"
                title="Remove Rider"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Rider Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRider ? `Edit ${editingRider.name}` : 'Add New Delivery Rider'}
        subtitle="Configure rider profile, hub location, and vehicle capacity."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Starting Hub Preset</label>
              <select
                onChange={(e) => {
                  const h = HUB_PRESETS[Number(e.target.value)];
                  if (h) setForm({ ...form, current_location_name: h.name, current_lat: h.lat, current_lng: h.lng });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                {HUB_PRESETS.map((h, i) => (
                  <option key={h.name} value={i}>{h.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Type</label>
              <select
                value={form.vehicle_type}
                onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                <option value="Bike">Bike</option>
                <option value="E-Scooter">E-Scooter</option>
                <option value="Van">Van (Best for Events)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Max Workload</label>
              <input
                type="number"
                min={1}
                max={10}
                value={form.max_workload}
                onChange={(e) => setForm({ ...form, max_workload: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Rating (1-5)</label>
              <input
                type="number"
                step="0.1"
                min={1}
                max={5}
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Speed (km/h)</label>
              <input
                type="number"
                min={8}
                max={80}
                value={form.speed_kmh}
                onChange={(e) => setForm({ ...form, speed_kmh: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingRider ? 'Update Rider' : 'Add Rider'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

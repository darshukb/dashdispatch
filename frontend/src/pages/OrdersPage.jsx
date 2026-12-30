import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit3,
  Cpu,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const PICKUP_PRESETS = [
  { name: 'Royal Orchid Kitchen, MG Road', lat: 12.9735, lng: 77.6062 },
  { name: 'Truffles Bistro, Indiranagar', lat: 12.9788, lng: 77.6380 },
  { name: 'Artisan Bakery, Koramangala', lat: 12.9365, lng: 77.6261 },
  { name: 'Spice Route Kitchen, Lavelle Rd', lat: 12.9712, lng: 77.5998 },
  { name: 'MTR Heritage, Lalbagh Rd', lat: 12.9552, lng: 77.5855 },
  { name: 'FreshPress Cold Kitchen, HSR', lat: 12.9121, lng: 77.6446 },
];

const DROP_PRESETS = [
  { name: 'Palace Grounds Gate 3', lat: 12.9988, lng: 77.5921 },
  { name: 'Domlur Layout 2nd Stage', lat: 12.9609, lng: 77.6387 },
  { name: 'Oberoi Hotel Concierge, MG Rd', lat: 12.9731, lng: 77.6194 },
  { name: 'Whitefield Convention Center', lat: 12.9698, lng: 77.7499 },
  { name: 'Malleshwaram 8th Cross', lat: 12.9966, lng: 77.5713 },
  { name: 'Silk Board Business Suites', lat: 12.9176, lng: 77.6238 },
];

const EMPTY_FORM = {
  customer_name: '',
  customer_contact: '',
  pickup_location: PICKUP_PRESETS[0].name,
  pickup_lat: PICKUP_PRESETS[0].lat,
  pickup_lng: PICKUP_PRESETS[0].lng,
  delivery_address: DROP_PRESETS[0].name,
  delivery_lat: DROP_PRESETS[0].lat,
  delivery_lng: DROP_PRESETS[0].lng,
  order_type: 'Food',
  priority: 'Normal',
  notes: '',
  auto_assign: true,
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const { pushToast, lastEvent } = useRealtime();
  const navigate = useNavigate();

  const loadOrders = useCallback(async () => {
    try {
      const data = await api.getOrders({
        status: statusFilter,
        order_type: typeFilter,
        priority: priorityFilter,
        search,
      });
      setOrders(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [statusFilter, typeFilter, priorityFilter, search, pushToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, lastEvent]);

  const openCreate = () => {
    setEditingOrder(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (order) => {
    setEditingOrder(order);
    setForm({
      customer_name: order.customer_name,
      customer_contact: order.customer_contact,
      pickup_location: order.pickup_location,
      pickup_lat: order.pickup_lat,
      pickup_lng: order.pickup_lng,
      delivery_address: order.delivery_address,
      delivery_lat: order.delivery_lat,
      delivery_lng: order.delivery_lng,
      order_type: order.order_type,
      priority: order.priority,
      notes: order.notes || '',
      auto_assign: false,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        pickup_lat: parseFloat(form.pickup_lat),
        pickup_lng: parseFloat(form.pickup_lng),
        delivery_lat: parseFloat(form.delivery_lat),
        delivery_lng: parseFloat(form.delivery_lng),
      };
      if (editingOrder) {
        await api.updateOrder(editingOrder.id, payload);
        pushToast(`Order ${editingOrder.order_code} updated.`);
      } else {
        const created = await api.createOrder(payload);
        pushToast(
          created.assigned_rider_name
            ? `Order ${created.order_code} created & auto-assigned to ${created.assigned_rider_name}!`
            : `Order ${created.order_code} created and queued.`
        );
      }
      setModalOpen(false);
      await loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (order) => {
    try {
      await api.completeOrder(order.id);
      pushToast(`Order ${order.order_code} marked as Delivered.`);
      loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleCancel = async (order) => {
    try {
      await api.cancelOrder(order.id);
      pushToast(`Order ${order.order_code} cancelled.`, 'info');
      loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleDelete = async (order) => {
    if (!window.confirm(`Permanently delete ${order.order_code}?`)) return;
    try {
      await api.deleteOrder(order.id);
      pushToast(`Order ${order.order_code} deleted.`, 'info');
      loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">Order Management</h2>
          <p className="text-sm text-slate-500">
            Create, edit, filter, and dispatch Food, Hospitality, and Event orders.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm flex items-center gap-2 shadow-md self-start"
        >
          <Plus className="w-4 h-4" /> New Delivery Order
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, customer, address..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-emerald-500 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Assigned">Assigned</option>
          <option value="In Transit">In Transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
        >
          <option value="All">All Order Types</option>
          <option value="Food">Food</option>
          <option value="Hospitality">Hospitality</option>
          <option value="Event">Event</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-500"
        >
          <option value="All">All Priorities</option>
          <option value="Urgent">Urgent</option>
          <option value="High">High</option>
          <option value="Normal">Normal</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Pickup → Drop</th>
                <th className="px-4 py-3">Type / Priority</th>
                <th className="px-4 py-3">Assigned Rider</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-navy-900">{o.order_code}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-900">{o.customer_name}</p>
                    <p className="text-xs text-slate-500">{o.customer_contact}</p>
                  </td>
                  <td className="px-4 py-3.5 max-w-[260px]">
                    <p className="text-xs font-medium text-slate-700 truncate">{o.pickup_location}</p>
                    <p className="text-xs text-slate-400 truncate">→ {o.delivery_address}</p>
                  </td>
                  <td className="px-4 py-3.5 space-x-1.5 whitespace-nowrap">
                    <StatusBadge label={o.order_type} />
                    <StatusBadge label={o.priority} />
                  </td>
                  <td className="px-4 py-3.5">
                    {o.assigned_rider_name ? (
                      <div>
                        <p className="font-medium text-slate-800">{o.assigned_rider_name}</p>
                        <p className="text-[11px] text-slate-400">
                          {o.distance_km ? `${o.distance_km} km` : ''} {o.estimated_time_min ? `• ~${o.estimated_time_min}m` : ''}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-amber-600">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge label={o.status} dot />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      {o.status === 'Pending' && (
                        <button
                          onClick={() => navigate(`/assignment-engine?order=${o.id}`)}
                          title="Open in Assignment Engine"
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                        >
                          <Cpu className="w-4 h-4" />
                        </button>
                      )}
                      {(o.status === 'Assigned' || o.status === 'In Transit') && (
                        <button
                          onClick={() => handleComplete(o)}
                          title="Mark Delivered"
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => openEdit(o)}
                        title="Edit Order"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {o.status !== 'Delivered' && o.status !== 'Cancelled' && (
                        <button
                          onClick={() => handleCancel(o)}
                          title="Cancel Order"
                          className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(o)}
                        title="Delete Order"
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!orders.length && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOrder ? `Edit ${editingOrder.order_code}` : 'Generate New Delivery Order'}
        subtitle="Select presets or enter custom pickup/delivery coordinates for Haversine matching."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Name *</label>
              <input
                required
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 outline-none"
                placeholder="e.g. Grand Ballroom Event"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Customer Contact *</label>
              <input
                required
                value={form.customer_contact}
                onChange={(e) => setForm({ ...form, customer_contact: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 outline-none"
                placeholder="+91 98450 00000"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pickup Preset</label>
              <select
                onChange={(e) => {
                  const p = PICKUP_PRESETS[Number(e.target.value)];
                  if (p) setForm({ ...form, pickup_location: p.name, pickup_lat: p.lat, pickup_lng: p.lng });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                {PICKUP_PRESETS.map((p, idx) => (
                  <option key={p.name} value={idx}>{p.name}</option>
                ))}
              </select>
              <input
                required
                value={form.pickup_location}
                onChange={(e) => setForm({ ...form, pickup_location: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                placeholder="Pickup restaurant or venue"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Preset</label>
              <select
                onChange={(e) => {
                  const d = DROP_PRESETS[Number(e.target.value)];
                  if (d) setForm({ ...form, delivery_address: d.name, delivery_lat: d.lat, delivery_lng: d.lng });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                {DROP_PRESETS.map((d, idx) => (
                  <option key={d.name} value={idx}>{d.name}</option>
                ))}
              </select>
              <input
                required
                value={form.delivery_address}
                onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                placeholder="Delivery address"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Order Type</label>
              <select
                value={form.order_type}
                onChange={(e) => setForm({ ...form, order_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                <option value="Food">Food</option>
                <option value="Hospitality">Hospitality</option>
                <option value="Event">Event</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Order Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Special Instructions</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              placeholder="e.g. Keep chilled, deliver to VIP entrance..."
            />
          </div>

          {!editingOrder && (
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.auto_assign}
                onChange={(e) => setForm({ ...form, auto_assign: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="text-xs font-semibold text-emerald-900">
                Immediately auto-assign nearest rider using Haversine weighted engine
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingOrder ? 'Save Changes' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

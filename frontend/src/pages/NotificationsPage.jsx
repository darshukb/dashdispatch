import React, { useEffect, useState, useCallback } from 'react';
import {
  Bell,
  CheckCheck,
  Package,
  UserCheck,
  AlertTriangle,
  Truck,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const { pushToast, lastEvent } = useRealtime();

  const load = useCallback(async () => {
    try {
      const data = await api.getNotifications();
      setItems(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load, lastEvent]);

  const handleMarkRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.markAllNotificationsRead();
      pushToast('All notifications marked as read.');
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteNotification(id);
      load();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const iconFor = (cat) => {
    if (cat === 'order') return { Icon: Package, bg: 'bg-orange-50 text-orange-600' };
    if (cat === 'assignment') return { Icon: UserCheck, bg: 'bg-emerald-50 text-emerald-600' };
    if (cat === 'delivery') return { Icon: Truck, bg: 'bg-blue-50 text-blue-600' };
    if (cat === 'warning') return { Icon: AlertTriangle, bg: 'bg-rose-50 text-rose-600' };
    return { Icon: Bell, bg: 'bg-slate-100 text-slate-600' };
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">Notifications</h2>
          <p className="text-sm text-slate-500">
            Real-time alerts for new orders, rider assignments, completions, and availability changes.
          </p>
        </div>
        <button
          onClick={handleMarkAll}
          className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold flex items-center gap-2 self-start"
        >
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>

      <div className="space-y-3">
        {items.map((n) => {
          const { Icon, bg } = iconFor(n.category);
          return (
            <div
              key={n.id}
              className={`bg-white rounded-2xl p-4 border transition-all flex items-start justify-between gap-4 ${
                n.is_read ? 'border-slate-200 opacity-80' : 'border-emerald-300 shadow-card'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-navy-900 text-sm">{n.title}</h4>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {new Date(n.created_at).toLocaleString()}
                    {n.related_order_code ? ` • ${n.related_order_code}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!n.is_read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                  >
                    Read
                  </button>
                )}
                <button
                  onClick={() => handleDelete(n.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
        {!items.length && (
          <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-400">
            No notifications right now.
          </div>
        )}
      </div>
    </div>
  );
}

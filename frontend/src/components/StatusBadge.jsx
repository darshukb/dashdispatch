import React from 'react';

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Transit': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  Reassigned: 'bg-slate-100 text-slate-600 border-slate-200',
  Active: 'bg-blue-50 text-blue-700 border-blue-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Busy: 'bg-orange-50 text-orange-700 border-orange-200',
  Offline: 'bg-slate-100 text-slate-600 border-slate-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Normal: 'bg-slate-100 text-slate-700 border-slate-200',
  Food: 'bg-orange-50 text-orange-700 border-orange-200',
  Hospitality: 'bg-navy-900/10 text-navy-900 border-navy-900/20',
  Event: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Auto: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Manual Override': 'bg-orange-50 text-orange-700 border-orange-200',
};

const DOT_COLORS = {
  Available: 'bg-emerald-500',
  Busy: 'bg-orange-500',
  Offline: 'bg-slate-400',
  Delivered: 'bg-emerald-500',
  'In Transit': 'bg-indigo-500',
  Assigned: 'bg-blue-500',
  Pending: 'bg-amber-500',
  Cancelled: 'bg-rose-500',
  Urgent: 'bg-rose-500',
};

export default function StatusBadge({ label, dot = false }) {
  const style = STATUS_STYLES[label] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dotColor = DOT_COLORS[label];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style}`}
    >
      {dot && dotColor && <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />}
      {label}
    </span>
  );
}

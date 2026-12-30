import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy', trend }) {
  const accentStyles = {
    navy: 'bg-navy-900 text-white',
    green: 'bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20',
    orange: 'bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/20',
    blue: 'bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20',
    amber: 'bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/20',
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentStyles[accent] || accentStyles.navy}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(subtitle || trend) && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">{subtitle}</span>
          {trend && <span className="font-semibold text-emerald-600">{trend}</span>}
        </div>
      )}
    </div>
  );
}

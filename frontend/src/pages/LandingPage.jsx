import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Cpu,
  Zap,
  ShieldCheck,
  BarChart3,
  UtensilsCrossed,
  Building2,
  CalendarHeart,
  ArrowRight,
  Radio,
  CheckCircle2,
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Cpu,
      title: 'Haversine Nearest-Rider Engine',
      desc: 'Computes exact geographical distances and ranks riders using weighted scoring: Distance (40%), ETA (30%), Workload (20%), and Rating (10%).',
      color: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      icon: Radio,
      title: 'Real-Time WebSocket Tracking',
      desc: 'Live Leaflet + OpenStreetMap dispatch board showing pickup hubs, destinations, active routes, and simulated rider movement.',
      color: 'bg-orange-500/10 text-orange-400',
    },
    {
      icon: ShieldCheck,
      title: 'Conflict Prevention & Override',
      desc: 'Prevents double-booking Urgent or Event riders automatically while giving dispatchers full manual override control.',
      color: 'bg-blue-500/10 text-blue-400',
    },
    {
      icon: BarChart3,
      title: 'Analytics & CSV Reporting',
      desc: 'Interactive daily, weekly, and monthly Recharts visualizations with rider leaderboards and instant CSV report exports.',
      color: 'bg-emerald-500/10 text-emerald-400',
    },
  ];

  const domains = [
    {
      icon: UtensilsCrossed,
      title: 'Food Delivery',
      desc: 'Rapid hot-meal dispatch with priority ETA optimization from partner kitchens.',
    },
    {
      icon: Building2,
      title: 'Hospitality',
      desc: 'White-glove concierge hampers, hotel room-service trays, and VIP suite logistics.',
    },
    {
      icon: CalendarHeart,
      title: 'Event Logistics',
      desc: 'Dedicated van routing and conflict-free rider allocation for banquets and conferences.',
    },
  ];

  return (
    <div className="min-h-screen bg-navy-950 text-white overflow-x-hidden">
      {/* Top Navbar */}
      <header className="border-b border-navy-800/80 bg-navy-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-900/40">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight">DashDispatch</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="text-sm font-medium text-slate-300 hover:text-white px-3 py-2 rounded-lg transition-colors"
            >
              Admin Login
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-sm font-semibold bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl transition-all shadow-lg shadow-emerald-900/30 flex items-center gap-1.5"
            >
              Open Dashboard <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 w-[480px] h-[480px] rounded-full bg-orange-500/10 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-navy-800 border border-navy-700 text-xs font-semibold text-emerald-400 mb-6">
              <Zap className="w-3.5 h-3.5 text-orange-400" />
              Powered by Haversine Geo-Scoring &amp; Real-Time WebSockets
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              DashDispatch –{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                Smart Delivery.
              </span>{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
                Smarter Assignments.
              </span>
            </h1>

            <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
              An intelligent nearest-rider delivery assignment engine for food, hospitality and event
              logistics.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="group px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-bold text-base shadow-xl shadow-emerald-900/40 transition-all flex items-center gap-2"
              >
                Get Started
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/assignment-engine')}
                className="px-6 py-3.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-600 text-white font-semibold text-base transition-all"
              >
                Explore Engine
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> FastAPI + SQLite
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> React + Tailwind CSS
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Leaflet + OpenStreetMap
              </span>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-navy-900/90 border border-navy-700/80 rounded-3xl p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-navy-800">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Live Assignment Score
                  </p>
                  <p className="text-lg font-bold text-white mt-0.5">Order ORD-2041 • Urgent Event</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                  94.2 / 100
                </span>
              </div>

              <div className="mt-5 space-y-3.5">
                {[
                  { label: 'Distance to Pickup', weight: '40%', val: 95, color: 'bg-emerald-500' },
                  { label: 'Estimated Arrival Time', weight: '30%', val: 92, color: 'bg-orange-500' },
                  { label: 'Availability & Workload', weight: '20%', val: 100, color: 'bg-blue-400' },
                  { label: 'Performance Rating', weight: '10%', val: 97, color: 'bg-teal-400' },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300 font-medium">
                        {item.label} <span className="text-slate-500">({item.weight})</span>
                      </span>
                      <span className="font-bold text-white">{item.val}</span>
                    </div>
                    <div className="h-2 rounded-full bg-navy-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${item.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-3.5 rounded-2xl bg-navy-800/80 border border-navy-700 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Top Recommended Rider</p>
                  <p className="text-sm font-bold text-white">Rohan Sharma (RDR-101)</p>
                  <p className="text-[11px] text-emerald-400">1.28 km away • ~5 min ETA • 0 load</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white font-bold flex items-center justify-center">
                  #1
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Domains Strip */}
      <section className="py-12 border-y border-navy-800 bg-navy-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-6">
          {domains.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4 p-5 rounded-2xl bg-navy-900 border border-navy-800">
              <div className="w-11 h-11 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white">{title}</h3>
                <p className="text-sm text-slate-400 mt-1">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight">
            Built for High-Precision Dispatch Operations
          </h2>
          <p className="mt-3 text-slate-400">
            Every order is evaluated in real time against rider proximity, workload capacity, traffic-adjusted ETA, and service ratings.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, desc, color }) => (
            <div
              key={title}
              className="p-6 rounded-2xl bg-navy-900 border border-navy-800 hover:border-navy-600 transition-all"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base">{title}</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-navy-800 py-8 text-center text-xs text-slate-500">
        DashDispatch – Nearest-Rider Delivery Assignment Engine • Food, Hospitality &amp; Events Logistics
      </footer>
    </div>
  );
}

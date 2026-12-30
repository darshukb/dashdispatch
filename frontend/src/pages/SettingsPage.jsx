import React, { useEffect, useState } from 'react';
import { Settings, Save, Cpu, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';

export default function SettingsPage() {
  const { admin, refreshProfile } = useAuth();
  const { pushToast } = useRealtime();

  const [profile, setProfile] = useState({
    name: admin?.name || 'Aarav Mehta',
    phone: admin?.phone || '+91 98450 11223',
    role: admin?.role || 'Lead Dispatch Manager',
  });

  const [config, setConfig] = useState({
    weight_distance: 0.4,
    weight_eta: 0.3,
    weight_workload: 0.2,
    weight_rating: 0.1,
    avg_speed_kmh: 28,
    max_workload: 3,
    auto_assign_enabled: true,
    simulation_enabled: true,
    priority_boost_urgent: 1.2,
    priority_boost_high: 1.1,
    priority_boost_normal: 1.0,
  });

  const [savingConfig, setSavingConfig] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then((s) => setConfig(s))
      .catch((err) => pushToast(err.message, 'error'));
  }, [pushToast]);

  const totalWeight = Math.round(
    (Number(config.weight_distance) +
      Number(config.weight_eta) +
      Number(config.weight_workload) +
      Number(config.weight_rating)) *
      100
  );

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const updated = await api.updateSettings({
        weight_distance: Number(config.weight_distance),
        weight_eta: Number(config.weight_eta),
        weight_workload: Number(config.weight_workload),
        weight_rating: Number(config.weight_rating),
        avg_speed_kmh: Number(config.avg_speed_kmh),
        max_workload: Number(config.max_workload),
        auto_assign_enabled: Boolean(config.auto_assign_enabled),
        simulation_enabled: Boolean(config.simulation_enabled),
        priority_boost_urgent: Number(config.priority_boost_urgent),
        priority_boost_high: Number(config.priority_boost_high),
        priority_boost_normal: Number(config.priority_boost_normal),
      });
      setConfig(updated);
      pushToast('Assignment algorithm configuration saved!');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!admin) {
      pushToast('Sign in on the Admin Login page to update your profile.', 'info');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile(profile);
      refreshProfile(updated);
      pushToast('Admin profile updated.');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-500" /> System Settings
        </h2>
        <p className="text-sm text-slate-500">
          Configure admin profile, weighted nearest-rider algorithm parameters, and simulation preferences.
        </p>
      </div>

      {/* Algorithm Config */}
      <form onSubmit={handleSaveConfig} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-bold text-navy-900">Assignment Algorithm Weights</h3>
              <p className="text-xs text-slate-500">Adjust multi-criteria scoring balance (auto-normalized by engine).</p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              totalWeight === 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            Total: {totalWeight}%
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {[
            { key: 'weight_distance', label: 'Distance Weight' },
            { key: 'weight_eta', label: 'Estimated Arrival Time Weight' },
            { key: 'weight_workload', label: 'Availability & Workload Weight' },
            { key: 'weight_rating', label: 'Rider Performance Rating Weight' },
          ].map(({ key, label }) => (
            <div key={key}>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-700">{label}</span>
                <span className="text-navy-900">{Math.round(Number(config[key]) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={config[key]}
                onChange={(e) => setConfig({ ...config, [key]: parseFloat(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Default Avg Speed (km/h)</label>
            <input
              type="number"
              min={8}
              max={80}
              value={config.avg_speed_kmh}
              onChange={(e) => setConfig({ ...config, avg_speed_kmh: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Max Rider Workload</label>
            <input
              type="number"
              min={1}
              max={10}
              value={config.max_workload}
              onChange={(e) => setConfig({ ...config, max_workload: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Urgent Priority Boost</label>
            <input
              type="number"
              step="0.05"
              min={1}
              max={2}
              value={config.priority_boost_urgent}
              onChange={(e) => setConfig({ ...config, priority_boost_urgent: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <p className="text-sm font-bold text-navy-900">Auto-Assign Incoming Orders</p>
              <p className="text-xs text-slate-500">Automatically run engine on new orders</p>
            </div>
            <input
              type="checkbox"
              checked={config.auto_assign_enabled}
              onChange={(e) => setConfig({ ...config, auto_assign_enabled: e.target.checked })}
              className="w-5 h-5 accent-emerald-600"
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <p className="text-sm font-bold text-navy-900">Simulated GPS Movement</p>
              <p className="text-xs text-slate-500">Move riders along routes in Live Tracking</p>
            </div>
            <input
              type="checkbox"
              checked={config.simulation_enabled}
              onChange={(e) => setConfig({ ...config, simulation_enabled: e.target.checked })}
              className="w-5 h-5 accent-emerald-600"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingConfig}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {savingConfig ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </form>

      {/* Admin Profile */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <User className="w-5 h-5 text-orange-500" />
          <div>
            <h3 className="font-bold text-navy-900">Admin Profile</h3>
            <p className="text-xs text-slate-500">Update dispatcher display details.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
            <input
              value={profile.role}
              onChange={(e) => setProfile({ ...profile, role: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {savingProfile ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

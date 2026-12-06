import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Download,
  Edit3,
  LogOut,
  MapPin,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTelemetry } from '../context/TelemetryContext';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import type { EmergencyContact } from '../types';

export function SettingsPage() {
  const {
    buzzerMuted,
    toggleBuzzerMute,
    soundEnabled,
    setSoundEnabled,
    inAppAlertsEnabled,
    setInAppAlertsEnabled,
    browserAlertsEnabled,
    browserPermissionState,
    requestBrowserPermission,
    alerts,
    acknowledgeAlert,
    clearAlerts,
    contacts,
    addContact,
    updateContact,
    deleteContact,
    testContactNotification,
    locationLabel,
    setLocationLabel,
    locationPermissionGranted,
    setLocationPermissionGranted,
    realModeConsent,
    setRealModeConsent,
    canInstallPwa,
    installPwa,
  } = useTelemetry();

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [permMessage, setPermMessage] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRole, setContactRole] = useState<'Primary' | 'Secondary' | 'Family'>('Primary');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactMsg, setContactMsg] = useState('');
  const [contactErr, setContactErr] = useState('');

  const handleRequestBrowser = async () => {
    const res = await requestBrowserPermission();
    if (res === 'granted') setPermMessage('Browser & PWA notifications enabled.');
    else if (res === 'denied')
      setPermMessage(
        'Browser notifications are denied. Allow notifications in browser site settings to receive background alerts.'
      );
    else if (res === 'unsupported')
      setPermMessage('Browser Notification API is unsupported in this browser/context.');
    else setPermMessage('Notification permission prompt dismissed.');
  };

  const sendTestBrowserNotification = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification('SmartSniffer Test Alert', {
            body: 'PWA emergency push channel verified for LPG alerts.',
            icon: '/icon.svg',
          });
          setPermMessage('Service Worker push notification dispatched.');
          return;
        }
      }
      new Notification('SmartSniffer Test Alert', {
        body: 'Notification channel verified for LPG gas threshold alerts.',
      });
      setPermMessage('Test notification dispatched.');
    } else {
      handleRequestBrowser();
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactErr('');
    setContactMsg('');
    try {
      if (editingId) {
        await updateContact(editingId, {
          name: contactName.trim(),
          phone: contactPhone.trim(),
          role: contactRole,
        });
        setContactMsg('Emergency contact updated.');
        setEditingId(null);
      } else {
        await addContact({
          name: contactName.trim(),
          phone: contactPhone.trim(),
          role: contactRole,
          enabled: true,
          verified: false,
        });
        setContactMsg('Emergency contact added.');
      }
      setContactName('');
      setContactPhone('');
    } catch (err) {
      setContactErr(err instanceof Error ? err.message : 'Failed to save contact');
    }
  };

  const startEdit = (c: EmergencyContact) => {
    setEditingId(c.id);
    setContactName(c.name);
    setContactPhone(c.phone);
    setContactRole(c.role);
    setContactErr('');
  };

  const handleTestContact = async (id: string) => {
    const msg = await testContactNotification(id);
    setContactMsg(msg);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
            Emergency Contacts, PWA Push & Preferences
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            SmartSniffer 2.0 Settings & Contacts
          </h1>
        </div>

        {canInstallPwa && (
          <button
            onClick={installPwa}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-lg"
          >
            <Download className="h-4 w-4" />
            Install SmartSniffer Mobile App (PWA)
          </button>
        )}
      </div>

      {/* Emergency Contact Management */}
      <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-sky-400" />
              Emergency Contact Management
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Add Primary, Secondary, and Family contacts to receive emergency alerts. Phone numbers
              are masked in emergency history and public numbers (e.g. 112/911) are blocked.
            </p>
          </div>
        </div>

        <form onSubmit={handleContactSubmit} className="grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-300 mb-1">Contact Name</label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g., Home Caretaker"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Phone Number (E.164 or local)
            </label>
            <input
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="e.g., +91 98XXXXXXXX"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-300 mb-1">Role</label>
            <select
              value={contactRole}
              onChange={(e) =>
                setContactRole(e.target.value as 'Primary' | 'Secondary' | 'Family')
              }
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              <option value="Primary">Primary</option>
              <option value="Secondary">Secondary</option>
              <option value="Family">Family</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
            >
              <Plus className="h-4 w-4" />
              {editingId ? 'Save' : 'Add'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setContactName('');
                  setContactPhone('');
                }}
                className="px-3 py-2.5 rounded-xl bg-slate-800 text-xs text-slate-300"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {contactErr && (
          <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-3 py-2 text-xs text-red-300">
            {contactErr}
          </div>
        )}
        {contactMsg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-300">
            {contactMsg}
          </div>
        )}

        {contacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
            No personal emergency contacts configured yet. Add a contact above to test multi-recipient
            SOS, SMS, and Call notifications.
          </div>
        ) : (
          <div className="space-y-2.5">
            {contacts.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{c.name}</span>
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[10px] font-bold">
                      {c.role}
                    </span>
                    {c.verified && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px]">
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-slate-400 mt-1">{c.maskedPhone || c.phone}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => updateContact(c.id, { enabled: !c.enabled })}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                      c.enabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {c.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    onClick={() => updateContact(c.id, { verified: !c.verified })}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                      c.verified
                        ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {c.verified ? 'Verified' : 'Mark Verified'}
                  </button>
                  <button
                    onClick={() => handleTestContact(c.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-semibold"
                  >
                    <Send className="h-3 w-3" />
                    Test Alert
                  </button>
                  <button
                    onClick={() => startEdit(c)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Edit contact"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteContact(c.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400"
                    title="Delete contact"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Location Permission, Real-Mode Consent & Push Settings */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Bell className="h-4 w-4 text-sky-400" />
            Alert, Sound & PWA Push Notifications
          </h2>

          <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">In-App Toast Alerts</div>
              <div className="text-xs text-slate-400">Pop-up warning & danger banners</div>
            </div>
            <input
              type="checkbox"
              checked={inAppAlertsEnabled}
              onChange={(e) => setInAppAlertsEnabled(e.target.checked)}
              className="h-4 w-4 accent-sky-500"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Piezo & Voice Sound Engine</div>
              <div className="text-xs text-slate-400">Web Audio buzzer & simulated call voice</div>
            </div>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="h-4 w-4 accent-sky-500"
            />
          </label>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/75 border border-slate-800 p-3.5">
            <div>
              <div className="text-sm font-semibold text-white">Buzzer Simulation Mute</div>
              <div className="text-xs text-slate-400">Silence active WARNING/DANGER audio</div>
            </div>
            <button
              onClick={toggleBuzzerMute}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                buzzerMuted
                  ? 'bg-slate-800 border-slate-700 text-slate-300'
                  : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
              }`}
            >
              {buzzerMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {buzzerMuted ? 'Muted' : 'Active'}
            </button>
          </div>

          <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">Browser & PWA Push</div>
                <div className="text-xs text-slate-400">
                  Permission: <span className="font-mono text-sky-300">{browserPermissionState}</span>
                </div>
              </div>
              <BellRing className="h-4 w-4 text-sky-400" />
            </div>
            <p className="text-[11px] text-slate-400">
              {browserPermissionState === 'denied'
                ? 'Permission was denied. Re-enable notifications in browser site settings for background push.'
                : 'Background push notifications depend on browser support and active Service Worker registration.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleRequestBrowser}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold"
              >
                Enable Browser Alerts
              </button>
              <button
                onClick={sendTestBrowserNotification}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
              >
                Send Test Push
              </button>
            </div>
            {permMessage && <p className="text-[11px] text-sky-300">{permMessage}</p>}
          </div>
        </div>

        {/* Location Privacy, Real-Mode Consent & Account */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <MapPin className="h-4 w-4 text-sky-400" />
              Location Privacy & Real-Mode Consent
            </h2>

            <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
              <label className="block text-xs font-medium text-slate-300">
                Configured Installation Location (Optional)
              </label>
              <input
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="e.g., Block B Kitchen Lab"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={locationPermissionGranted}
                  onChange={(e) => setLocationPermissionGranted(e.target.checked)}
                  className="h-4 w-4 accent-sky-500"
                />
                Grant permission to display configured location in Mobile SOS alerts
              </label>
            </div>

            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-red-300">
                <ShieldAlert className="h-4 w-4" />
                Live Hardware Provider Consent (Twilio)
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={realModeConsent}
                  onChange={(e) => setRealModeConsent(e.target.checked)}
                  className="h-4 w-4 accent-red-500 mt-0.5"
                />
                <span>
                  I explicitly authorize real SMS & Voice Calls to verified contacts when operating
                  in <strong>REAL HARDWARE MODE</strong> with server-side Twilio credentials.
                </span>
              </label>
            </div>

            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-white">
                <UserIcon className="h-4 w-4 text-sky-400" />
                Operator Account
              </div>
              {user && (
                <div className="flex justify-between text-slate-300">
                  <span>{user.name}</span>
                  <span className="font-mono text-slate-400">{user.email}</span>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-bold transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out of SmartSniffer
          </button>
        </div>
      </div>

      {/* Notification History */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white">Alert History ({alerts.length})</h2>
          {alerts.length > 0 && (
            <button
              onClick={clearAlerts}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          )}
        </div>

        {alerts.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No alerts in history.</p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {alerts.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900/80 border border-slate-800 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <StatusBadge status={a.level} size="sm" />
                  <div>
                    <div className="text-white font-medium">{a.message}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {new Date(a.timestamp).toLocaleString()} • {a.source}
                    </div>
                  </div>
                </div>
                {a.acknowledged ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledged
                  </span>
                ) : (
                  <button
                    onClick={() => acknowledgeAlert(a.id)}
                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

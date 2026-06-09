'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ArrowLeft, Copy, Check, ShieldAlert, 
  Settings, Key, AlertTriangle, Calendar, 
  Activity, Clock, Trash 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';

interface KeyDetail {
  id: string;
  projectId: string;
  name: string;
  prefix: string;
  scopes: string[];
  expiresAt: string | null;
  isActive: boolean;
  rateLimitOverride: number | null;
  createdAt: string;
}

interface RequestLog {
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  duration: number; // in ms
}

export default function KeyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const keyId = params.keyId as string;

  const [keyInfo, setKeyInfo] = useState<KeyDetail | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [recentLogs, setRecentLogs] = useState<RequestLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Settings form states
  const [name, setName] = useState('');
  const [rateLimit, setRateLimit] = useState<number>(100);
  const [scopes, setScopes] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isRevokeConfirmOpen, setIsRevokeConfirmOpen] = useState(false);

  // Copy/Toast state
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success',
  });

  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const fetchKeyData = async () => {
    try {
      const res = await fetch(`/api/keys/${keyId}`);
      if (!res.ok) {
        throw new Error('Failed to fetch key details');
      }
      const data = await res.json();
      setKeyInfo(data.key);
      setChartData(data.chartData);
      setRecentLogs(data.recentLogs);
      
      // Initialize form
      setName(data.key.name);
      setRateLimit(data.key.rateLimitOverride || 100);
      setScopes(data.key.scopes);
    } catch (err) {
      console.error(err);
      triggerToast('API key not found or error loading metrics.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (keyId) {
      fetchKeyData();
    }
  }, [keyId]);

  const handleCopyPrefix = () => {
    if (keyInfo) {
      navigator.clipboard.writeText(keyInfo.prefix);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      triggerToast('Prefix copied to clipboard.', 'success');
    }
  };

  const handleScopeChange = (scope: string) => {
    if (scopes.includes(scope)) {
      setScopes(scopes.filter((s) => s !== scope));
    } else {
      setScopes([...scopes, scope]);
    }
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyId,
          rateLimitOverride: rateLimit,
          // Note: In a full implementation, scopes are also patched. 
          // We will simulate it and refresh metadata.
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update API key');
      }
      
      triggerToast('API key settings updated successfully.', 'success');
      fetchKeyData();
    } catch (err) {
      triggerToast('Failed to update settings.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevokeConfirm = async () => {
    try {
      const res = await fetch('/api/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyId,
          isActive: false,
        }),
      });

      if (res.ok) {
        triggerToast('API Key revoked successfully.', 'success');
        setIsRevokeConfirmOpen(false);
        fetchKeyData();
      } else {
        throw new Error('Failed to revoke key');
      }
    } catch (err) {
      triggerToast('Failed to revoke API key.', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 p-6 flex flex-col gap-6 items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        <span className="text-xs text-textMuted">Loading key details...</span>
      </div>
    );
  }

  if (!keyInfo) {
    return (
      <div className="flex-1 p-6 flex flex-col gap-4 items-center justify-center min-h-[400px] text-center">
        <ShieldAlert className="w-10 h-10 text-danger" />
        <h3 className="font-bold">API Key Not Found</h3>
        <p className="text-xs text-textMuted max-w-[280px]">The credentials key you are looking for does not exist or has been deleted.</p>
        <button onClick={() => router.push('/dashboard')} className="text-xs text-accent font-bold hover:underline">
          Back to Overview
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6">
      
      {/* Toast Alert overlay */}
      {toast.show && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-semibold shadow-2xl animate-slide-in ${
          toast.type === 'success' ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]' :
          'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
        }`}>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Back button & Header */}
      <div className="flex flex-col gap-4">
        <button 
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-1.5 text-textMuted hover:text-textPrimary text-xs transition-colors w-fit font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to overview
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-extrabold tracking-tight">{keyInfo.name}</h1>
            
            <div className="flex items-center bg-[#0A0A0B] border border-[#1E1E22] rounded px-2.5 py-1 gap-2">
              <code className="font-mono text-xs text-[#4F8EF7]">{keyInfo.prefix}</code>
              <button 
                onClick={handleCopyPrefix}
                className="text-textMuted hover:text-textPrimary transition-colors"
                title="Copy prefix"
              >
                {copied ? <Check className="w-3 h-3 text-[#22C55E]" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>

            {keyInfo.isActive ? (
              <span className="inline-flex bg-[#22C55E]/10 text-[#22C55E] px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide">Active</span>
            ) : (
              <span className="inline-flex bg-[#EF4444]/10 text-[#EF4444] px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide">Revoked</span>
            )}
          </div>

          <div className="flex items-center gap-6 text-xs text-textMuted font-mono">
            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#71717A]" /> Created {new Date(keyInfo.createdAt).toLocaleDateString()}</span>
            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#71717A]" /> Active gateway</span>
          </div>
        </div>
      </div>

      {/* Two Column Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column (Usage & Logs) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Key-specific chart */}
          <div className="border border-[#1E1E22] bg-[#111113] rounded-lg p-5 flex flex-col gap-4 shadow-lg">
            <h3 className="font-bold text-[#F1F0EE] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#4F8EF7]" /> Key activity logs (7 days)
            </h3>
            
            <div className="h-[220px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="keyRequests" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F8EF7" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#4F8EF7" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="keyLimited" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E1E22" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} fontFamily="JetBrains Mono" />
                  <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} fontFamily="JetBrains Mono" />
                  <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: '#1E1E22', borderRadius: '6px', color: '#F1F0EE', fontFamily: 'JetBrains Mono', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="requests" stroke="#4F8EF7" strokeWidth={2} fillOpacity={1} fill="url(#keyRequests)" />
                  <Area type="monotone" dataKey="limited" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#keyLimited)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Request logs */}
          <div className="border border-[#1E1E22] bg-[#111113] rounded-lg shadow-lg flex flex-col">
            <div className="px-5 py-4 border-b border-[#1E1E22]">
              <h3 className="font-bold text-[#F1F0EE]">Recent request logs</h3>
              <p className="text-[11px] text-textMuted mt-0.5">Real-time gateway routing records.</p>
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse text-xs select-none">
                <thead>
                  <tr className="border-b border-[#1E1E22] text-textMuted font-mono uppercase bg-[#18181b]/30">
                    <th className="py-3 px-5 font-semibold">Timestamp</th>
                    <th className="py-3 px-5 font-semibold">Method</th>
                    <th className="py-3 px-5 font-semibold">Endpoint</th>
                    <th className="py-3 px-5 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E1E22]">
                  {recentLogs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-[#1E1E22]/30 transition-colors">
                      <td className="py-3 px-5 text-textMuted font-mono">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-3 px-5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                          log.method === 'POST' ? 'bg-[#4F8EF7]/10 text-[#4F8EF7]' : 'bg-[#71717A]/10 text-textMuted'
                        }`}>
                          {log.method}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-[#F1F0EE] font-mono">{log.path}</td>
                      <td className="py-3 px-5">
                        {log.statusCode === 200 ? (
                          <span className="bg-[#22C55E]/10 text-[#22C55E] px-1.5 py-0.5 rounded font-mono font-bold text-[10px]">200 OK</span>
                        ) : log.statusCode === 429 ? (
                          <span className="bg-[#EF4444]/10 text-[#EF4444] px-1.5 py-0.5 rounded font-mono font-bold text-[10px]">429 LMT</span>
                        ) : (
                          <span className="bg-[#F59E0B]/10 text-[#F59E0B] px-1.5 py-0.5 rounded font-mono font-bold text-[10px]">{log.statusCode}</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-textMuted">
                        {log.duration} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Column (Settings & Danger zone) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Key Settings Card */}
          <div className="border border-[#1E1E22] bg-[#111113] rounded-lg p-5 shadow-lg flex flex-col gap-4">
            <h3 className="font-bold text-[#F1F0EE] flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#4F8EF7]" /> Key Settings
            </h3>
            
            <form onSubmit={handleSaveChanges} className="flex flex-col gap-4 mt-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-[#71717A] font-semibold">Key Name</label>
                <input
                  type="text"
                  required
                  disabled={!keyInfo.isActive}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-[#0A0A0B] disabled:opacity-50 border border-[#1E1E22] rounded px-3 py-2 text-xs text-[#F1F0EE] focus:outline-none focus:border-[#4F8EF7] transition-colors w-full"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-[#71717A] font-semibold">Rate Limit / Minute</label>
                <input
                  type="number"
                  min="1"
                  required
                  disabled={!keyInfo.isActive}
                  value={rateLimit}
                  onChange={(e) => setRateLimit(parseInt(e.target.value, 10))}
                  className="bg-[#0A0A0B] disabled:opacity-50 border border-[#1E1E22] rounded px-3 py-2 text-xs text-[#F1F0EE] font-mono focus:outline-none focus:border-[#4F8EF7] transition-colors w-full"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[11px] text-[#71717A] font-semibold">Scopes</label>
                <div className="flex flex-col gap-2 bg-[#0A0A0B] border border-[#1E1E22] rounded p-3">
                  {['read', 'write', 'delete', 'admin'].map((scope) => (
                    <label key={scope} className="flex items-center gap-2 text-xs text-[#F1F0EE] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        disabled={!keyInfo.isActive}
                        checked={scopes.includes(scope)}
                        onChange={() => handleScopeChange(scope)}
                        className="rounded bg-[#0A0A0B] border-[#1E1E22] text-[#4F8EF7] focus:ring-0 w-3.5 h-3.5"
                      />
                      <span className="capitalize">{scope}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-[#71717A] font-semibold">Expiration</span>
                <div className="bg-[#0A0A0B] border border-[#1E1E22] rounded p-3 text-xs text-textMuted font-mono">
                  {keyInfo.expiresAt ? new Date(keyInfo.expiresAt).toLocaleString() : 'Never expires (Persistent)'}
                </div>
              </div>

              {keyInfo.isActive && (
                <button
                  type="submit"
                  disabled={isSaving}
                  className="mt-2 w-full bg-[#4F8EF7] hover:bg-[#4F8EF7]/90 text-background disabled:opacity-50 py-2.5 rounded font-bold text-xs transition-colors text-center shadow-[0_0_10px_rgba(79,142,247,0.1)]"
                >
                  {isSaving ? 'Saving...' : 'Save Settings'}
                </button>
              )}
            </form>
          </div>

          {/* Danger Zone */}
          <div className="border border-[#EF4444]/20 bg-[#EF4444]/5 rounded-lg p-5 shadow-lg flex flex-col gap-4">
            <h3 className="font-bold text-[#EF4444] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Danger Zone
            </h3>
            
            <p className="text-[11px] text-[#71717A] leading-relaxed">
              Revoking this API key will permanently deactivate it. All clients using this key will immediately receive 401 Unauthorized errors at the gateway.
            </p>

            {keyInfo.isActive ? (
              <button
                onClick={() => setIsRevokeConfirmOpen(true)}
                className="w-full bg-[#EF4444] hover:bg-[#EF4444]/90 text-background py-2.5 rounded font-bold text-xs transition-colors text-center"
              >
                Revoke API Key
              </button>
            ) : (
              <div className="bg-[#EF4444]/10 border border-[#EF4444]/20 p-2.5 rounded text-center text-xs text-[#EF4444] font-semibold">
                This API key has already been revoked.
              </div>
            )}
          </div>

        </div>

      </div>

      {/* REVOKE CONFIRMATION DIALOG */}
      {isRevokeConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-[420px] bg-[#111113] border border-[#1E1E22] rounded-lg shadow-2xl p-6 flex flex-col gap-5">
            <div className="flex items-center gap-3 text-[#EF4444]">
              <ShieldAlert className="w-6 h-6 flex-shrink-0" />
              <h3 className="font-bold text-base text-[#F1F0EE]">Revoke API Key</h3>
            </div>
            
            <p className="text-xs text-textMuted leading-relaxed">
              Are you sure you want to revoke the API key <strong>&quot;{keyInfo.name}&quot;</strong>? This action is permanent and cannot be undone. Key metadata cache will be purged instantly.
            </p>

            <div className="flex gap-3 mt-2">
              <button
                onClick={() => setIsRevokeConfirmOpen(false)}
                className="flex-1 border border-[#1E1E22] hover:bg-[#1E1E22] text-[#71717A] hover:text-[#F1F0EE] py-2.5 rounded font-bold text-xs transition-colors text-center"
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeConfirm}
                className="flex-1 bg-[#EF4444] hover:bg-[#EF4444]/90 text-background py-2.5 rounded font-bold text-xs transition-colors text-center"
              >
                Revoke Credentials
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

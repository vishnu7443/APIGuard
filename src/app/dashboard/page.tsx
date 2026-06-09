'use client';

import React, { useState, useEffect } from 'react';
import { 
  Key, Shield, BarChart3, Plus, Search, 
  Copy, RotateCw, Trash, HelpCircle, 
  AlertTriangle, Check, ArrowUpRight, ShieldAlert 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import CreateKeyModal from '@/components/CreateKeyModal';

interface KeyRecord {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  prefix: string;
  scopes: string[];
  expiresAt: string | null;
  isActive: boolean;
  rateLimitOverride: number | null;
  createdAt: string;
}

interface DashboardStats {
  totalRequests: number;
  activeKeys: number;
  rateLimitHits: number;
  limit: number;
  usagePercent: number;
  plan: 'free' | 'pro' | 'enterprise';
}

export default function DashboardPage() {
  const [keys, setKeys] = useState<KeyRecord[]>([]);
  const [defaultProjectId, setDefaultProjectId] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d');
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isRevokeConfirmOpen, setIsRevokeConfirmOpen] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState<KeyRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Toast notification state
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' | 'info' }>({
    show: false,
    message: '',
    type: 'success',
  });

  const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const fetchData = async () => {
    try {
      // Fetch Keys
      const keysRes = await fetch('/api/keys');
      const keysData = await keysRes.json();
      if (keysRes.ok) {
        setKeys(keysData.keys || []);
        setDefaultProjectId(keysData.defaultProjectId || null);
      }

      // Fetch Stats
      const statsRes = await fetch('/api/dashboard/stats');
      const statsData = await statsRes.json();
      if (statsRes.ok) {
        setStats(statsData.stats);
        setChartData(statsData.chartData);
      }
    } catch (err) {
      console.error(err);
      triggerToast('Failed to retrieve dashboard metrics.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRevokeClick = (key: KeyRecord) => {
    setKeyToRevoke(key);
    setIsRevokeConfirmOpen(true);
  };

  const handleRevokeConfirm = async () => {
    if (!keyToRevoke) return;

    try {
      const res = await fetch('/api/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyId: keyToRevoke.id,
          isActive: false,
        }),
      });

      if (res.ok) {
        triggerToast(`Key "${keyToRevoke.name}" has been revoked successfully.`, 'success');
        fetchData();
      } else {
        throw new Error('Failed to revoke key');
      }
    } catch (err) {
      triggerToast('Failed to revoke API key.', 'error');
    } finally {
      setIsRevokeConfirmOpen(false);
      setKeyToRevoke(null);
    }
  };

  const handleCopyPrefix = (prefix: string) => {
    navigator.clipboard.writeText(prefix);
    triggerToast(`Copied prefix "${prefix}" to clipboard.`, 'success');
  };

  const filteredKeys = keys.filter(
    (k) =>
      k.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.prefix.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-8">
      
      {/* Toast Alert overlay */}
      {toast.show && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-semibold shadow-2xl animate-slide-in ${
          toast.type === 'success' ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]' :
          toast.type === 'error' ? 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]' :
          'bg-[#4F8EF7]/10 border-[#4F8EF7]/30 text-[#4F8EF7]'
        }`}>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Overview</h1>
          <p className="text-sm text-textMuted mt-1">Manage credentials, review active rates, and check gateway status.</p>
        </div>

        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 bg-[#4F8EF7] text-background hover:bg-[#4F8EF7]/90 px-4 py-2 rounded font-bold text-sm transition-all shadow-[0_0_15px_rgba(79,142,247,0.2)]"
        >
          <Plus className="w-4 h-4" /> Create new key
        </button>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: Requests */}
        <div className="border border-[#1E1E22] bg-[#111113] p-5 rounded-lg flex flex-col gap-2">
          <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Requests today</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-[#22C55E]">
              {isLoading ? '---' : stats?.totalRequests.toLocaleString()}
            </span>
            <span className="text-xs text-textMuted font-mono">
              / {isLoading ? '---' : stats?.limit.toLocaleString()}
            </span>
          </div>
          <span className="text-[10px] text-textMuted mt-1 flex items-center gap-1 font-mono">
            Daily limit quota
          </span>
        </div>

        {/* Card 2: Active Keys */}
        <div className="border border-[#1E1E22] bg-[#111113] p-5 rounded-lg flex flex-col gap-2">
          <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Active API keys</span>
          <span className="text-2xl font-bold font-mono text-[#F1F0EE]">
            {isLoading ? '---' : stats?.activeKeys}
          </span>
          <span className="text-[10px] text-textMuted mt-1">Credential access points</span>
        </div>

        {/* Card 3: Rate Limit Hits */}
        <div className="border border-[#1E1E22] bg-[#111113] p-5 rounded-lg flex flex-col gap-2">
          <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Rate limit hits</span>
          <span className={`text-2xl font-bold font-mono ${stats?.rateLimitHits && stats.rateLimitHits > 0 ? 'text-[#EF4444]' : 'text-[#71717A]'}`}>
            {isLoading ? '---' : stats?.rateLimitHits}
          </span>
          <span className="text-[10px] text-textMuted mt-1">Blocked gateway attempts</span>
        </div>

        {/* Card 4: Plan Status */}
        <div className="border border-[#1E1E22] bg-[#111113] p-5 rounded-lg flex flex-col gap-2">
          <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Plan Usage</span>
          <div className="flex items-center justify-between text-xs font-mono mb-1">
            <span className="uppercase text-[#4F8EF7] font-bold">{isLoading ? '---' : stats?.plan}</span>
            <span className="text-[#71717A]">{isLoading ? '---' : stats?.usagePercent}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#1E1E22] overflow-hidden">
            <div 
              className="h-full bg-[#4F8EF7] transition-all duration-500"
              style={{ width: `${stats?.usagePercent || 0}%` }}
            />
          </div>
        </div>

      </div>

      {/* Main Graph (AreaChart) */}
      <div className="border border-[#1E1E22] bg-[#111113] rounded-lg p-5 flex flex-col gap-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-[#F1F0EE]">Request volume</h3>
            <p className="text-xs text-textMuted mt-0.5">Enforcement metrics and aggregate success flow.</p>
          </div>
          
          {/* Time range toggle */}
          <div className="bg-[#0A0A0B] border border-[#1E1E22] rounded p-0.5 flex text-xs font-mono">
            {['24h', '7d', '30d'].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range as any)}
                className={`px-3 py-1 rounded transition-colors ${timeRange === range ? 'bg-[#1E1E22] text-[#4F8EF7] font-bold' : 'text-textMuted hover:text-textPrimary'}`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart 
              data={chartData} 
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F8EF7" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#4F8EF7" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorLimited" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E1E22" vertical={false} />
              <XAxis 
                dataKey="name" 
                stroke="#71717A" 
                fontSize={11} 
                tickLine={false} 
                axisLine={false}
                fontFamily="JetBrains Mono"
              />
              <YAxis 
                stroke="#71717A" 
                fontSize={11} 
                tickLine={false} 
                axisLine={false}
                fontFamily="JetBrains Mono"
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#111113', 
                  borderColor: '#1E1E22', 
                  borderRadius: '6px', 
                  color: '#F1F0EE',
                  fontFamily: 'JetBrains Mono',
                  fontSize: '12px'
                }} 
              />
              <Area 
                type="monotone" 
                dataKey="requests" 
                name="Total Success"
                stroke="#4F8EF7" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorRequests)" 
              />
              <Area 
                type="monotone" 
                dataKey="limited" 
                name="Rate Limited"
                stroke="#EF4444" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorLimited)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Keys Table Container */}
      <div className="border border-[#1E1E22] bg-[#111113] rounded-lg shadow-lg flex flex-col">
        {/* Table Filters */}
        <div className="p-4 border-b border-[#1E1E22] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-textMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search keys..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#0A0A0B] border border-[#1E1E22] rounded pl-9 pr-4 py-1.5 text-xs text-[#F1F0EE] placeholder:text-[#71717A] focus:outline-none focus:border-[#4F8EF7] transition-colors w-full"
            />
          </div>
          <span className="text-xs text-textMuted font-mono">
            {filteredKeys.length} keys total
          </span>
        </div>

        {/* Real Table */}
        <div className="overflow-x-auto w-full">
          {isLoading ? (
            /* Skeleton Shimmer Loading State */
            <div className="p-6 flex flex-col gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex gap-4 items-center animate-pulse">
                  <div className="h-4 bg-[#1E1E22] rounded w-1/4" />
                  <div className="h-4 bg-[#1E1E22] rounded w-1/3" />
                  <div className="h-4 bg-[#1E1E22] rounded w-1/6" />
                  <div className="h-4 bg-[#1E1E22] rounded w-1/6" />
                </div>
              ))}
            </div>
          ) : filteredKeys.length === 0 ? (
            /* Empty State */
            <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-12 h-12 rounded-full border border-dashed border-[#1E1E22] flex items-center justify-center text-textMuted">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#F1F0EE]">No API keys found</h4>
                <p className="text-xs text-textMuted mt-1 max-w-[280px]">Generate your first API key to start validating and rate limiting requests.</p>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 bg-[#4F8EF7]/10 hover:bg-[#4F8EF7]/20 border border-[#4F8EF7]/30 text-[#4F8EF7] px-3.5 py-1.5 rounded font-bold text-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Create key
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="border-b border-[#1E1E22] text-textMuted font-mono uppercase bg-[#18181b]/30">
                  <th className="py-3 px-4 font-semibold">Name</th>
                  <th className="py-3 px-4 font-semibold">Prefix</th>
                  <th className="py-3 px-4 font-semibold">Scopes</th>
                  <th className="py-3 px-4 font-semibold">Rate Limit</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E1E22]">
                {filteredKeys.map((key) => (
                  <tr 
                    key={key.id}
                    className="hover:bg-[#1E1E22]/30 transition-colors cursor-pointer"
                    onClick={() => window.location.href = `/dashboard/keys/${key.id}`}
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#F1F0EE] max-w-[120px] truncate">{key.name}</td>
                    <td className="py-3.5 px-4 font-mono text-[#4F8EF7]">{key.prefix}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-1.5 flex-wrap">
                        {key.scopes.map((s) => (
                          <span key={s} className="bg-[#1E1E22] text-textMuted px-1.5 py-0.5 rounded text-[10px] font-mono capitalize">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-textMuted">
                      {key.rateLimitOverride ? `${key.rateLimitOverride} req/min` : 'Default Plan'}
                    </td>
                    <td className="py-3.5 px-4">
                      {key.isActive ? (
                        <span className="inline-flex items-center gap-1 bg-[#22C55E]/10 text-[#22C55E] px-2 py-0.5 rounded-full font-semibold text-[10px]">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-[#EF4444]/10 text-[#EF4444] px-2 py-0.5 rounded-full font-semibold text-[10px]">
                          Revoked
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleCopyPrefix(key.prefix)}
                          className="p-1 rounded bg-[#0A0A0B] hover:bg-[#1E1E22] text-[#71717A] hover:text-[#F1F0EE] border border-[#1E1E22] transition-colors"
                          title="Copy prefix"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {key.isActive && (
                          <button 
                            onClick={() => handleRevokeClick(key)}
                            className="p-1 rounded bg-[#0A0A0B] hover:bg-[#EF4444]/10 text-[#71717A] hover:text-[#EF4444] border border-[#1E1E22] hover:border-[#EF4444]/20 transition-colors"
                            title="Revoke key"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Quick Actions Banner */}
      <div className="border border-[#1E1E22] bg-gradient-to-r from-[#111113] to-[#141417] rounded-lg p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col gap-1 text-center md:text-left">
          <h4 className="font-bold text-[#F1F0EE] flex items-center justify-center md:justify-start gap-2">
            Ready to integrate API Guard? <ArrowUpRight className="w-4 h-4 text-[#4F8EF7]" />
          </h4>
          <p className="text-xs text-textMuted leading-relaxed max-w-lg">
            Protect your routes using our Express or Fastify middleware package in under 5 minutes. Secure headers and sub-5ms sliding-window rate limiting out-of-the-box.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a 
            href="/docs" 
            className="text-xs font-bold text-[#4F8EF7] hover:underline"
          >
            View integration docs
          </a>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-[#1E1E22] hover:bg-[#2D2D34] text-[#F1F0EE] border border-[#2D2D34] px-4 py-2 rounded font-bold text-xs transition-colors"
          >
            Create key
          </button>
          {stats?.plan === 'free' && (
            <a 
              href="/dashboard/billing" 
              className="bg-[#4F8EF7] text-background hover:bg-[#4F8EF7]/90 px-4 py-2 rounded font-bold text-xs transition-colors"
            >
              Upgrade plan
            </a>
          )}
        </div>
      </div>

      {/* CREATE KEY MODAL */}
      <CreateKeyModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={fetchData}
        projectId={keys[0]?.projectId || defaultProjectId || ''}
      />

      {/* REVOKE CONFIRMATION DIALOG */}
      {isRevokeConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-[420px] bg-[#111113] border border-[#1E1E22] rounded-lg shadow-2xl p-6 flex flex-col gap-5">
            <div className="flex items-center gap-3 text-[#EF4444]">
              <ShieldAlert className="w-6 h-6 flex-shrink-0" />
              <h3 className="font-bold text-base text-[#F1F0EE]">Revoke API Key</h3>
            </div>
            
            <p className="text-xs text-textMuted leading-relaxed">
              Are you sure you want to revoke the API key <strong>&quot;{keyToRevoke?.name}&quot;</strong>? This action is permanent. Any client using this credentials token will be blocked by the API gateway immediately.
            </p>

            <div className="flex gap-3 mt-2">
              <button
                onClick={() => {
                  setIsRevokeConfirmOpen(false);
                  setKeyToRevoke(null);
                }}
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

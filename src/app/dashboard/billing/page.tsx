'use client';

import React, { useState, useEffect } from 'react';
import { 
  CreditCard, Check, Download, AlertTriangle, 
  HelpCircle, ArrowUpRight, FileText, CheckCircle2 
} from 'lucide-react';

interface BillingStats {
  plan: 'free' | 'pro' | 'enterprise';
  planStatus: string;
  totalRequests: number;
  limit: number;
  usagePercent: number;
  orgName: string;
}

interface InvoiceRecord {
  id: string;
  date: string;
  amount: string;
  status: 'paid' | 'failed';
  link: string;
}

interface UsageBreakdown {
  date: string;
  keyName: string;
  requests: number;
  limited: number;
  billable: number;
}

export default function BillingPage() {
  const [stats, setStats] = useState<BillingStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpgrading, setIsUpgrading] = useState(false);

  // Toast notification state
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

  const fetchBillingData = async () => {
    try {
      const res = await fetch('/api/dashboard/stats');
      if (!res.ok) throw new Error('Failed to load stats');
      const data = await res.json();
      setStats({
        plan: data.stats.plan,
        planStatus: 'active',
        totalRequests: data.stats.totalRequests,
        limit: data.stats.limit,
        usagePercent: data.stats.usagePercent,
        orgName: data.stats.orgName || 'My Organization',
      });
    } catch (err) {
      console.error(err);
      triggerToast('Error loading billing records.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  // Usage breakdown mock data
  const usageBreakdown: UsageBreakdown[] = [
    { date: '2026-06-08', keyName: 'production-api', requests: 450, limited: 12, billable: 450 },
    { date: '2026-06-08', keyName: 'testing-sandbox', requests: 45, limited: 0, billable: 45 },
    { date: '2026-06-07', keyName: 'production-api', requests: 380, limited: 8, billable: 380 },
    { date: '2026-06-06', keyName: 'production-api', requests: 520, limited: 35, billable: 520 },
    { date: '2026-06-05', keyName: 'production-api', requests: 410, limited: 5, billable: 410 },
  ];

  // Sum breakdown totals
  const totalRequestsSum = usageBreakdown.reduce((s, item) => s + item.requests, 0);
  const totalLimitedSum = usageBreakdown.reduce((s, item) => s + item.limited, 0);
  const totalBillableSum = usageBreakdown.reduce((s, item) => s + item.billable, 0);

  // Invoice history list
  const invoiceHistory: InvoiceRecord[] = [
    { id: 'INV-001', date: 'Jun 1, 2026', amount: '$9.00', status: 'paid', link: '#' },
    { id: 'INV-002', date: 'May 1, 2026', amount: '$9.00', status: 'paid', link: '#' },
    { id: 'INV-003', date: 'Apr 1, 2026', amount: '$9.00', status: 'paid', link: '#' },
  ];

  const handleExportCSV = () => {
    // Generate CSV string
    const headers = 'Date,API Key Name,Requests,Rate-Limited,Billable Requests\n';
    const rows = usageBreakdown
      .map(
        (r) =>
          `"${r.date}","${r.keyName}",${r.requests},${r.limited},${r.billable}`
      )
      .join('\n');
    
    const csvContent = 'data:text/csv;charset=utf-8,' + headers + rows;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `apiguard-billing-usage-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    triggerToast('CSV usage report downloaded successfully.', 'success');
  };

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    triggerToast('Redirecting to Stripe Checkout...', 'success');
    
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create checkout session');
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL returned from Stripe');
      }
    } catch (err: any) {
      console.error(err);
      triggerToast(err.message || 'Failed to redirect to Stripe.', 'error');
    } finally {
      setIsUpgrading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 p-6 flex flex-col gap-6 items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        <span className="text-xs text-textMuted">Loading billing details...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-8">
      
      {/* Toast Alert overlay */}
      {toast.show && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-semibold shadow-2xl animate-slide-in ${
          toast.type === 'success' ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]' :
          'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
        }`}>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Billing</h1>
        <p className="text-sm text-textMuted mt-1">Review active plan usage quotas, comparison benefits, and past invoices.</p>
      </div>

      {/* Current Plan Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* Left Part: Plan Quotas Progress */}
        <div className="lg:col-span-2 border border-[#1E1E22] bg-[#111113] p-6 rounded-lg flex flex-col justify-between gap-6 shadow-lg">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Current Plan</span>
                <div className="flex items-center gap-3 mt-1.5">
                  <h3 className="text-xl font-extrabold uppercase text-[#F1F0EE] tracking-wide">
                    {stats?.plan} Tier
                  </h3>
                  <span className="bg-[#22C55E]/10 text-[#22C55E] px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wide">Active</span>
                </div>
              </div>
              
              <div className="text-right">
                <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Billing cycle</span>
                <p className="text-xs text-[#F1F0EE] font-mono mt-1.5">Next Invoice: Jul 1, 2026</p>
              </div>
            </div>

            {/* Quota Progress Bar */}
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-textMuted">Cycle request volume usage</span>
                <span className="text-[#F1F0EE] font-bold">
                  {stats?.totalRequests.toLocaleString()} / {stats?.limit.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#0A0A0B] border border-[#1E1E22] overflow-hidden">
                <div 
                  className="h-full bg-[#4F8EF7] transition-all duration-500" 
                  style={{ width: `${stats?.usagePercent || 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action Button */}
          {stats?.plan === 'free' ? (
            <button
              onClick={handleUpgrade}
              disabled={isUpgrading}
              className="w-full md:w-fit bg-[#4F8EF7] hover:bg-[#4F8EF7]/90 text-background px-6 py-2.5 rounded font-bold text-xs transition-colors text-center shadow-[0_0_15px_rgba(79,142,247,0.2)]"
            >
              {isUpgrading ? 'Redirecting...' : 'Upgrade to Pro'}
            </button>
          ) : (
            <button
              onClick={() => triggerToast('Redirecting to Stripe customer portal...', 'success')}
              className="w-full md:w-fit bg-[#1E1E22] hover:bg-[#2D2D34] text-[#F1F0EE] border border-[#2D2D34] px-6 py-2.5 rounded font-bold text-xs transition-colors text-center"
            >
              Manage subscription
            </button>
          )}
        </div>

        {/* Right Part: Current Payment Method */}
        <div className="border border-[#1E1E22] bg-[#111113] p-6 rounded-lg flex flex-col justify-between gap-6 shadow-lg">
          <div>
            <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Payment Method</span>
            <div className="flex items-center gap-4 border border-[#1E1E22] bg-[#0A0A0B] p-4 rounded mt-4">
              <div className="w-10 h-6 bg-[#18181b] border border-[#1E1E22] rounded flex items-center justify-center font-bold text-[#4F8EF7] text-[10px] font-mono select-none">
                VISA
              </div>
              <div>
                <p className="text-xs font-mono text-[#F1F0EE]">•••• •••• •••• 4242</p>
                <p className="text-[10px] text-textMuted mt-0.5">Expires 12 / 2028</p>
              </div>
            </div>
          </div>

          <span className="text-[10px] text-textMuted flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" /> 3D Secure Verification active
          </span>
        </div>

      </div>

      {/* Usage Breakdown Table */}
      <div className="border border-[#1E1E22] bg-[#111113] rounded-lg shadow-lg flex flex-col">
        <div className="p-4 border-b border-[#1E1E22] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-[#F1F0EE]">Usage breakdown</h3>
            <p className="text-xs text-textMuted mt-0.5">Cycle usage metrics per API key credential.</p>
          </div>
          
          <button 
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 border border-[#1E1E22] hover:bg-[#1E1E22] text-[#71717A] hover:text-[#F1F0EE] px-3 py-1.5 rounded font-bold text-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs select-none">
            <thead>
              <tr className="border-b border-[#1E1E22] text-textMuted font-mono uppercase bg-[#18181b]/30">
                <th className="py-3 px-5 font-semibold">Date</th>
                <th className="py-3 px-5 font-semibold">API Key Name</th>
                <th className="py-3 px-5 font-semibold">Requests</th>
                <th className="py-3 px-5 font-semibold">Rate-Limited</th>
                <th className="py-3 px-5 font-semibold text-right">Billable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E1E22]">
              {usageBreakdown.map((r, idx) => (
                <tr key={idx} className="hover:bg-[#1E1E22]/30 transition-colors">
                  <td className="py-3 px-5 text-textMuted font-mono">{r.date}</td>
                  <td className="py-3 px-5 font-semibold text-[#F1F0EE]">{r.keyName}</td>
                  <td className="py-3 px-5 font-mono text-[#F1F0EE]">{r.requests.toLocaleString()}</td>
                  <td className="py-3 px-5 font-mono text-[#EF4444]">{r.limited.toLocaleString()}</td>
                  <td className="py-3 px-5 font-mono text-[#4F8EF7] text-right">{r.billable.toLocaleString()}</td>
                </tr>
              ))}
              {/* Summary Row */}
              <tr className="bg-[#18181b]/40 font-bold border-t border-[#1E1E22]">
                <td className="py-3.5 px-5 text-textMuted uppercase" colSpan={2}>Total Usage</td>
                <td className="py-3.5 px-5 font-mono text-[#F1F0EE]">{totalRequestsSum.toLocaleString()}</td>
                <td className="py-3.5 px-5 font-mono text-[#EF4444]">{totalLimitedSum.toLocaleString()}</td>
                <td className="py-3.5 px-5 font-mono text-[#4F8EF7] text-right">{totalBillableSum.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Plan Comparison Table */}
      <div className="border border-[#1E1E22] bg-[#111113] rounded-lg shadow-lg flex flex-col">
        <div className="px-5 py-4 border-b border-[#1E1E22]">
          <h3 className="font-bold text-[#F1F0EE]">Plan details & features</h3>
          <p className="text-[11px] text-textMuted mt-0.5">Compare plan scalability limits.</p>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs select-none">
            <thead>
              <tr className="border-b border-[#1E1E22] text-textMuted font-mono uppercase bg-[#18181b]/30">
                <th className="py-3 px-5 font-semibold">Tier benefits</th>
                <th className={`py-3 px-5 font-bold ${stats?.plan === 'free' ? 'text-[#4F8EF7]' : ''}`}>Free</th>
                <th className={`py-3 px-5 font-bold ${stats?.plan === 'pro' ? 'text-[#4F8EF7]' : ''}`}>Pro</th>
                <th className={`py-3 px-5 font-bold ${stats?.plan === 'enterprise' ? 'text-[#4F8EF7]' : ''}`}>Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E1E22] font-medium">
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">Price</td>
                <td className="py-3 px-5 font-mono text-[#F1F0EE]">$0</td>
                <td className="py-3 px-5 font-mono text-[#4F8EF7]">$9 / month</td>
                <td className="py-3 px-5 text-textMuted font-mono">Custom Quote</td>
              </tr>
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">Requests / day</td>
                <td className="py-3 px-5 font-mono text-[#F1F0EE]">1,000</td>
                <td className="py-3 px-5 font-mono text-[#F1F0EE]">100,000 (Metered +)</td>
                <td className="py-3 px-5 text-[#22C55E] font-mono">Unlimited</td>
              </tr>
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">API keys</td>
                <td className="py-3 px-5 font-mono text-[#F1F0EE]">3</td>
                <td className="py-3 px-5 font-mono text-[#F1F0EE]">Unlimited</td>
                <td className="py-3 px-5 font-mono text-[#F1F0EE]">Unlimited</td>
              </tr>
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">Analytics</td>
                <td className="py-3 px-5 text-textMuted">Basic (24h)</td>
                <td className="py-3 px-5 text-[#F1F0EE]">Full (30 Days)</td>
                <td className="py-3 px-5 text-[#22C55E]">Real-time logs exporter</td>
              </tr>
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">Email alerts</td>
                <td className="py-3 px-5 text-textMuted">No</td>
                <td className="py-3 px-5 text-[#F1F0EE]">80% Threshold triggers</td>
                <td className="py-3 px-5 text-[#F1F0EE]">Slack + SMS alerts</td>
              </tr>
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">Support</td>
                <td className="py-3 px-5 text-textMuted">Forum</td>
                <td className="py-3 px-5 text-[#F1F0EE]">Priority Email</td>
                <td className="py-3 px-5 text-[#22C55E]">24/7 Phone + Slack</td>
              </tr>
              <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                <td className="py-3 px-5 text-[#71717A] font-mono">SLA Guarantee</td>
                <td className="py-3 px-5 text-textMuted">No</td>
                <td className="py-3 px-5 text-textMuted">No</td>
                <td className="py-3 px-5 text-[#22C55E] font-mono">99.99% uptime</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Billing History Table */}
      <div className="border border-[#1E1E22] bg-[#111113] rounded-lg shadow-lg flex flex-col">
        <div className="px-5 py-4 border-b border-[#1E1E22]">
          <h3 className="font-bold text-[#F1F0EE]">Billing history</h3>
          <p className="text-[11px] text-textMuted mt-0.5">Access previous transaction invoices.</p>
        </div>

        <div className="overflow-x-auto w-full">
          {invoiceHistory.length === 0 ? (
            <div className="py-10 px-6 flex flex-col items-center justify-center text-center gap-2">
              <FileText className="w-8 h-8 text-[#71717A]" />
              <h4 className="font-semibold text-xs text-[#F1F0EE]">No invoice history</h4>
              <p className="text-[10px] text-textMuted">No invoice payments registered for this cycle.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="border-b border-[#1E1E22] text-textMuted font-mono uppercase bg-[#18181b]/30">
                  <th className="py-3 px-5 font-semibold">Invoice Date</th>
                  <th className="py-3 px-5 font-semibold">Amount</th>
                  <th className="py-3 px-5 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">PDF Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E1E22]">
                {invoiceHistory.map((invoice, idx) => (
                  <tr key={idx} className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-3 px-5 text-textMuted font-mono">{invoice.date}</td>
                    <td className="py-3 px-5 font-semibold text-[#F1F0EE] font-mono">{invoice.amount}</td>
                    <td className="py-3 px-5">
                      <span className="bg-[#22C55E]/10 text-[#22C55E] px-2 py-0.5 rounded-full font-bold text-[10px]">
                        {invoice.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <a 
                        href={invoice.link}
                        onClick={(e) => {
                          e.preventDefault();
                          triggerToast(`Downloading invoice ${invoice.id}...`, 'success');
                        }}
                        className="inline-flex p-1 rounded bg-[#0A0A0B] hover:bg-[#1E1E22] text-[#71717A] hover:text-[#F1F0EE] border border-[#1E1E22] transition-colors"
                        title="Download Invoice PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}

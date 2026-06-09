'use client';

import React, { useState } from 'react';
import { SignedIn, SignedOut, UserButton } from '@clerk/nextjs';
import { 
  Key, Shield, BarChart3, CreditCard, Mail, 
  Terminal as TerminalIcon, Check, Copy, ArrowRight, Github 
} from 'lucide-react';

export default function Page() {
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTab, setActiveTab] = useState<'express' | 'fastify' | 'nextjs'>('express');

  const codeSnippets = {
    express: `import { apiGuard } from '@apiguard/express';
import express from 'express';

const app = express();

// Protect routes with 1 line of middleware
app.use(apiGuard({ requiredScopes: ['write:data'] }));

app.post('/api/data', (req, res) => {
  res.json({ data: "Verified", client: req.apiKeyInfo });
});`,
    fastify: `import { apiGuard } from '@apiguard/fastify';
import Fastify from 'fastify';

const fastify = Fastify();

// Register global key verification hook
fastify.addHook('preHandler', apiGuard({ 
  requiredScopes: ['admin'] 
}));

fastify.get('/secure', async (request, reply) => {
  return { status: 'authorized', client: request.apiKeyInfo };
});`,
    nextjs: `import { checkRateLimit } from '@apiguard/next';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  // Validate, rate-limit, and verify scopes in one call
  const rateLimit = await checkRateLimit(req);
  
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Limit Exceeded' }, { 
      status: 429, 
      headers: rateLimit.headers 
    });
  }

  return NextResponse.json({ success: true });
}`
  };

  const copyCodeToClipboard = () => {
    navigator.clipboard.writeText(codeSnippets[activeTab]);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-textPrimary selection:bg-accent/30 selection:text-accent font-sans">
      
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-accent flex items-center justify-center font-mono font-bold text-background text-lg shadow-[0_0_15px_rgba(79,142,247,0.4)]">
              G
            </div>
            <span className="font-mono font-bold tracking-tight text-xl">APIGuard</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm text-textMuted">
            <a href="/docs" className="hover:text-textPrimary transition-colors">Docs</a>
            <a href="#pricing" className="hover:text-textPrimary transition-colors">Pricing</a>
            <a href="https://github.com" className="hover:text-textPrimary flex items-center gap-1.5 transition-colors">
              <Github className="w-4 h-4" /> GitHub
            </a>
          </div>

          <div className="flex items-center gap-4">
            <SignedIn>
              <a 
                href="/dashboard" 
                className="inline-flex items-center justify-center bg-accent text-background hover:bg-accent/90 px-4 py-2 rounded font-semibold text-sm transition-all shadow-[0_0_20px_rgba(79,142,247,0.2)] hover:shadow-[0_0_25px_rgba(79,142,247,0.4)]"
              >
                Go to Dashboard
              </a>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
            <SignedOut>
              <a href="/sign-in" className="hidden sm:inline text-sm text-textMuted hover:text-textPrimary transition-colors mr-2">
                Sign In
              </a>
              <a 
                href="/sign-up" 
                className="inline-flex items-center justify-center bg-accent text-background hover:bg-accent/90 px-4 py-2 rounded font-semibold text-sm transition-all shadow-[0_0_20px_rgba(79,142,247,0.2)] hover:shadow-[0_0_25px_rgba(79,142,247,0.4)]"
              >
                Get Started
              </a>
            </SignedOut>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-20 pb-24 border-b border-border">
        {/* Abstract blur background */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 border border-accent/20 bg-accent/5 px-3 py-1 rounded-full text-xs text-accent font-mono w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              APIs for scalable web intelligence
            </div>
            
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.1]">
              API key management <br />
              <span className="bg-gradient-to-r from-accent to-[#818cf8] bg-clip-text text-transparent">
                without the boilerplate.
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-textMuted max-w-xl leading-relaxed">
              One SDK call to validate, rate-limit, and track every API key. Built for startups needing high-performance developer infrastructure.
            </p>
            
            <div className="flex flex-wrap items-center gap-4 mt-2">
              <SignedIn>
                <a 
                  href="/dashboard" 
                  className="inline-flex items-center justify-center bg-accent text-background hover:bg-accent/90 px-6 py-3 rounded font-bold transition-all gap-2 shadow-[0_0_20px_rgba(79,142,247,0.25)]"
                >
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </a>
              </SignedIn>
              <SignedOut>
                <a 
                  href="/sign-up" 
                  className="inline-flex items-center justify-center bg-accent text-background hover:bg-accent/90 px-6 py-3 rounded font-bold transition-all gap-2 shadow-[0_0_20px_rgba(79,142,247,0.25)]"
                >
                  Start for free <ArrowRight className="w-4 h-4" />
                </a>
              </SignedOut>
              <a 
                href="/docs" 
                className="inline-flex items-center justify-center border border-border hover:border-textMuted bg-surface/40 hover:bg-surface/80 px-6 py-3 rounded font-bold transition-colors"
              >
                View docs
              </a>
            </div>

            <div className="text-xs text-[#52525b] font-mono mt-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-success/80" />
              Trusted by 14,200+ developers globally
            </div>
          </div>

          {/* Interactive Code Terminal */}
          <div className="lg:col-span-5 w-full">
            <div className="border border-border rounded-lg bg-surface shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
              {/* Terminal header */}
              <div className="bg-[#18181b] px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-danger/70" />
                  <div className="w-3 h-3 rounded-full bg-warning/70" />
                  <div className="w-3 h-3 rounded-full bg-success/70" />
                  <span className="text-xs font-mono text-textMuted ml-2">apiguard-middleware.ts</span>
                </div>
                
                <button 
                  onClick={copyCodeToClipboard}
                  className="text-textMuted hover:text-textPrimary transition-colors p-1 hover:bg-[#27272a] rounded"
                  title="Copy code"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              {/* Tab Selector */}
              <div className="flex bg-[#141416] border-b border-border text-xs font-mono">
                <button 
                  onClick={() => setActiveTab('express')}
                  className={`px-4 py-2 border-r border-border hover:bg-[#1c1c1f] transition-colors ${activeTab === 'express' ? 'bg-surface text-accent border-b-2 border-b-accent' : 'text-textMuted'}`}
                >
                  Express.js
                </button>
                <button 
                  onClick={() => setActiveTab('fastify')}
                  className={`px-4 py-2 border-r border-border hover:bg-[#1c1c1f] transition-colors ${activeTab === 'fastify' ? 'bg-surface text-accent border-b-2 border-b-accent' : 'text-textMuted'}`}
                >
                  Fastify
                </button>
                <button 
                  onClick={() => setActiveTab('nextjs')}
                  className={`px-4 py-2 border-r border-border hover:bg-[#1c1c1f] transition-colors ${activeTab === 'nextjs' ? 'bg-surface text-accent border-b-2 border-b-accent' : 'text-textMuted'}`}
                >
                  Next.js App Route
                </button>
              </div>

              {/* Terminal body */}
              <pre className="p-5 overflow-x-auto text-[13px] font-mono text-zinc-300 leading-6 max-h-[300px]">
                <code>{codeSnippets[activeTab]}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-24 border-b border-border max-w-7xl mx-auto px-6">
        <div className="text-center flex flex-col gap-3 mb-16">
          <h2 className="text-sm font-mono uppercase tracking-widest text-accent">Infrastructure Flow</h2>
          <p className="text-3xl font-extrabold tracking-tight">How it works</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
          
          {/* Connector Line for Desktop */}
          <div className="hidden md:block absolute top-[44px] left-[15%] right-[15%] h-[1px] bg-border z-0" />

          {/* Step 1 */}
          <div className="flex flex-col items-center text-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-full bg-surface border border-border flex items-center justify-center text-accent shadow-[0_0_15px_rgba(20,20,22,0.5)]">
              <Key className="w-6 h-6" />
            </div>
            <div className="absolute top-[28px] md:-top-[20px] bg-accent/15 border border-accent/30 text-accent font-mono text-xs px-2 py-0.5 rounded-full">
              01
            </div>
            <h3 className="font-bold text-lg mt-2">Issue Keys</h3>
            <p className="text-sm text-textMuted max-w-xs leading-relaxed">
              Generate SHA-256 hashed API keys with granular scopes and custom rate limits instantly.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-full bg-surface border border-border flex items-center justify-center text-accent shadow-[0_0_15px_rgba(20,20,22,0.5)]">
              <Shield className="w-6 h-6" />
            </div>
            <div className="absolute top-[28px] md:-top-[20px] bg-accent/15 border border-accent/30 text-accent font-mono text-xs px-2 py-0.5 rounded-full">
              02
            </div>
            <h3 className="font-bold text-lg mt-2">Enforce Limits</h3>
            <p className="text-sm text-textMuted max-w-xs leading-relaxed">
              Sliding-window + token-bucket algorithms running on Upstash Redis filter requests in &lt;5ms.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-full bg-surface border border-border flex items-center justify-center text-accent shadow-[0_0_15px_rgba(20,20,22,0.5)]">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div className="absolute top-[28px] md:-top-[20px] bg-accent/15 border border-accent/30 text-accent font-mono text-xs px-2 py-0.5 rounded-full">
              03
            </div>
            <h3 className="font-bold text-lg mt-2">Track Usage</h3>
            <p className="text-sm text-textMuted max-w-xs leading-relaxed">
              Analyze key usage logs on real-time graphs and automatically sync metered billing to Stripe.
            </p>
          </div>

        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-24 border-b border-border bg-[#0d0d0f]/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center flex flex-col gap-3 mb-16">
            <h2 className="text-sm font-mono uppercase tracking-widest text-accent">Platform Capabilities</h2>
            <p className="text-3xl font-extrabold tracking-tight">Security & enforcement, optimized for speed</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Card 1 */}
            <div className="group border border-border bg-surface p-6 rounded-lg hover:border-accent/50 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col gap-4">
              <div className="w-10 h-10 rounded bg-[#1c1c1f] flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Rate Limiting</h3>
              <p className="text-sm text-textMuted leading-relaxed">
                Sliding window + token bucket algorithms running in Redis Lua scripts to enforce strict baseline and burst caps.
              </p>
            </div>

            {/* Card 2 */}
            <div className="group border border-border bg-surface p-6 rounded-lg hover:border-accent/50 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col gap-4">
              <div className="w-10 h-10 rounded bg-[#1c1c1f] flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                <Key className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Key Management</h3>
              <p className="text-sm text-textMuted leading-relaxed">
                Issue, rotate, and instantly revoke API keys. Changes invalidate the Redis caching layer globally in under 1s.
              </p>
            </div>

            {/* Card 3 */}
            <div className="group border border-border bg-surface p-6 rounded-lg hover:border-accent/50 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col gap-4">
              <div className="w-10 h-10 rounded bg-[#1c1c1f] flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Usage Analytics</h3>
              <p className="text-sm text-textMuted leading-relaxed">
                Real-time dashboard charting success and limited request frequencies, filterable by project and API key prefix.
              </p>
            </div>

            {/* Card 4 */}
            <div className="group border border-border bg-surface p-6 rounded-lg hover:border-accent/50 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col gap-4">
              <div className="w-10 h-10 rounded bg-[#1c1c1f] flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Stripe Billing</h3>
              <p className="text-sm text-textMuted leading-relaxed">
                Automated metered usage aggregation and sync. Sync subscription lifecycle and enforce key limits transparently.
              </p>
            </div>

            {/* Card 5 */}
            <div className="group border border-border bg-surface p-6 rounded-lg hover:border-accent/50 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col gap-4">
              <div className="w-10 h-10 rounded bg-[#1c1c1f] flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Email Alerts</h3>
              <p className="text-sm text-textMuted leading-relaxed">
                Dispatches alert warnings asynchronously via Resend when clients hit 80% daily quota thresholds.
              </p>
            </div>

            {/* Card 6 */}
            <div className="group border border-border bg-surface p-6 rounded-lg hover:border-accent/50 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col gap-4">
              <div className="w-10 h-10 rounded bg-[#1c1c1f] flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                <TerminalIcon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">SDK Ready</h3>
              <p className="text-sm text-textMuted leading-relaxed">
                Out-of-the-box integration SDK modules for Express and Fastify servers with complete type declarations.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="py-24 max-w-7xl mx-auto px-6">
        <div className="text-center flex flex-col gap-3 mb-16">
          <h2 className="text-sm font-mono uppercase tracking-widest text-accent">Transparent Tiers</h2>
          <p className="text-3xl font-extrabold tracking-tight">Flexible pricing for growing startups</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Free Tier */}
          <div className="border border-border bg-surface p-8 rounded-lg shadow-lg flex flex-col justify-between">
            <div>
              <div className="text-sm font-mono uppercase text-textMuted tracking-wider mb-2">Free</div>
              <div className="text-4xl font-extrabold font-mono tracking-tight">$0</div>
              <div className="text-xs text-textMuted mt-1">/ month</div>
              
              <hr className="border-border my-6" />
              
              <ul className="flex flex-col gap-3 text-sm">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  <span className="font-mono">1K</span> requests / day limit
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  <span className="font-mono">3</span> API Keys allowed
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Community support forum
                </li>
              </ul>
            </div>
            
            <SignedIn>
              <a 
                href="/dashboard" 
                className="mt-8 inline-flex items-center justify-center border border-border hover:border-textMuted hover:bg-[#1c1c1f] py-2.5 rounded font-semibold text-sm transition-colors text-center w-full"
              >
                Go to Dashboard
              </a>
            </SignedIn>
            <SignedOut>
              <a 
                href="/sign-up" 
                className="mt-8 inline-flex items-center justify-center border border-border hover:border-textMuted hover:bg-[#1c1c1f] py-2.5 rounded font-semibold text-sm transition-colors text-center w-full"
              >
                Get started
              </a>
            </SignedOut>
          </div>

          {/* Pro Tier */}
          <div className="border-2 border-accent bg-[#141417] p-8 rounded-lg shadow-2xl relative flex flex-col justify-between">
            <div className="absolute top-0 right-6 -translate-y-1/2 bg-accent text-background font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded">
              Popular
            </div>
            <div>
              <div className="text-sm font-mono uppercase text-accent tracking-wider mb-2">Pro</div>
              <div className="text-4xl font-extrabold font-mono tracking-tight">$9</div>
              <div className="text-xs text-textMuted mt-1">/ month + metered overages</div>
              
              <hr className="border-border my-6" />
              
              <ul className="flex flex-col gap-3 text-sm">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  <span className="font-mono">100K</span> requests / day limit
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Unlimited API Keys
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Priority Email Support
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Advanced analytics dashboards
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Metered excess charge (<span className="font-mono">$0.0001</span>/req)
                </li>
              </ul>
            </div>
            
            <SignedIn>
              <a 
                href="/dashboard/billing" 
                className="mt-8 inline-flex items-center justify-center bg-accent text-background hover:bg-accent/90 py-2.5 rounded font-semibold text-sm transition-colors text-center w-full shadow-[0_0_15px_rgba(79,142,247,0.25)]"
              >
                Upgrade now
              </a>
            </SignedIn>
            <SignedOut>
              <a 
                href="/sign-up" 
                className="mt-8 inline-flex items-center justify-center bg-accent text-background hover:bg-accent/90 py-2.5 rounded font-semibold text-sm transition-colors text-center w-full shadow-[0_0_15px_rgba(79,142,247,0.25)]"
              >
                Start free trial
              </a>
            </SignedOut>
          </div>

          {/* Enterprise Tier */}
          <div className="border border-border bg-surface p-8 rounded-lg shadow-lg flex flex-col justify-between">
            <div>
              <div className="text-sm font-mono uppercase text-textMuted tracking-wider mb-2">Enterprise</div>
              <div className="text-4xl font-extrabold tracking-tight">Custom</div>
              <div className="text-xs text-textMuted mt-1">Tailored for enterprise scale</div>
              
              <hr className="border-border my-6" />
              
              <ul className="flex flex-col gap-3 text-sm">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Unlimited requests (SLA guaranteed)
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Dedicated database instances
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Custom volume contracts
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-success flex-shrink-0" />
                  Dedicated support slack channel
                </li>
              </ul>
            </div>
            
            <a 
              href="mailto:enterprise@apiguard.com" 
              className="mt-8 inline-flex items-center justify-center border border-border hover:border-textMuted hover:bg-[#1c1c1f] py-2.5 rounded font-semibold text-sm transition-colors text-center"
            >
              Contact sales
            </a>
          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-[#070708] py-16 text-sm text-textMuted">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
          
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-textPrimary">
              <div className="w-6 h-6 rounded bg-accent flex items-center justify-center font-mono font-bold text-background text-sm">G</div>
              <span className="font-mono font-bold tracking-tight">APIGuard</span>
            </div>
            <p className="text-xs text-[#52525b] leading-relaxed">
              Secure, high-performance API key routing, sliding-window rate limiting, and Stripe customer synchronization.
            </p>
          </div>

          <div>
            <h4 className="text-textPrimary font-semibold mb-4 text-xs uppercase tracking-wider font-mono">Product</h4>
            <ul className="flex flex-col gap-2.5">
              <li><a href="/dashboard" className="hover:text-textPrimary transition-colors">Dashboard</a></li>
              <li><a href="#pricing" className="hover:text-textPrimary transition-colors">Pricing</a></li>
              <li><a href="https://status.apiguard.com" className="hover:text-textPrimary transition-colors">API Status</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-textPrimary font-semibold mb-4 text-xs uppercase tracking-wider font-mono">Docs</h4>
            <ul className="flex flex-col gap-2.5">
              <li><a href="/docs" className="hover:text-textPrimary transition-colors">Quickstart Guide</a></li>
              <li><a href="/docs" className="hover:text-textPrimary transition-colors">SDK Reference</a></li>
              <li><a href="/docs" className="hover:text-textPrimary transition-colors">Error Codes</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-textPrimary font-semibold mb-4 text-xs uppercase tracking-wider font-mono">Contact</h4>
            <ul className="flex flex-col gap-2.5">
              <li><a href="mailto:support@apiguard.com" className="hover:text-textPrimary transition-colors">Technical Support</a></li>
              <li><a href="https://github.com" className="hover:text-textPrimary transition-colors">Report Issue</a></li>
              <li className="text-xs text-[#3f3f46] mt-4 font-mono">&copy; 2026 APIGuard Inc.</li>
            </ul>
          </div>

        </div>
      </footer>

    </div>
  );
}

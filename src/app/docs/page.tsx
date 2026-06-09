'use client';

import React, { useState } from 'react';
import { Copy, Check, Terminal, Github, ExternalLink } from 'lucide-react';

export default function DocsPage() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [installTab, setInstallTab] = useState<'npm' | 'yarn' | 'pnpm'>('npm');
  const [integrationTab, setIntegrationTab] = useState<'express' | 'fastify' | 'nextjs'>('express');

  const triggerCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(id);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const installCommands = {
    npm: 'npm install @apiguard/express',
    yarn: 'yarn add @apiguard/express',
    pnpm: 'pnpm add @apiguard/express',
  };

  const integrationSnippets = {
    express: `import { apiGuard } from '@apiguard/express';
import express from 'express';

const app = express();

// Secure your routes in 1 line
app.use(apiGuard({ requiredScopes: ['write:data'] }));

app.post('/api/data', (req, res) => {
  res.json({ success: true, user: req.apiKeyInfo });
});`,
    fastify: `import { apiGuard } from '@apiguard/fastify';
import Fastify from 'fastify';

const fastify = Fastify();

// Register Fastify preHandler hook
fastify.addHook('preHandler', apiGuard({ 
  requiredScopes: ['admin'] 
}));

fastify.get('/secure', async (request, reply) => {
  return { status: 'authorized', client: request.apiKeyInfo };
});`,
    nextjs: `import { checkRateLimit } from '@apiguard/next';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  // Validate API Key and check limits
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

  const authCode = `# Variant 1: Bearer Token (Standard)
curl -H "Authorization: Bearer apig_live_1a2b3c4d..." https://api.apiguard.com/v1/data

# Variant 2: Custom Request Header
curl -H "x-api-key: apig_live_1a2b3c4d..." https://api.apiguard.com/v1/data`;

  const rateLimitJson = `{
  "error": "Rate Limit Exceeded",
  "message": "Rate limit exceeded. Too many requests. Retry after 42 seconds.",
  "reset": 42
}`;

  return (
    <div className="min-h-screen bg-background text-textPrimary selection:bg-accent/30 selection:text-accent font-sans">
      
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.location.href = '/'}>
            <div className="w-8 h-8 rounded bg-accent flex items-center justify-center font-mono font-bold text-background text-lg shadow-[0_0_15px_rgba(79,142,247,0.4)]">
              G
            </div>
            <span className="font-mono font-bold tracking-tight text-xl">APIGuard</span>
          </div>
          
          <div className="flex items-center gap-6 text-sm text-textMuted font-medium">
            <a href="/dashboard" className="hover:text-textPrimary transition-colors">Dashboard</a>
            <a href="https://github.com" className="hover:text-textPrimary flex items-center gap-1.5 transition-colors">
              <Github className="w-4 h-4" /> GitHub
            </a>
          </div>
        </div>
      </nav>

      {/* Main Page Layout Grid */}
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        
        {/* LEFT COLUMN: Sticky Table of Contents */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-28 bg-[#111113]/30 border border-border p-5 rounded-lg select-none">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#71717A] mb-4">Documentation</h3>
          <nav className="flex flex-col gap-2.5 text-sm">
            <a href="#installation" className="text-textMuted hover:text-textPrimary hover:underline transition-all">Installation</a>
            <a href="#integration" className="text-textMuted hover:text-textPrimary hover:underline transition-all">SDK Integration</a>
            <a href="#authentication" className="text-textMuted hover:text-textPrimary hover:underline transition-all">Authentication</a>
            <a href="#ratelimits" className="text-textMuted hover:text-textPrimary hover:underline transition-all">Rate Limit Headers</a>
            <a href="#scopes" className="text-textMuted hover:text-textPrimary hover:underline transition-all">Scopes Reference</a>
            <a href="#errorcodes" className="text-textMuted hover:text-textPrimary hover:underline transition-all">Error Logs</a>
          </nav>
        </aside>

        {/* RIGHT COLUMN: Documentation Content */}
        <div className="lg:col-span-9 flex flex-col gap-12 max-w-3xl">
          
          {/* Main Header */}
          <div className="border-b border-border pb-6">
            <h1 className="text-3xl font-extrabold tracking-tight">API Quickstart</h1>
            <p className="text-textMuted mt-1.5 leading-relaxed">
              Integrate API key validations and sub-5ms rate limiting filters into your microservices in less than 5 lines of code.
            </p>
          </div>

          {/* INSTALLATION */}
          <section id="installation" className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-xl font-bold tracking-tight text-[#F1F0EE]">Installation</h2>
            <p className="text-sm text-textMuted leading-relaxed">
              Install our Node.js client middleware using your package manager of choice:
            </p>

            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              {/* Tab Selector */}
              <div className="flex bg-[#18181b] border-b border-border text-xs font-mono">
                {['npm', 'yarn', 'pnpm'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setInstallTab(tab as any)}
                    className={`px-4 py-2 border-r border-border hover:bg-[#1c1c1f] transition-colors uppercase ${
                      installTab === tab ? 'bg-surface text-accent font-bold border-b-2 border-b-accent' : 'text-textMuted'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
                
                {/* Copy button */}
                <button
                  onClick={() => triggerCopy(installCommands[installTab], 'install')}
                  className="ml-auto text-textMuted hover:text-[#F1F0EE] p-2 pr-4 transition-colors flex items-center gap-1.5 text-xs font-sans"
                >
                  {copiedSection === 'install' ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>
              
              {/* Command Display */}
              <pre className="p-4 overflow-x-auto text-[13px] font-mono text-zinc-300">
                <code>{installCommands[installTab]}</code>
              </pre>
            </div>
          </section>

          {/* INTEGRATION */}
          <section id="integration" className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-xl font-bold tracking-tight text-[#F1F0EE]">SDK Integration</h2>
            <p className="text-sm text-textMuted leading-relaxed">
              Register the middleware globally or protect specific controller routes dynamically.
            </p>

            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              {/* Tab Selector */}
              <div className="flex bg-[#18181b] border-b border-border text-xs font-mono">
                {['express', 'fastify', 'nextjs'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setIntegrationTab(tab as any)}
                    className={`px-4 py-2 border-r border-border hover:bg-[#1c1c1f] transition-colors capitalize ${
                      integrationTab === tab ? 'bg-surface text-accent font-bold border-b-2 border-b-accent' : 'text-textMuted'
                    }`}
                  >
                    {tab === 'nextjs' ? 'Next.js' : tab}
                  </button>
                ))}
                
                {/* Copy button */}
                <button
                  onClick={() => triggerCopy(integrationSnippets[integrationTab], 'integration')}
                  className="ml-auto text-textMuted hover:text-[#F1F0EE] p-2 pr-4 transition-colors flex items-center gap-1.5 text-xs font-sans"
                >
                  {copiedSection === 'integration' ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>
              
              {/* Code Display */}
              <pre className="p-4 overflow-x-auto text-[13px] font-mono text-zinc-300 leading-6 max-h-[300px]">
                <code>{integrationSnippets[integrationTab]}</code>
              </pre>
            </div>
          </section>

          {/* AUTHENTICATION */}
          <section id="authentication" className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-xl font-bold tracking-tight text-[#F1F0EE]">Authentication</h2>
            <p className="text-sm text-textMuted leading-relaxed">
              Our gateway middleware checks headers for tokens. You can authorize curl requests using either the standard HTTP Bearer syntax or a custom header:
            </p>

            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              <div className="flex bg-[#18181b] border-b border-border justify-end">
                <button
                  onClick={() => triggerCopy(authCode, 'auth')}
                  className="text-textMuted hover:text-[#F1F0EE] p-2 pr-4 transition-colors flex items-center gap-1.5 text-xs font-sans"
                >
                  {copiedSection === 'auth' ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-[13px] font-mono text-zinc-300 leading-6">
                <code>{authCode}</code>
              </pre>
            </div>
          </section>

          {/* RATE LIMIT RESPONSE & HEADERS */}
          <section id="ratelimits" className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-xl font-bold tracking-tight text-[#F1F0EE]">Rate Limit Response</h2>
            <p className="text-sm text-textMuted leading-relaxed">
              When a request is blocked by sliding-window or token-bucket caps, the gateway responds with an HTTP status code <strong>429 Too Many Requests</strong> and a JSON body:
            </p>

            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              <pre className="p-4 overflow-x-auto text-[13px] font-mono text-zinc-300 leading-6">
                <code>{rateLimitJson}</code>
              </pre>
            </div>

            <p className="text-sm text-textMuted leading-relaxed mt-2">
              Every route response includes standard headers informing the client of their rate quotas:
            </p>

            {/* Headers Table */}
            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              <table className="w-full text-left border-collapse text-xs select-none">
                <thead>
                  <tr className="border-b border-border text-textMuted font-mono uppercase bg-[#18181b]/30">
                    <th className="py-2.5 px-4 font-semibold">Header Name</th>
                    <th className="py-2.5 px-4 font-semibold">Type</th>
                    <th className="py-2.5 px-4 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#F1F0EE]">X-RateLimit-Limit</td>
                    <td className="py-2.5 px-4 text-textMuted">Integer</td>
                    <td className="py-2.5 px-4 text-textMuted">Total requests allowed within the current window.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#F1F0EE]">X-RateLimit-Remaining</td>
                    <td className="py-2.5 px-4 text-textMuted">Integer</td>
                    <td className="py-2.5 px-4 text-textMuted">Number of remaining requests allowed in this window.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#F1F0EE]">X-RateLimit-Reset</td>
                    <td className="py-2.5 px-4 text-textMuted">Integer</td>
                    <td className="py-2.5 px-4 text-textMuted">Seconds remaining until the rate limit window resets.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#EF4444]">Retry-After</td>
                    <td className="py-2.5 px-4 text-textMuted">Integer</td>
                    <td className="py-2.5 px-4 text-textMuted">Returned only on 429 status codes. Seconds to wait before retrying.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* SCOPES REFERENCE */}
          <section id="scopes" className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-xl font-bold tracking-tight text-[#F1F0EE]">Granular Scopes Reference</h2>
            <p className="text-sm text-textMuted leading-relaxed">
              Restrict credentials to specific actions by binding scopes upon key generation:
            </p>

            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              <table className="w-full text-left border-collapse text-xs select-none">
                <thead>
                  <tr className="border-b border-border text-textMuted font-mono uppercase bg-[#18181b]/30">
                    <th className="py-2.5 px-4 font-semibold">Scope Name</th>
                    <th className="py-2.5 px-4 font-semibold">Allows</th>
                    <th className="py-2.5 px-4 font-semibold">Example Use Case</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#4F8EF7]">read</td>
                    <td className="py-2.5 px-4 text-textMuted">Read-only actions (GET)</td>
                    <td className="py-2.5 px-4 text-textMuted">Client-side listing, GET /v1/users.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#4F8EF7]">write</td>
                    <td className="py-2.5 px-4 text-textMuted">Write/Update actions (POST, PUT)</td>
                    <td className="py-2.5 px-4 text-textMuted">Creating resources, POST /v1/charges.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#4F8EF7]">delete</td>
                    <td className="py-2.5 px-4 text-textMuted">Destructive actions (DELETE)</td>
                    <td className="py-2.5 px-4 text-textMuted">Removing data records, DELETE /v1/user/1.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#EF4444]">admin</td>
                    <td className="py-2.5 px-4 text-[#F1F0EE]">Bypasses all scope controls</td>
                    <td className="py-2.5 px-4 text-textMuted">Internal server cron routines.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* ERROR CODES */}
          <section id="errorcodes" className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-xl font-bold tracking-tight text-[#F1F0EE]">Error Log Reference</h2>
            <p className="text-sm text-textMuted leading-relaxed">
              Standard status logs returned by the API Guard validator router:
            </p>

            <div className="border border-border rounded-lg bg-surface overflow-hidden">
              <table className="w-full text-left border-collapse text-xs select-none">
                <thead>
                  <tr className="border-b border-border text-textMuted font-mono uppercase bg-[#18181b]/30">
                    <th className="py-2.5 px-4 font-semibold">HTTP Code</th>
                    <th className="py-2.5 px-4 font-semibold">Log Meaning</th>
                    <th className="py-2.5 px-4 font-semibold">When It Occurs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#EF4444]">401 Unauthorized</td>
                    <td className="py-2.5 px-4 text-[#F1F0EE] font-semibold">Invalid credentials key</td>
                    <td className="py-2.5 px-4 text-textMuted">Token has expired, was revoked, or does not exist in the database.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#F59E0B]">403 Forbidden</td>
                    <td className="py-2.5 px-4 text-[#F1F0EE] font-semibold">Insufficient scope permission</td>
                    <td className="py-2.5 px-4 text-textMuted">API key has valid credentials but lacks the required action permission scope.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#EF4444]">429 Too Many Requests</td>
                    <td className="py-2.5 px-4 text-[#F1F0EE] font-semibold">Rate limit caps triggered</td>
                    <td className="py-2.5 px-4 text-textMuted">The rolling sliding-window or token-bucket capacity was exhausted.</td>
                  </tr>
                  <tr className="hover:bg-[#1E1E22]/30 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[#EF4444]">402 Payment Required</td>
                    <td className="py-2.5 px-4 text-[#F1F0EE] font-semibold">Plan limit quota exceeded</td>
                    <td className="py-2.5 px-4 text-textMuted">Organization has exceeded the hard daily request caps on the Free plan.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

        </div>

      </div>

    </div>
  );
}

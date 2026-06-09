'use client';

import React, { useState } from 'react';
import { ShieldAlert, Copy, Check, X } from 'lucide-react';

interface CreateKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
  projectId: string; // The parent project to create the key under
}

export default function CreateKeyModal({ isOpen, onClose, onCreated, projectId }: CreateKeyModalProps) {
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<string[]>(['read']);
  const [rateLimitMin, setRateLimitMin] = useState(100);
  const [rateLimitDay, setRateLimitDay] = useState(10000);
  const [expiry, setExpiry] = useState('never');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // State to hold the created raw key details for one-time reveal
  const [revealedKey, setRevealedKey] = useState<{ key: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleScopeChange = (scope: string) => {
    if (scopes.includes(scope)) {
      setScopes(scopes.filter((s) => s !== scope));
    } else {
      setScopes([...scopes, scope]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    // Calculate expiry date
    let expiresAt: string | null = null;
    if (expiry !== 'never') {
      const days = parseInt(expiry, 10);
      const date = new Date();
      date.setDate(date.getDate() + days);
      expiresAt = date.toISOString();
    }

    try {
      const response = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          name,
          scopes,
          expiresAt,
          rateLimitOverride: rateLimitMin, // We map the minute rate limit to rateLimitOverride in the schema
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create API key');
      }

      // Store revealed key for one-time display screen
      setRevealedKey({
        key: data.key,
        name: data.name,
      });

      onCreated(); // Refresh table
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (revealedKey) {
      navigator.clipboard.writeText(revealedKey.key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDone = () => {
    setRevealedKey(null);
    setName('');
    setScopes(['read']);
    setRateLimitMin(100);
    setRateLimitDay(10000);
    setExpiry('never');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-[480px] bg-[#111113] border border-[#1E1E22] rounded-lg shadow-2xl overflow-hidden flex flex-col">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1E1E22] flex items-center justify-between">
          <h3 className="font-bold text-base text-[#F1F0EE]">
            {revealedKey ? 'API Key Created' : 'Create New API Key'}
          </h3>
          {!revealedKey && (
            <button onClick={onClose} className="text-[#71717A] hover:text-[#F1F0EE] transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Revealed Key / Warning Screen */}
        {revealedKey ? (
          <div className="p-6 flex flex-col gap-5">
            {/* Warning Banner */}
            <div className="border border-[#F59E0B]/30 bg-[#F59E0B]/5 rounded p-4 flex gap-3 text-xs text-[#F59E0B] leading-relaxed">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
              <div>
                <p className="font-bold mb-1">Copy this API key now.</p>
                <p>For security reasons, you will never see it again. If you lose this key, you will have to generate a new one.</p>
              </div>
            </div>

            {/* Monospace raw key display */}
            <div className="flex flex-col gap-2">
              <span className="text-xs text-[#71717A] font-semibold">Secret API Key</span>
              <div className="bg-[#0A0A0B] border border-[#1E1E22] rounded p-3.5 flex items-center justify-between gap-4">
                <code className="font-mono text-xs select-all break-all text-[#4F8EF7]">
                  {revealedKey.key}
                </code>
                <button 
                  onClick={copyToClipboard}
                  className="flex-shrink-0 p-2 rounded bg-[#111113] hover:bg-[#1E1E22] text-[#71717A] hover:text-[#F1F0EE] border border-[#1E1E22] transition-all"
                  title="Copy key"
                >
                  {copied ? <Check className="w-4 h-4 text-[#22C55E]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              onClick={handleDone}
              className="mt-4 w-full bg-[#F1F0EE] hover:bg-[#F1F0EE]/95 text-[#0A0A0B] py-2.5 rounded font-bold text-sm transition-colors text-center"
            >
              Done
            </button>
          </div>
        ) : (
          /* Input Form Screen */
          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
            
            {/* Key Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-[#71717A] font-semibold">Key Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="production-backend"
                className="bg-[#0A0A0B] border border-[#1E1E22] rounded px-3 py-2 text-sm text-[#F1F0EE] placeholder:text-[#71717A] focus:outline-none focus:border-[#4F8EF7] transition-colors w-full"
              />
            </div>

            {/* Scopes */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-[#71717A] font-semibold">Scopes / Permissions</label>
              <div className="grid grid-cols-2 gap-3 bg-[#0A0A0B] border border-[#1E1E22] rounded p-3">
                {['read', 'write', 'delete', 'admin'].map((scope) => (
                  <label key={scope} className="flex items-center gap-2.5 text-xs text-[#F1F0EE] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={scopes.includes(scope)}
                      onChange={() => handleScopeChange(scope)}
                      className="rounded bg-[#0A0A0B] border-[#1E1E22] text-[#4F8EF7] focus:ring-0 focus:ring-offset-0 focus:outline-none w-3.5 h-3.5"
                    />
                    <span className="capitalize">{scope}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Limits */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-[#71717A] font-semibold">Limit / Minute</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={rateLimitMin}
                  onChange={(e) => setRateLimitMin(parseInt(e.target.value, 10))}
                  className="bg-[#0A0A0B] border border-[#1E1E22] rounded px-3 py-2 text-sm text-[#F1F0EE] font-mono focus:outline-none focus:border-[#4F8EF7] transition-colors w-full"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-[#71717A] font-semibold">Limit / Day</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={rateLimitDay}
                  onChange={(e) => setRateLimitDay(parseInt(e.target.value, 10))}
                  className="bg-[#0A0A0B] border border-[#1E1E22] rounded px-3 py-2 text-sm text-[#F1F0EE] font-mono focus:outline-none focus:border-[#4F8EF7] transition-colors w-full"
                />
              </div>
            </div>

            {/* Expiry */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-[#71717A] font-semibold">Expiration</label>
              <select
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="bg-[#0A0A0B] border border-[#1E1E22] rounded px-3 py-2 text-sm text-[#F1F0EE] focus:outline-none focus:border-[#4F8EF7] transition-colors w-full appearance-none cursor-pointer"
              >
                <option value="never">Never (Persistent)</option>
                <option value="30">30 Days</option>
                <option value="90">90 Days</option>
                <option value="365">1 Year</option>
              </select>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <span className="text-xs text-[#EF4444] font-semibold leading-relaxed mt-2 bg-[#EF4444]/5 border border-[#EF4444]/20 p-2.5 rounded">
                {errorMsg}
              </span>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 mt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 border border-[#1E1E22] hover:bg-[#1E1E22] text-[#71717A] hover:text-[#F1F0EE] py-2.5 rounded font-bold text-sm transition-colors text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-[#4F8EF7] hover:bg-[#4F8EF7]/90 text-background disabled:opacity-50 py-2.5 rounded font-bold text-sm transition-colors text-center shadow-[0_0_15px_rgba(79,142,247,0.2)]"
              >
                {isLoading ? 'Creating...' : 'Create Key'}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useUser, SignOutButton } from '@clerk/nextjs';
import { 
  LayoutDashboard, Key, BarChart2, CreditCard, 
  Settings, Users, ChevronRight, LogOut 
} from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoaded } = useUser();

  const navItems = [
    { name: 'Overview', icon: LayoutDashboard, path: '/dashboard' },
    { name: 'API Keys', icon: Key, path: '/dashboard' }, // Links to dashboard which has keys table
    { name: 'Usage', icon: BarChart2, path: '/dashboard' },
    { name: 'Billing', icon: CreditCard, path: '/dashboard/billing' },
    { name: 'Settings', icon: Settings, path: '/dashboard' },
    { name: 'Team', icon: Users, path: '/dashboard' },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F1F0EE] flex flex-col md:flex-row">
      
      {/* SIDEBAR - HIDDEN ON MOBILE (Collapses to bottom nav) */}
      <aside className="hidden md:flex flex-col w-[240px] border-r border-[#1E1E22] bg-[#111113] fixed top-0 bottom-0 left-0 z-30 p-6 justify-between select-none">
        
        <div className="flex flex-col gap-8">
          {/* Logo wordmark */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => router.push('/')}>
            <div className="w-7 h-7 rounded bg-[#4F8EF7] flex items-center justify-center font-mono font-bold text-background text-sm shadow-[0_0_10px_rgba(79,142,247,0.3)]">
              G
            </div>
            <span className="font-mono font-bold tracking-tight text-lg">APIGuard</span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            {navItems.map((item, idx) => {
              // Highlight active item
              // For "API Keys" and "Usage", they map to dashboard overview, so we check path equality
              const isActive = pathname === item.path && (idx === 0 || pathname !== '/dashboard/billing');
              return (
                <button
                  key={item.name}
                  onClick={() => router.push(item.path)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-all group w-full text-left ${
                    isActive 
                      ? 'bg-[#4F8EF7]/15 text-[#4F8EF7] border-l-2 border-[#4F8EF7]' 
                      : 'text-[#71717A] hover:text-[#F1F0EE] hover:bg-[#1E1E22]/50'
                  }`}
                >
                  <item.icon className={`w-4 h-4 transition-transform ${isActive ? 'text-[#4F8EF7]' : 'text-[#71717A] group-hover:scale-110'}`} />
                  {item.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User profile block */}
        <div className="border-t border-[#1E1E22] pt-4 mt-auto flex flex-col gap-4">
          <div className="flex items-center gap-3">
            {/* Clerk User Avatar */}
            {isLoaded && user?.imageUrl ? (
              <img 
                src={user.imageUrl} 
                alt="Avatar" 
                className="w-9 h-9 rounded-full object-cover border border-[#1E1E22] select-none"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#4F8EF7] to-[#c084fc] flex items-center justify-center font-bold text-background text-xs select-none">
                {isLoaded && user?.firstName ? user.firstName[0].toUpperCase() : 'U'}
              </div>
            )}
            
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold truncate leading-tight">
                {isLoaded && user ? (user.fullName || user.username || 'Developer') : 'Loading...'}
              </span>
              <span className="text-[10px] text-[#71717A] leading-tight flex items-center gap-1 truncate max-w-[145px]">
                {isLoaded && user ? (user.primaryEmailAddress?.emailAddress || 'Owner') : 'Owner'} <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              </span>
            </div>
          </div>

          <SignOutButton signOutOptions={{ redirectUrl: '/' }}>
            <button className="flex justify-between items-center text-xs text-[#71717A] hover:text-[#F1F0EE] cursor-pointer transition-colors pt-2 w-full text-left">
              <span className="font-mono bg-[#1E1E22] px-2 py-0.5 rounded text-[10px] text-[#4F8EF7] border border-[#1E1E22]">PRO TIER</span>
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </SignOutButton>
        </div>

      </aside>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#111113] border-t border-[#1E1E22] px-4 py-2 flex items-center justify-around select-none">
        {navItems.slice(0, 4).map((item, idx) => {
          const isActive = pathname === item.path && (idx === 0 || pathname !== '/dashboard/billing');
          return (
            <button
              key={item.name}
              onClick={() => router.push(item.path)}
              className={`flex flex-col items-center gap-1 p-2 rounded text-[10px] font-medium transition-all ${
                isActive ? 'text-[#4F8EF7]' : 'text-[#71717A]'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.name}</span>
            </button>
          );
        })}
        <button
          onClick={() => router.push('/')}
          className="flex flex-col items-center gap-1 p-2 text-[#71717A]"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit</span>
        </button>
      </nav>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 md:pl-[240px] pb-20 md:pb-0 min-h-screen flex flex-col">
        {children}
      </main>

    </div>
  );
}

import { SignIn } from '@clerk/nextjs';
import Link from 'next/link';

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#F1F0EE] flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-[#4F8EF7]/10 rounded-full blur-[100px] pointer-events-none" />
      
      {/* Top brand header */}
      <div className="mb-8 flex flex-col items-center gap-3 z-10 select-none">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <div className="w-8 h-8 rounded bg-[#4F8EF7] flex items-center justify-center font-mono font-bold text-background text-lg shadow-[0_0_15px_rgba(79,142,247,0.4)]">
            G
          </div>
          <span className="font-mono font-bold tracking-tight text-xl">APIGuard</span>
        </Link>
        <p className="text-xs text-[#71717A] tracking-wider font-medium uppercase font-mono">
          Developer Authentication
        </p>
      </div>

      {/* SignIn Form Container */}
      <div className="z-10 w-full max-w-[440px] flex justify-center">
        <SignIn 
          signUpUrl="/sign-up" 
          redirectUrl="/dashboard"
        />
      </div>

      {/* Footer link back to home */}
      <div className="mt-8 text-xs text-[#71717A] z-10">
        <Link href="/" className="hover:text-[#F1F0EE] transition-colors flex items-center gap-1">
          &larr; Back to landing page
        </Link>
      </div>
    </div>
  );
}

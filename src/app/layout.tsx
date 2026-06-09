import React from 'react';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';

export const metadata = {
  title: 'API Guard Gateway',
  description: 'Developer API key management and high-performance rate limiting gateway.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: '#4F8EF7',
          colorBackground: '#111113',
          colorInputBackground: '#0A0A0B',
          colorInputText: '#F1F0EE',
          colorTextSecondary: '#71717A',
          colorText: '#F1F0EE',
        },
        elements: {
          card: 'border border-[#1E1E22] bg-[#111113] shadow-[0_20px_50px_rgba(0,0,0,0.5)]',
          footerActionLink: 'text-[#4F8EF7] hover:text-[#4F8EF7]/90 font-semibold',
          headerTitle: 'text-[#F1F0EE]',
          headerSubtitle: 'text-[#71717A]',
          socialButtonsBlockButton: 'border border-[#1E1E22] bg-[#0A0A0B] text-[#F1F0EE] hover:bg-[#111113] transition-colors',
          formButtonPrimary: 'bg-[#4F8EF7] text-[#0A0A0B] hover:bg-[#4F8EF7]/90 font-semibold',
          formFieldLabel: 'text-[#F1F0EE]',
          formFieldInput: 'border border-[#1E1E22] bg-[#0A0A0B] text-[#F1F0EE] focus:border-[#4F8EF7] focus:ring-1 focus:ring-[#4F8EF7] transition-all',
          dividerText: 'text-[#71717A]',
          dividerLine: 'bg-[#1E1E22]',
        }
      }}
    >
      <html lang="en">
        <body>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}

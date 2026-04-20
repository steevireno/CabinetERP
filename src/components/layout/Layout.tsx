import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TrialBanner } from '../ui/TrialBanner';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <TrialBanner />
        {children}
      </main>
    </div>
  );
}

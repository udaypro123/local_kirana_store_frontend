import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import LocationAccessGate from './LocationAccessGate';
import { RealtimeProvider } from '@/shared/contexts/RealtimeContext';
import CustomerAssistant from '@/shared/components/CustomerAssistant';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <LocationAccessGate>
      <RealtimeProvider>
        <div className="flex h-screen overflow-hidden bg-transparent">
          {/* Sidebar */}
          <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

          {/* Main content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <Header onMenuClick={() => setSidebarOpen(true)} />
            <main className="flex-1 overflow-y-auto p-4 md:p-6">
              <Outlet />
            </main>
          </div>

          {/* Mobile overlay */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 bg-[color:var(--overlay-color)] z-20 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}
          <CustomerAssistant />
        </div>
      </RealtimeProvider>
    </LocationAccessGate>
  );
}

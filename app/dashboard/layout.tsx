'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  HeartPulse,
  Cpu,
  LineChart,
  Layers,
  ShoppingBag,
  AlertTriangle,
  Award,
  Calculator,
  MessageSquare,
  Upload,
  History,
  Settings,
  Sparkles,
  Plus,
  FileText,
  Menu,
  X,
  LogOut
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { QuickCreateModal } from '@/components/QuickCreateModal';
import { useAuth, useBusiness } from '@/components/AuthContext';

const NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Ask AI Co-Pilot', href: '/dashboard/agent', icon: MessageSquare, highlight: true },
  { label: 'Financial Health', href: '/dashboard/health', icon: HeartPulse },
  { label: 'Time Machine', href: '/dashboard/time-machine', icon: LineChart },
  { label: 'Simulate / What-If', href: '/dashboard/scenarios', icon: Layers },
  { label: 'Commerce Intelligence', href: '/dashboard/commerce', icon: ShoppingBag },
  { label: 'Digital Twin', href: '/dashboard/twin', icon: Cpu },
  { label: 'Risk Graph', href: '/dashboard/risk', icon: AlertTriangle },
  { label: 'Finance Readiness', href: '/dashboard/readiness', icon: Award },
  { label: 'Loan Simulator', href: '/dashboard/loan-simulator', icon: Calculator },
  { label: 'Reports & PDF Brief', href: '/dashboard/reports', icon: FileText },
  { label: 'Data Import & OCR', href: '/dashboard/import', icon: Upload },
  { label: 'Audit Trail', href: '/dashboard/audit', icon: History },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
];

interface NavContentProps {
  pathname: string;
  userEmail: string;
  merchantName: string;
  onNavigate: () => void;
  onLogout: () => void;
}

function NavContent({ pathname, userEmail, merchantName, onNavigate, onLogout }: NavContentProps) {
  return (
    <div className="flex flex-col h-full bg-[#0B2A20] text-[#FAFAF7]">
      {/* Sidebar Header */}
      <div className="p-5 border-b border-[#1B4537] flex items-center justify-between shrink-0">
        <Link href="/" className="flex items-center gap-3" onClick={onNavigate}>
          <BrandLogo className="w-8 h-8" />
          <div className="flex flex-col">
            <span className="font-display text-xl font-bold tracking-tight text-[#FAFAF7] leading-none">
              Merchant<span className="text-[#10B981]">OS</span>
            </span>
            <span className="font-numeral text-[9px] uppercase tracking-[0.2em] text-[#A7F3D0] font-medium mt-0.5">
              Digital Bahi-Khata
            </span>
          </div>
        </Link>
        <button
          onClick={onNavigate}
          className="md:hidden p-2 rounded-lg text-[#A7F3D0] hover:text-[#FAFAF7] hover:bg-[#0F3327] transition-colors"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-[#0F3327] text-[#10B981] font-bold border border-[#1B4537] shadow-xs'
                  : item.highlight
                  ? 'bg-[#071D16] text-[#FAFAF7] border border-[#1B4537] hover:border-[#10B981]/40'
                  : 'text-[#D1D5DB] hover:text-[#FAFAF7] hover:bg-[#0F3327]'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#10B981]' : item.highlight ? 'text-[#C9922E]' : 'text-[#9CA3AF]'}`} />
              <span>{item.label}</span>
              {item.highlight && (
                <span className="ml-auto flex items-center gap-1 text-[9px] bg-[#C9922E] text-[#0B2A20] font-bold px-1.5 py-0.5 rounded shadow-xs font-numeral">
                  <Sparkles className="w-2.5 h-2.5" /> AI
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Session Footer */}
      <div className="p-4 border-t border-[#1B4537] bg-[#071D16] space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="truncate pr-1">
            <div className="text-xs font-bold text-[#FAFAF7] truncate">{merchantName}</div>
            <div className="text-[10px] text-[#A7F3D0] truncate font-numeral">{userEmail}</div>
          </div>
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse shrink-0 ml-2" />
        </div>

        <button
          onClick={onLogout}
          className="w-full py-2 px-3 rounded-lg bg-[#0B2A20] hover:bg-[#DC2626]/20 border border-[#1B4537] hover:border-[#DC2626]/40 text-[#D1D5DB] hover:text-[#EF4444] font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );
}

function DashboardLayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const { user, signOut } = useAuth();
  const { businessId, businessName } = useBusiness();

  const userEmail = user?.email ?? 'rukmini.store@merchantos.in';
  const merchantName = businessName ?? "Rukmini's Kirana Store";

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const closeMobileNav = () => setIsMobileNavOpen(false);

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#13221C] flex flex-col font-sans selection:bg-[#059669]/20 selection:text-[#0B2A20] overflow-x-clip">
      <QuickCreateModal
        businessId={businessId}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => window.location.reload()}
      />

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-[#1B4537] flex-col fixed inset-y-0 left-0 z-40 bg-[#0B2A20]">
        <NavContent
          pathname={pathname}
          userEmail={userEmail}
          merchantName={merchantName}
          onNavigate={closeMobileNav}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile Drawer Backdrop */}
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity duration-300 md:hidden ${
          isMobileNavOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={closeMobileNav}
      />

      {/* Mobile Drawer Menu */}
      <aside
        className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#0B2A20] z-50 border-r border-[#1B4537] shadow-2xl transform transition-transform duration-300 ease-in-out md:hidden ${
          isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <NavContent
          pathname={pathname}
          userEmail={userEmail}
          merchantName={merchantName}
          onNavigate={closeMobileNav}
          onLogout={handleLogout}
        />
      </aside>

      {/* Main Content Area */}
      <div className="w-full md:pl-64 flex-1 flex flex-col min-w-0 max-w-full overflow-x-clip bg-[#FAFAF7]">
        {/* Top Command Bar */}
        <header className="h-16 border-b border-[#E8E5DD] bg-white/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 gap-2 max-w-full overflow-x-clip">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsMobileNavOpen(true)}
              className="md:hidden p-2 rounded-lg text-[#0B2A20] bg-[#F3F3ED] hover:bg-[#E8E5DD] border border-[#DCD8CD] transition-colors shrink-0"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/dashboard" className="flex items-center gap-2 md:hidden font-display text-lg font-bold text-[#0B2A20] shrink-0">
              <BrandLogo className="w-6 h-6" />
              <span>MerchantOS</span>
            </Link>

            <div className="hidden sm:flex items-center gap-2.5 text-xs text-[#6B7280] min-w-0">
              <span className="text-[11px] uppercase tracking-wider font-numeral shrink-0">Workspace:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] font-numeral text-[10px] font-semibold flex items-center gap-1.5 truncate max-w-[160px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#059669] shrink-0" />
                {merchantName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/dashboard/twin"
              className="hidden sm:flex text-xs bg-[#F3F3ED] hover:bg-[#E8E5DD] text-[#4B5563] hover:text-[#0B2A20] border border-[#DCD8CD] px-3 py-1.5 rounded-lg font-numeral text-[11px] items-center gap-2 transition-colors max-w-[180px] truncate"
              title="Verified Auth Session"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-pulse shrink-0" />
              <span className="max-w-[130px] truncate">{userEmail}</span>
            </Link>

            <button
              onClick={() => setIsModalOpen(true)}
              className="text-xs bg-white hover:bg-[#F3F3ED] text-[#0B2A20] border border-[#DCD8CD] px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all shadow-2xs shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#059669]" />
              <span className="hidden xs:inline">Record</span> Entry
            </button>

            <Link
              href="/dashboard/agent"
              className="text-xs bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all shadow-sm shadow-[#0B2A20]/15 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="hidden xs:inline">Ask</span> AI
            </Link>
          </div>
        </header>

        {/* Dashboard Main Route Content */}
        <main className="flex-1 p-3.5 sm:p-7 overflow-y-auto overflow-x-clip max-w-full pb-28 md:pb-8 bg-[#FAFAF7]">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B2A20]/95 backdrop-blur-md border-t border-[#1B4537] px-2 py-1.5 flex items-center justify-around text-[#D1D5DB]">
          <Link
            href="/dashboard"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-all ${
              pathname === '/dashboard' ? 'text-[#10B981] font-bold' : 'hover:text-[#FAFAF7]'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] mt-0.5 font-medium">Home</span>
          </Link>

          <Link
            href="/dashboard/agent"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-all ${
              pathname === '/dashboard/agent' ? 'text-[#10B981] font-bold' : 'hover:text-[#FAFAF7]'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span className="text-[10px] mt-0.5 font-medium">Ask AI</span>
          </Link>

          <Link
            href="/dashboard/scenarios"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-all ${
              pathname === '/dashboard/scenarios' ? 'text-[#10B981] font-bold' : 'hover:text-[#FAFAF7]'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span className="text-[10px] mt-0.5 font-medium">Simulate</span>
          </Link>

          <Link
            href="/dashboard/time-machine"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-all ${
              pathname === '/dashboard/time-machine' ? 'text-[#10B981] font-bold' : 'hover:text-[#FAFAF7]'
            }`}
          >
            <LineChart className="w-5 h-5" />
            <span className="text-[10px] mt-0.5 font-medium">Runway</span>
          </Link>

          <Link
            href="/dashboard/twin"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-all ${
              pathname === '/dashboard/twin' ? 'text-[#10B981] font-bold' : 'hover:text-[#FAFAF7]'
            }`}
          >
            <Cpu className="w-5 h-5" />
            <span className="text-[10px] mt-0.5 font-medium">Twin</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardLayoutContent>{children}</DashboardLayoutContent>;
}

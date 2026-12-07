// Sidebar layout with nav links and icon styling
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Package,
  CalendarDays,
  FileText,
  Users,
  ShieldCheck,
  UserX,
  AlertTriangle,
} from 'lucide-react';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/requests', label: 'Requests', icon: ClipboardList },
  { to: '/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/stock', label: 'Stock', icon: Package },
  { to: '/camps', label: 'Camps', icon: CalendarDays },
  { to: '/donors', label: 'Donors', icon: Users },
  { to: '/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/users', label: 'Users', icon: UserX },
  { to: '/fraud', label: 'Fraud Flags', icon: AlertTriangle },
  { to: '/reports', label: 'Reports', icon: FileText },
];

export default function SidebarLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-[#F7F8FC]">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-6 py-6 font-bold text-2xl text-[#1E1B4B] tracking-tight">LifeLink</div>
        <nav className="flex-1 px-4 pb-6 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  isActive
                    ? 'bg-blue-50 text-[#2563EB]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-auto p-8">{children}</main>
    </div>
  );
}

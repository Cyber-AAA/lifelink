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
    <div className="flex h-screen bg-gray-50">
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 font-bold text-xl text-blue-700 tracking-tight">LifeLink</div>
        <nav className="flex-1 px-4 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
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

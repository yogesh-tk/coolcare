import { Outlet } from 'react-router-dom';
import {
  ClipboardList,
  HardHat,
  Layers,
  LayoutDashboard,
  Receipt,
  Star,
  User,
  Users
} from 'lucide-react';
import DashboardShell from './DashboardShell';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/workers', label: 'Workers', icon: HardHat },
  { to: '/admin/catalog', label: 'Brands & Models', icon: Layers },
  { to: '/admin/billing', label: 'Billing & Payments', icon: Receipt },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/profile', label: 'Profile', icon: User }
];

const AdminLayout = () => (
  <DashboardShell title="Admin Control Center" sectionLabel="Admin Menu" navItems={navItems}>
    <Outlet />
  </DashboardShell>
);

export default AdminLayout;

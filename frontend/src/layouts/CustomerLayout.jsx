import { Outlet } from 'react-router-dom';
import {
  AlertTriangle,
  History,
  LayoutDashboard,
  Receipt,
  Star,
  User
} from 'lucide-react';
import DashboardShell from './DashboardShell';

const navItems = [
  { to: '/customer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/customer/new-request', label: 'Raise Complaint', icon: AlertTriangle },
  { to: '/customer/tracking', label: 'Track Requests', icon: History },
  { to: '/customer/invoices', label: 'Bills & Payments', icon: Receipt },
  { to: '/customer/reviews', label: 'Reviews', icon: Star },
  { to: '/customer/profile', label: 'Profile', icon: User }
];

const CustomerLayout = () => (
  <DashboardShell title="Customer Portal" sectionLabel="Customer Menu" navItems={navItems}>
    <Outlet />
  </DashboardShell>
);

export default CustomerLayout;

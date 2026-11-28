import { Outlet } from 'react-router-dom';
import { Briefcase, LayoutDashboard, Receipt, Star, User } from 'lucide-react';
import DashboardShell from './DashboardShell';

const navItems = [
  { to: '/worker', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/worker/jobs', label: 'Assigned Jobs', icon: Briefcase },
  { to: '/worker/bills', label: 'My Bills', icon: Receipt },
  { to: '/worker/reviews', label: 'Job Reviews', icon: Star },
  { to: '/worker/profile', label: 'Profile', icon: User }
];

const WorkerLayout = () => (
  <DashboardShell title="Technician Workspace" sectionLabel="Worker Menu" navItems={navItems}>
    <Outlet />
  </DashboardShell>
);

export default WorkerLayout;

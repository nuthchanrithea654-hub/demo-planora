import { NavLink } from 'react-router-dom';
import { CalendarDays, CalendarHeart, CheckSquare, LayoutDashboard } from 'lucide-react';

export default function StudioNav() {
  return (
    <div className="studio-nav" aria-label="Workspace views">
      <NavLink end to="/studio">
        <LayoutDashboard size={17} /> Overview
      </NavLink>
      <NavLink to="/calendar">
        <CalendarDays size={17} /> Calendar
      </NavLink>
      <NavLink to="/tasks">
        <CheckSquare size={17} /> Tasks
      </NavLink>
      <NavLink to="/templates">
        <CalendarHeart size={17} /> Templates
      </NavLink>
    </div>
  );
}

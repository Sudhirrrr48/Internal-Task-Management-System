'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  FolderKanban, 
  CheckSquare, 
  Users, 
  Settings, 
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserRole } from '@/context/RoleContext';
import { useAppStore } from '@/store/useAppStore';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Projects', href: '/projects', icon: FolderKanban },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare },
  { name: 'Team', href: '/team', icon: Users },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, isManager, setCurrentUser } = useUserRole();
  const isSidebarCollapsed = useAppStore((state) => state.isSidebarCollapsed);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);
  const projects = useAppStore((state) => state.projects);

  const storeSetCurrentUser = useAppStore((state) => state.setCurrentUser);

  const handleLogout = async () => {
    // 1. Clear store immediately
    storeSetCurrentUser(null);
    // 2. Sign out from Supabase
    await supabase.auth.signOut();
    // 3. Hard navigate — ensures all React state is fully reset
    toast.success('Logged out successfully');
    router.push('/login');
  };

  // Filter projects


  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={cn(
          "fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 lg:hidden transition-opacity",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      <aside className={cn(
        "fixed lg:sticky top-0 left-0 h-screen bg-white border-r border-slate-100 flex flex-col z-50 transition-all duration-300",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        isSidebarCollapsed ? "w-20" : "w-64"
      )}>
        <div className={cn("p-6 flex items-center", isSidebarCollapsed ? "justify-center" : "justify-between")}>
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-xl">G</span>
            </div>
            {!isSidebarCollapsed && (
              <span className="font-bold text-lg text-slate-900 font-display whitespace-nowrap">GarunaCDX</span>
            )}
          </div>
          <button 
            onClick={toggleSidebar} 
            className="hidden lg:flex p-1.5 rounded-lg hover:bg-slate-50 text-slate-400"
          >
            {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-400 lg:hidden">
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

      <div className="px-4 py-2">
        {!isSidebarCollapsed && (
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-4 px-2">General</p>
        )}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-xl transition-all group",
                  isActive 
                    ? "bg-primary text-white shadow-lg shadow-primary/20" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900",
                  isSidebarCollapsed && "justify-center px-0"
                )}
                title={isSidebarCollapsed ? item.name : ""}
              >
                <item.icon className={cn("w-5 h-5 shrink-0", isActive ? "text-white" : "text-slate-400 group-hover:text-slate-900")} />
                {!isSidebarCollapsed && <span className="font-medium text-sm">{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex-1" />

      <div className="p-4 border-t border-slate-50 space-y-1">
        <Link 
          href="/settings" 
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-xl text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-all",
            isSidebarCollapsed && "justify-center px-0"
          )}
          title={isSidebarCollapsed ? "Settings" : ""}
        >
          <Settings className="w-5 h-5 text-slate-400 shrink-0" />
          {!isSidebarCollapsed && <span className="text-sm font-medium">Settings</span>}
        </Link>
        <button 
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-destructive hover:bg-destructive/5 transition-all",
            isSidebarCollapsed && "justify-center px-0"
          )}
          title={isSidebarCollapsed ? "Log out" : ""}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!isSidebarCollapsed && <span className="text-sm font-medium">Log out</span>}
        </button>
      </div>
    </aside>
    </>
  );
};

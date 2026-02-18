'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useRole } from '@/contexts/role-context';
import { Button } from '@/components/ui/button';
import { RoleSwitcher } from '@/components/role-switcher';
import { NotificationBell } from '@/components/notification-bell';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { FileText, Plus, PanelLeftClose, PanelLeft, Package, Palette, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

const SIDEBAR_KEY = 'nammos_sidebar_collapsed';

const allNavItems = [
  { href: '/quotations', label: 'Quotations', icon: FileText, siteEngineerAccess: false },
  { href: '/site-visits', label: 'Site Visits', icon: MapPin, siteEngineerAccess: true },
  { href: '/products', label: 'Products', icon: Package, siteEngineerAccess: false },
  { href: '/materials', label: 'Materials', icon: Palette, siteEngineerAccess: false },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role } = useRole();
  const [collapsed, setCollapsed] = useState(false);
  const isSiteEngineer = role === 'site_engineer';
  const navItems = allNavItems.filter((item) => !isSiteEngineer || item.siteEngineerAccess);
  const homeHref = isSiteEngineer ? '/site-visits' : '/quotations';

  useEffect(() => {
    const stored = localStorage.getItem(SIDEBAR_KEY);
    if (stored === 'true') setCollapsed(true);
  }, []);

  // Redirect site engineers away from restricted pages
  useEffect(() => {
    if (isSiteEngineer && !pathname.startsWith('/site-visits')) {
      router.replace('/site-visits');
    }
  }, [isSiteEngineer, pathname, router]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem(SIDEBAR_KEY, String(next));
  };

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex min-h-screen bg-background">
        {/* Sidebar */}
        <aside
          className={cn(
            'sticky top-0 z-40 flex h-screen shrink-0 flex-col border-r bg-nammos-charcoal transition-[width] duration-200 ease-in-out',
            collapsed ? 'w-[68px]' : 'w-60'
          )}
        >
          {/* Logo + collapse toggle */}
          <div className="flex h-14 items-center justify-between px-3">
            <Link href={homeHref} className={cn('flex items-center gap-2 overflow-hidden', collapsed && 'justify-center w-full')}>
              {collapsed ? (
                <Image src="/logo.svg" alt="NaMMos" width={36} height={26} priority className="shrink-0" />
              ) : (
                <Image src="/logo.svg" alt="NaMMos" width={110} height={26} priority />
              )}
            </Link>
            {!collapsed && (
              <Button variant="ghost" size="icon-sm" onClick={toggle} className="shrink-0 text-muted-foreground hover:text-foreground">
                <PanelLeftClose className="size-4" />
              </Button>
            )}
          </div>

          <Separator />

          {/* Expand button when collapsed */}
          {collapsed && (
            <div className="flex justify-center pt-3">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon-sm" onClick={toggle} className="text-muted-foreground hover:text-foreground">
                    <PanelLeft className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Expand sidebar</TooltipContent>
              </Tooltip>
            </div>
          )}

          {/* New Quotation button */}
          {role === 'salesperson' && (
            <div className={cn('pt-4', collapsed ? 'px-2' : 'px-3')}>
              {collapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link href="/quotations/new">
                      <Button className="w-full" size="icon">
                        <Plus className="size-4" />
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">New Quotation</TooltipContent>
                </Tooltip>
              ) : (
                <Link href="/quotations/new">
                  <Button className="w-full gap-2" size="sm">
                    <Plus className="size-4" />
                    New Quotation
                  </Button>
                </Link>
              )}
            </div>
          )}

          {/* Nav links */}
          <nav className={cn('flex-1 space-y-1 pt-4', collapsed ? 'px-2' : 'px-3')}>
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              const button = (
                <Button
                  variant="ghost"
                  className={cn(
                    'w-full gap-3',
                    collapsed ? 'justify-center' : 'justify-start',
                    isActive && 'bg-primary/10 text-primary'
                  )}
                  size={collapsed ? 'icon' : 'default'}
                >
                  <item.icon className="size-4 shrink-0" />
                  {!collapsed && item.label}
                </Button>
              );

              return collapsed ? (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>
                    <Link href={item.href}>{button}</Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              ) : (
                <Link key={item.href} href={item.href}>{button}</Link>
              );
            })}
          </nav>

          {/* Bottom: role switcher */}
          <div className={cn('border-t', collapsed ? 'p-2' : 'p-3')}>
            <RoleSwitcher collapsed={collapsed} />
          </div>
        </aside>

        {/* Main area */}
        <div className="flex flex-1 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-end border-b bg-background/95 backdrop-blur-sm px-4 md:px-6">
            <NotificationBell />
          </header>

          {/* Page content */}
          <main className="flex-1 p-4 md:p-6">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}

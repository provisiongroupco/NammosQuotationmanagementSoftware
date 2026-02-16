'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRole } from '@/contexts/role-context';
import { getNotificationsForRole, markAsRead, markAllAsRead, getUnreadCount } from '@/lib/store/notification-store';
import { Notification } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function NotificationBell() {
  const { role } = useRole();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(() => {
    setNotifications(getNotificationsForRole(role));
    setUnreadCount(getUnreadCount(role));
  }, [role]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleClick = (notification: Notification) => {
    markAsRead(notification.id);
    refresh();
    router.push(`/quotations/${notification.quotationId}`);
  };

  const handleMarkAllRead = () => {
    markAllAsRead(role);
    refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="h-auto p-0 text-xs text-muted-foreground" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="max-h-72">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No notifications
            </div>
          ) : (
            notifications.slice(0, 20).map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="flex flex-col items-start gap-1 p-3 cursor-pointer"
                onClick={() => handleClick(n)}
              >
                <div className="flex w-full items-center gap-2">
                  {!n.read && <span className="size-2 rounded-full bg-primary shrink-0" />}
                  <span className={`text-sm font-medium ${n.read ? 'text-muted-foreground' : ''}`}>
                    {n.title}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground pl-4">{n.message}</span>
                <span className="text-[10px] text-muted-foreground pl-4">
                  {new Date(n.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

'use client';

import { useRole } from '@/contexts/role-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserCircle } from 'lucide-react';

interface RoleSwitcherProps {
  collapsed?: boolean;
}

export function RoleSwitcher({ collapsed = false }: RoleSwitcherProps) {
  const { role, setRole } = useRole();

  const trigger = (
    <DropdownMenuTrigger asChild>
      <Button
        variant="ghost"
        className={collapsed ? 'w-full justify-center' : 'w-full justify-start gap-2'}
        size={collapsed ? 'icon' : 'default'}
      >
        <UserCircle className="size-5 shrink-0" />
        {!collapsed && (
          <>
            <span className="capitalize truncate">{role.replace('_', ' ')}</span>
            <Badge
              variant={role === 'manager' ? 'default' : 'secondary'}
              className={`text-[10px] px-1.5 ml-auto ${role === 'site_engineer' ? 'bg-teal-500/20 text-teal-400 border-teal-500/30' : ''}`}
            >
              {role === 'manager' ? 'MGR' : role === 'site_engineer' ? 'SE' : 'SALES'}
            </Badge>
          </>
        )}
      </Button>
    </DropdownMenuTrigger>
  );

  return (
    <DropdownMenu>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{trigger}</TooltipTrigger>
          <TooltipContent side="right">
            Switch Role ({role.replace('_', ' ')})
          </TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}
      <DropdownMenuContent align={collapsed ? 'center' : 'end'} side={collapsed ? 'right' : 'top'}>
        <DropdownMenuLabel>Switch Role</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setRole('manager')}>
          <span className="flex items-center gap-2">
            Manager
            {role === 'manager' && (
              <Badge variant="default" className="text-[10px]">Active</Badge>
            )}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setRole('salesperson')}>
          <span className="flex items-center gap-2">
            Sales Person
            {role === 'salesperson' && (
              <Badge variant="secondary" className="text-[10px]">Active</Badge>
            )}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setRole('site_engineer')}>
          <span className="flex items-center gap-2">
            Site Engineer
            {role === 'site_engineer' && (
              <Badge className="text-[10px] bg-teal-500/20 text-teal-400 border-teal-500/30">Active</Badge>
            )}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

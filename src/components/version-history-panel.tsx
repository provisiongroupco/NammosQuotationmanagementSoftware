'use client';

import { Version } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Clock, User } from 'lucide-react';
import { formatCurrency } from '@/lib/store/quotation-store';

interface VersionHistoryPanelProps {
  versions: Version[];
  currentVersion: number;
}

export function VersionHistoryPanel({ versions, currentVersion }: VersionHistoryPanelProps) {
  const sorted = [...versions].sort((a, b) => b.versionNumber - a.versionNumber);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="size-4" />
          Log
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-96">
          <div className="space-y-3">
            {sorted.map((version, idx) => (
              <div key={version.id}>
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-bold">
                      v{version.versionNumber}
                    </div>
                    {idx < sorted.length - 1 && (
                      <div className="mt-1 h-8 w-px bg-border" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{version.changeDescription}</span>
                      {version.versionNumber === currentVersion && (
                        <Badge variant="default" className="text-[10px]">Current</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="size-3" />
                        {version.changedBy}
                      </span>
                      <span>
                        {new Date(version.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {version.snapshot.items.length} items — {formatCurrency(version.snapshot.totalAmount)}
                    </div>
                  </div>
                </div>
                {idx < sorted.length - 1 && <Separator className="mt-3" />}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

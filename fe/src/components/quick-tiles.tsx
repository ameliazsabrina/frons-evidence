import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import * as Icons from "lucide-react";

type Tile = { label: string; icon: keyof typeof Icons };

export function QuickTiles({ title, items }: { title: string; items: Tile[] }) {
  return (
    <Card className="rounded-xl border bg-card p-3">
      <div className="mb-2 px-1 text-xs font-medium tracking-wide text-muted-foreground">
        {title}
      </div>
      <div className="grid gap-2">
        {items.map(({ label, icon }) => {
          const Icon = Icons[icon] as React.ComponentType<{
            className?: string;
            "aria-hidden"?: boolean;
          }>;
          if (!Icon) return null;
          return (
            <Button
              key={label}
              variant="outline"
              className="h-10 justify-start rounded-lg border bg-background font-normal"
            >
              <Icon className="mr-2 h-4 w-4" aria-hidden={true} />
              {label}
            </Button>
          );
        })}
      </div>
    </Card>
  );
}

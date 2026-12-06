"use client";

import { WifiOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-provider";

export default function OfflinePage() {
  const { t } = useApp();

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md border-border/80 text-center shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
            <WifiOff className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">{t.offlineTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted-foreground">{t.offlineDesc}</p>
          <Button
            className="w-full gap-2 bg-emerald-700 text-white hover:bg-emerald-800"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4" />
            {t.retryBtn}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

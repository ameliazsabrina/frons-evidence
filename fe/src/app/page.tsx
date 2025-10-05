"use client";
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { TaskComposer } from "@/components/task-composer";
import { QuickTiles } from "@/components/quick-tiles";
import { WalletConnection } from "@/components/wallet-connection";
import {
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";

function HomePageContent() {
  const [refreshKey, setRefreshKey] = useState(0);
  const router = useRouter();

  const handleMessageSent = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);
  return (
    <>
      <Sidebar key={refreshKey} />
      <SidebarInset>
        <div className="container mx-auto px-4 md:px-6 py-4 md:py-6 max-w-6xl">
          <div className="mx-auto">
            <header className="mb-6 flex items-center justify-between">
              <SidebarTrigger className="hidden md:flex" />
              <div className="flex-1" />
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full bg-transparent"
                  onClick={() => router.push("/chat")}
                >
                  <MessageSquare className="mr-2 h-4 w-4" aria-hidden="true" />
                  Chat
                </Button>
                {/* <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full bg-transparent"
                >
                  <Tag className="mr-2 h-4 w-4" aria-hidden="true" />
                  Pricing
                </Button> */}
                <WalletConnection />
              </div>
            </header>
            <section className="mb-6 flex flex-col items-center text-center">
              <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                Your AI Research Assistant for Smarter Work
              </h1>
              <p className="mt-3 max-w-2xl text-pretty text-sm text-muted-foreground md:text-base">
                Describe what you need help with or pick from the options below.
                Frons handles the heavy lifting so you can focus on what
                matters.
              </p>
            </section>

            <section className="mb-10">
              <TaskComposer onMessageSent={handleMessageSent} />
            </section>

            <section className="space-y-4">
              <p className="text-center text-sm text-muted-foreground">
                Or get started quickly
              </p>
              <div className="grid">
                <QuickTiles
                  title="I NEED HELP TO"
                  items={[
                    { label: "Find Research Papers", icon: "Search" },
                    { label: "Write a Summary", icon: "PenLine" },
                    { label: "Review Sources", icon: "BookMarked" },
                    { label: "Understand Data", icon: "BarChart3" },
                  ]}
                />
              </div>
            </section>
          </div>
        </div>
      </SidebarInset>
    </>
  );
}

export default function HomePage() {
  return <HomePageContent />;
}

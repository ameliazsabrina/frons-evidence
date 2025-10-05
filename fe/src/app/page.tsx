"use client";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { TaskComposer } from "@/components/task-composer";
import { QuickTiles } from "@/components/quick-tiles";
import {
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tag } from "lucide-react";

function HomePageContent() {
  return (
    <>
      <Sidebar />
      <SidebarInset>
        <div className="container mx-auto px-4 md:px-6 py-4 md:py-6 max-w-6xl">
          <div className="mx-auto">
            <header className="mb-6 flex items-center justify-between">
              <SidebarTrigger className="hidden md:flex" />
              <div className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                className="rounded-full bg-transparent"
              >
                <Tag className="mr-2 h-4 w-4" aria-hidden="true" />
                Pricing
              </Button>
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

            {/* Composer */}
            <section className="mb-10">
              <TaskComposer />
            </section>

            {/* Quick builders */}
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

import Link from "next/link";

import { Button } from "@/core/ui/button";

// Placeholder landing. The full Before / After toggle lands in Phase 4.
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Termi Officer Dashboard</h1>
        <p className="max-w-md text-muted-foreground">
          Farmer support requests, triaged by AI and approved by regional officers.
        </p>
      </div>
      <div className="flex gap-3">
        <Button variant="outline" render={<Link href="/before" />}>
          Before
        </Button>
        <Button render={<Link href="/after" />}>After</Button>
      </div>
    </main>
  );
}

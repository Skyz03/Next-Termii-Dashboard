import { BeforeAfterToggle } from "@/core/ui/before-after-toggle";
import { NextSteps } from "@/core/ui/next-steps";

export default function Home() {
  return (
    <main className="mx-auto grid max-w-6xl gap-8 p-4 sm:p-6 lg:grid-cols-[1fr_360px] lg:py-12">
      <section className="space-y-6">
        <div className="space-y-3">
          <p className="text-sm font-medium text-sky-700 dark:text-sky-400">Termi · farmer support</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Farmers need help in season. Officers are overloaded.
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Seasonal SMS campaigns reach thousands of farmers, and they text back about pests, seed and advice in
            Swahili, Hausa, French and English. Each request has to reach the right regional officer, fast.
          </p>
        </div>
        <BeforeAfterToggle />
      </section>
      <aside>
        <NextSteps />
      </aside>
    </main>
  );
}

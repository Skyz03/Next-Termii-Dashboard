import type { Metadata } from "next";

import { SetupNotice } from "@/core/ui/setup-notice";
import { CampaignTable } from "@/features/legacy/components/CampaignTable";
import { DeliveryStats } from "@/features/legacy/components/DeliveryStats";
import { LegacySidebar } from "@/features/legacy/components/LegacySidebar";
import { RawInbox } from "@/features/legacy/components/RawInbox";
import { getCampaigns, getDeliveryTotals, getRawReplies } from "@/features/legacy/queries";

export const metadata: Metadata = { title: "Before · Campaign Manager" };
export const dynamic = "force-dynamic";

export default async function BeforePage() {
  let data;
  try {
    const [totals, campaigns, replies] = await Promise.all([
      getDeliveryTotals(),
      getCampaigns(),
      getRawReplies(),
    ]);
    data = { totals, campaigns, replies };
  } catch (error) {
    return (
      <main className="p-6">
        <SetupNotice error={error} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white p-4 font-[Arial,sans-serif] text-black">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="border-b border-gray-400 pb-1">
          <h1 className="text-lg font-bold">SMS Campaign Manager: Delivery Report</h1>
          <p className="text-xs text-gray-600">
            {data.totals.campaigns} campaigns · all regions
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <LegacySidebar messageCount={data.replies.length} />

          <div className="min-w-0 flex-1 space-y-6">
            <section id="dashboard" className="scroll-mt-14 space-y-3">
              <h2 className="border-b border-gray-300 text-base font-bold">Dashboard</h2>
              <DeliveryStats totals={data.totals} />
              <div>
                <h3 className="mb-1 text-sm font-bold">Campaigns ({data.campaigns.length})</h3>
                <CampaignTable campaigns={data.campaigns} />
              </div>
            </section>

            <section id="messages" className="scroll-mt-14">
              <h2 className="mb-2 border-b border-gray-300 text-base font-bold">
                Messages: Inbox ({data.replies.length})
              </h2>
              <div className="overflow-x-auto">
                <RawInbox replies={data.replies} />
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

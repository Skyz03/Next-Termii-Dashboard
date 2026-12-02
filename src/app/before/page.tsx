import type { Metadata } from "next";

import { SetupNotice } from "@/core/ui/setup-notice";
import { DeliveryStats } from "@/features/legacy/components/DeliveryStats";
import { RawInbox } from "@/features/legacy/components/RawInbox";
import { getDeliveryTotals, getRawReplies } from "@/features/legacy/queries";

export const metadata: Metadata = { title: "Before · Campaign Manager" };
export const dynamic = "force-dynamic";

export default async function BeforePage() {
  let data;
  try {
    const [totals, replies] = await Promise.all([getDeliveryTotals(), getRawReplies()]);
    data = { totals, replies };
  } catch (error) {
    return (
      <main className="p-6">
        <SetupNotice error={error} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white p-4 font-[Arial,sans-serif] text-black">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="border-b border-gray-400 pb-1">
          <h1 className="text-lg font-bold">SMS Campaign Manager: Delivery Report</h1>
          <p className="text-xs text-gray-600">
            {data.totals.campaigns} campaigns · all regions
          </p>
        </div>

        <DeliveryStats totals={data.totals} />

        <div>
          <h2 className="mb-1 text-sm font-bold">Inbox: Replies ({data.replies.length})</h2>
          <RawInbox replies={data.replies} />
        </div>
      </div>
    </main>
  );
}

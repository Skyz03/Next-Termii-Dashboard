import type { CampaignRow } from "../queries";

const fmt = new Intl.NumberFormat("en-US");

const th = "border border-gray-400 px-2 py-1 font-normal";
const td = "border border-gray-400 px-2 py-1";
const num = `${td} font-mono text-right whitespace-nowrap`;

// Deliberately bare: no sorting, no filters, no charts.
export function CampaignTable({ campaigns }: { campaigns: CampaignRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse border border-gray-400 text-left text-sm">
        <thead className="bg-gray-200">
          <tr>
            <th className={th}>Date Sent</th>
            <th className={th}>Region</th>
            <th className={th}>Message</th>
            <th className={th}>Sent</th>
            <th className={th}>Delivered</th>
            <th className={th}>Failed</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((c) => (
            <tr key={c.id} className="align-top">
              <td className={`${td} font-mono whitespace-nowrap`}>{c.sentAt.slice(0, 10)}</td>
              <td className={`${td} whitespace-nowrap`}>{c.region}</td>
              <td className={td}>{c.body}</td>
              <td className={num}>{fmt.format(c.sent)}</td>
              <td className={num}>{fmt.format(c.delivered)}</td>
              <td className={num}>{fmt.format(c.failed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

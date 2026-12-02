import type { DeliveryTotals } from "../queries";

const fmt = new Intl.NumberFormat("en-US");

export function DeliveryStats({ totals }: { totals: DeliveryTotals }) {
  const cells = [
    { label: "Total Sent", value: totals.sent },
    { label: "Delivered", value: totals.delivered },
    { label: "Failed", value: totals.failed },
  ];

  return (
    <table className="w-full border-collapse border border-gray-400 text-sm">
      <tbody>
        <tr>
          {cells.map((c) => (
            <td key={c.label} className="border border-gray-400 bg-gray-50 px-3 py-2">
              <div className="text-xs text-gray-600">{c.label}</div>
              <div className="font-mono text-lg">{fmt.format(c.value)}</div>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

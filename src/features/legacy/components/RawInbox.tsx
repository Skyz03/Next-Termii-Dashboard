import type { RawReply } from "../queries";

// Deliberately bare: no sorting, no tags, no region filter, no translation.
export function RawInbox({ replies }: { replies: RawReply[] }) {
  return (
    <table className="w-full border-collapse border border-gray-400 text-left text-sm">
      <thead className="bg-gray-200">
        <tr>
          <th className="border border-gray-400 px-2 py-1 font-normal">From</th>
          <th className="border border-gray-400 px-2 py-1 font-normal">Message</th>
          <th className="border border-gray-400 px-2 py-1 font-normal">Received</th>
        </tr>
      </thead>
      <tbody>
        {replies.map((r) => (
          <tr key={r.id} className="align-top">
            <td className="border border-gray-400 px-2 py-1 font-mono whitespace-nowrap">{r.phone}</td>
            <td className="border border-gray-400 px-2 py-1">{r.text}</td>
            <td className="border border-gray-400 px-2 py-1 font-mono whitespace-nowrap">
              {r.receivedAt.slice(0, 19).replace("T", " ")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

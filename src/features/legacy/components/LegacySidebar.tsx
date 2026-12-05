// Old-school nav box: plain anchor links, no active state, no client JS.
export function LegacySidebar({ messageCount }: { messageCount: number }) {
  const links = [
    { href: "#dashboard", label: "Dashboard" },
    { href: "#messages", label: `Messages (${messageCount})` },
  ];

  return (
    <aside className="shrink-0 sm:w-44">
      <div className="border border-gray-400 bg-gray-100 sm:sticky sm:top-16">
        <div className="border-b border-gray-400 bg-gray-300 px-2 py-1 text-xs font-bold">
          Main Menu
        </div>
        <ul className="space-y-1 px-2 py-2 text-sm">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="text-blue-700 underline visited:text-purple-800">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="border-t border-gray-400 px-2 py-1 text-[10px] text-gray-500">
          SMS Gateway v2.3
        </div>
      </div>
    </aside>
  );
}

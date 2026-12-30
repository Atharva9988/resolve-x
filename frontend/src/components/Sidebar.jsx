
import {
  LayoutDashboard,
  Ticket,
  MessagesSquare,
  Activity,
  Users,
  Webhook,
  HeartPulse,
  Settings,
  ChevronDown,
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Tickets", icon: Ticket, count: 142 },
  { label: "Live Queues", icon: MessagesSquare },
  { label: "SLA Monitor", icon: Activity },
  { label: "Teams & Workload", icon: Users },
  { label: "API & Webhooks", icon: Webhook },
  { label: "System Health", icon: HeartPulse },
  { label: "Settings", icon: Settings },
];

function Sidebar() {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#0c1219] px-4 py-5">

      {/* Brand Header */}
      <div className="mb-8 flex items-center justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            ResolveX
          </h1>

          <span className="mt-1 inline-block rounded-full border border-lime-400/20 bg-lime-400/10 px-2 py-1 text-[10px] font-medium text-lime-300">
            Enterprise Suite
          </span>
        </div>

        <span className="h-2.5 w-2.5 rounded-full bg-[#D2F836] shadow-[0_0_12px_#D2F836]" />
      </div>

      {/* Organization Switcher */}
      <button className="mb-7 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:bg-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 font-bold text-white">
            S
          </div>

          <div>
            <p className="text-xs font-semibold text-white">
              Stripe, Inc.
            </p>
            <p className="text-[10px] text-gray-500">
              +11 orgs
            </p>
          </div>
        </div>

        <ChevronDown size={15} className="text-gray-500" />
      </button>

      {/* Navigation Label */}
      <p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-gray-600">
        Workspace
      </p>

      {/* Navigation Links */}
      <nav className="space-y-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = item.label === "Overview";

          return (
            <button
              key={item.label}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs transition-all ${
                active
                  ? "border border-white/[0.06] bg-[#1b242c] text-white shadow-sm"
                  : "text-gray-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon size={16} />
                {item.label}
              </span>

              {item.count && (
                <span className="rounded-md bg-[#D2F836] px-1.5 py-0.5 text-[10px] font-bold text-black">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="mt-auto border-t border-white/[0.08] pt-5">
        <div className="flex items-center justify-between">

          <div className="flex -space-x-2">
            {["A", "M", "S", "D"].map((name, index) => (
              <div
                key={name}
                className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0c1219] text-[10px] font-bold text-white"
                style={{
                  backgroundColor: [
                    "#475569",
                    "#854d0e",
                    "#4c1d95",
                    "#155e75",
                  ][index],
                }}
              >
                {name}
              </div>
            ))}

            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0c1219] bg-[#202a32] text-[9px] text-gray-300">
              +14
            </div>
          </div>

          <div className="text-right">
            <p className="text-[10px] text-emerald-400">
              ● Live Sync
            </p>
            <p className="text-[9px] text-gray-600">
              v2.4.1-prod
            </p>
          </div>

        </div>
      </div>

    </aside>
  );
}

export default Sidebar;

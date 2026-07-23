"use client";

import { useRouter } from "next/navigation";
import { Buildings2, ShieldTick } from "iconsax-reactjs";

import { useTenants } from "@/src/hooks/admin-global/use-tenants";
import { useDrawerContext } from "../providers/drawer-provider";
import { InstitutionDetailDrawer } from "../institutions/institution-detail-drawer";
import { ActionButton, PILL, StatusPill } from "../shared/collateral-ui";
import { ChartCard, ChartEmpty } from "../shared/analytics-ui";

/**
 * Institutions at a glance on the GA dashboard — who's on the platform,
 * how big they are, and whether anyone is suspended. Rows open the same
 * drill-down as the Institutions page.
 */
export const InstitutionsTableCard = () => {
  const router = useRouter();
  const { openDrawer, closeDrawer } = useDrawerContext();
  // Ten is the dashboard's ceiling — the full register lives on its own page.
  const query = useTenants({ limit: 10 });

  const tenants = query.data?.items ?? [];
  const total = query.data?.total ?? tenants.length;

  return (
    <ChartCard
      title="Institutions"
      subtitle={
        total > tenants.length
          ? `Showing ${tenants.length} of ${total} collateral managers.`
          : "Collateral managers operating on the platform."
      }
      action={
        <ActionButton
          variant="ghost"
          size="sm"
          onClick={() => router.push("/institutions")}
        >
          View all
        </ActionButton>
      }
    >
      {query.isLoading ? (
        <div className="flex flex-col">
          <div className="flex items-center gap-4 pb-2 border-b border-gray-100">
            {[140, 70, 50, 60].map((w, i) => (
              <div
                key={i}
                className="h-2 rounded bg-[#F2F4F7] animate-pulse"
                style={{ width: w, marginLeft: i === 0 ? 0 : "auto" }}
              />
            ))}
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 py-2.5 border-b border-gray-100 last:border-b-0 animate-pulse"
            >
              <div className="w-7 h-7 rounded-lg bg-[#F2F4F7] flex-shrink-0" />
              <div className="h-3 rounded bg-[#F2F4F7] w-40" />
              <div className="h-3 rounded bg-[#F2F4F7] w-8 ml-auto" />
              <div className="h-3 rounded bg-[#F2F4F7] w-8" />
              <div className="h-5 rounded-full bg-[#F2F4F7] w-16" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <ChartEmpty
          height={200}
          icon={<Buildings2 size={19} color="#D92D20" variant="Bold" />}
          title="Couldn't load institutions"
          description="Something went wrong talking to the server."
          action={
            <ActionButton
              variant="subtle"
              size="sm"
              onClick={() => query.refetch()}
            >
              Try again
            </ActionButton>
          }
        />
      ) : tenants.length === 0 ? (
        <ChartEmpty
          height={200}
          icon={<Buildings2 size={19} color="#5925DC" variant="Bold" />}
          title="No institutions yet"
          description="Onboard a collateral manager and they'll appear here with their warehouses and clients."
          action={
            <ActionButton
              variant="primary"
              size="sm"
              onClick={() => router.push("/institutions")}
            >
              Go to Institutions
            </ActionButton>
          }
        />
      ) : (
        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full" style={{ minWidth: 520 }}>
            <thead>
              <tr className="border-b border-gray-100">
                {["Institution", "Warehouses", "Clients", "Status"].map(
                  (h, i) => (
                    <th
                      key={h}
                      className={`pb-2 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] whitespace-nowrap ${
                        i === 0 ? "text-left" : "text-right"
                      }`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr
                  key={t.id}
                  onClick={() =>
                    openDrawer({
                      component: (
                        <InstitutionDetailDrawer
                          tenant={t}
                          onClose={closeDrawer}
                        />
                      ),
                      size: "45%",
                    })
                  }
                  className="border-b border-gray-100 last:border-b-0 hover:bg-[#FBFAFF]/70 transition-colors cursor-pointer group"
                >
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F4F3FF] flex-shrink-0">
                        <Buildings2
                          size={13}
                          color="#5925DC"
                          variant="Bold"
                        />
                      </span>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-semibold text-[#101828] truncate group-hover:text-[#5925DC] transition-colors">
                          {t.name}
                        </span>
                        {t.type === "INTERNAL" && (
                          <ShieldTick
                            size={12}
                            color="#5925DC"
                            variant="Bold"
                          />
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 text-right text-sm text-[#475467] tabular-nums">
                    {t.warehouseCount}
                  </td>
                  <td className="py-2.5 text-right text-sm text-[#475467] tabular-nums">
                    {t.clientCount}
                  </td>
                  <td className="py-2.5 pl-3">
                    <div className="flex justify-end">
                      <StatusPill
                        style={
                          t.status === "ACTIVE"
                            ? PILL.green("Active")
                            : PILL.red("Suspended")
                        }
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
};

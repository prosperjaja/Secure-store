"use client";

import { useMemo, useState } from "react";
import { TextInput, Menu } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  SearchNormal1,
  ArrowDown2,
  ArrowLeft,
  Profile2User,
  Add,
  Filter,
  TickCircle,
  CloseCircle,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import clsx from "clsx";

import { ClientsOverviewCards } from "@/src/components/clients-dashboard/overview-cards";
import { RegisteredClientsTable } from "@/src/components/clients-dashboard/registered-clients-table";
import { Button } from "@/src/components/ui/mantine/button";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { RegisterClientForm } from "@/src/components/warehouse-manager-dashboard/register-client-form";
import { useWmClients } from "@/src/hooks/wm/use-wm-clients";
import { useWmClientsStats } from "@/src/hooks/wm/use-wm-clients-stats";
import { WmClient, WM_CLIENT_TYPE_OPTIONS } from "@/src/api/types/wm";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const fadeUp = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

const STATUS_FILTERS = [
  { value: "", label: "All Status" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
];

const TYPE_FILTERS = [
  { value: "", label: "All Clients type" },
  ...WM_CLIENT_TYPE_OPTIONS,
];

interface FilterMenuProps {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  defaultLabel: string;
}

const FilterMenu = ({
  options,
  value,
  onChange,
  defaultLabel,
}: FilterMenuProps) => {
  const active = value !== "";
  const label = options.find((o) => o.value === value)?.label ?? defaultLabel;
  return (
    <Menu
      shadow="lg"
      width={200}
      radius="md"
      position="bottom-end"
      transitionProps={{ transition: "pop", duration: 150 }}
      classNames={{
        dropdown:
          "!p-1.5 !border !border-gray-100 !shadow-[0_16px_40px_-16px_rgba(16,24,40,0.28)]",
      }}
    >
      <Menu.Target>
        <button
          className={clsx(
            "inline-flex items-center gap-2 px-3.5 h-10 text-sm font-semibold rounded-lg border transition-colors cursor-pointer",
            active
              ? "bg-[#F4F3FF] text-[#5925DC] border-[#5925DC]/30"
              : "bg-white text-[#344054] border-[#D0D5DD] hover:bg-gray-50"
          )}
        >
          <Filter
            size={15}
            color={active ? "#5925DC" : "#667085"}
            variant={active ? "Bold" : "Linear"}
          />
          {label}
          <ArrowDown2 size={14} color={active ? "#5925DC" : "#667085"} />
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Menu.Item
              key={o.label}
              onClick={() => onChange(o.value)}
              className={clsx(
                "!rounded-lg !text-sm !font-medium",
                selected
                  ? "!bg-[#F4F3FF] !text-[#5925DC]"
                  : "!text-[#344054] hover:!bg-[#F4F3FF] hover:!text-[#5925DC]"
              )}
              rightSection={
                selected ? (
                  <TickCircle size={16} color="#5925DC" variant="Bold" />
                ) : null
              }
            >
              {o.label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
};

export default function ClientsPage() {
  const { openDrawer } = useDrawerContext();
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: status || undefined,
      type: type || undefined,
      page,
      limit: 10,
    }),
    [debouncedSearch, status, type, page]
  );

  const { data, isLoading, isError, refetch } = useWmClients(params);
  const statsQuery = useWmClientsStats();

  const handleAddClient = () => {
    openDrawer({ component: <RegisterClientForm />, size: "60%" });
  };

  const handleUpdateClient = (client: WmClient) => {
    openDrawer({
      component: <RegisterClientForm initialClient={client} />,
      size: "60%",
    });
  };

  const hasFilters = status !== "" || type !== "";

  return (
    <div className="relative flex-1 min-h-full w-full p-6 flex flex-col gap-6 overflow-x-hidden">
      {/* Decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#7a4cff]/15 via-[#7a4cff]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/15 via-[#3850d9]/8 to-transparent blur-3xl" />
      </div>

      {/* Hero header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className="relative z-10 shrink-0 overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
        style={{
          backgroundImage:
            "radial-gradient(at 18% 22%, rgba(123,76,255,0.85) 0%, transparent 50%), radial-gradient(at 82% 78%, rgba(56,80,217,0.85) 0%, transparent 50%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              aria-label="Go back"
              className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft size={18} color="#fff" />
            </button>
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur shrink-0">
              <Profile2User size={22} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                </span>
                Client registry
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                Clients
              </h1>
              <p className="text-xs text-white/75">
                Register depositors, issue warehouse IDs and manage profiles.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddClient}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 h-10 text-sm font-semibold text-[#3850d9] hover:bg-white/95 transition-colors cursor-pointer shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] shrink-0"
          >
            <Add size={18} color="#3850d9" />
            Add client
          </button>
        </div>
      </motion.section>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
        }}
        className="relative z-10 flex flex-col gap-6"
      >
        {/* Overview Cards */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <ClientsOverviewCards
            stats={statsQuery.data ?? data?.stats}
            loading={statsQuery.isLoading}
          />
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <TextInput
            placeholder="Search clients"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            rightSection={<SearchNormal1 size={16} color="#667085" />}
            classNames={{ root: "w-full sm:w-80", input: "!h-10 !rounded-lg" }}
          />

          <div className="flex items-center gap-3 flex-wrap">
            <FilterMenu
              options={STATUS_FILTERS}
              value={status}
              defaultLabel="All status"
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
            <FilterMenu
              options={TYPE_FILTERS}
              value={type}
              defaultLabel="All client types"
              onChange={(v) => {
                setType(v);
                setPage(1);
              }}
            />

            {hasFilters && (
              <button
                onClick={() => {
                  setStatus("");
                  setType("");
                  setPage(1);
                }}
                className="inline-flex items-center gap-1.5 h-10 px-3 text-sm font-medium text-[#B42318] hover:bg-[#FEF3F2] rounded-lg transition-colors cursor-pointer"
              >
                <CloseCircle size={15} color="#B42318" />
                Clear
              </button>
            )}

            <Button
              onClick={handleAddClient}
              leftSection={<Add size={16} color="#fff" />}
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-10 !px-4 !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
              }}
            >
              Add Clients
            </Button>
          </div>
        </motion.div>

        {/* Registered Clients Table */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-[#101828]">
              Registered clients
            </h2>
            {typeof data?.meta?.total === "number" && (
              <span className="px-2 py-0.5 bg-[#F9F5FF] text-[#6941C6] text-xs font-semibold rounded-full ring-1 ring-inset ring-[#6941C6]/10 tabular-nums">
                {data.meta.total}
              </span>
            )}
          </div>

          {isError ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-12 flex flex-col items-center gap-3">
              <p className="text-sm text-[#667085]">
                We couldn&apos;t load clients. Please try again.
              </p>
              <Button
                variant="outline"
                onClick={() => refetch()}
                classNames={{ root: "!border-[#D0D5DD] !rounded-lg" }}
              >
                Retry
              </Button>
            </div>
          ) : (
            <RegisteredClientsTable
              clients={data?.items ?? []}
              loading={isLoading}
              meta={data?.meta}
              page={page}
              onPageChange={setPage}
              onUpdate={handleUpdateClient}
            />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

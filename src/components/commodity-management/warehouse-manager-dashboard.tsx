"use client";

import { CommodityOverviewCards } from "./overview-cards";
import { RegisteredReceiptsTable } from "./registered-receipts-table";
import { TextInput, Menu } from "@mantine/core";
import { SearchNormal1, ArrowDown2, Add, ReceiptItem } from "iconsax-reactjs";
import { motion } from "framer-motion";
import { Button } from "../ui/mantine/button";
import { useDrawerContext } from "../providers/drawer-provider";
import { DepositCommodityForm } from "../commodity-deposit/deposit-commodity-form";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

// Mock data
const mockReceipts = [
  {
    id: "1",
    receiptId: "WR-2025-01",
    name: "Amina Bello",
    commodity: "Maize",
    quantity: 500,
    netWeight: "0.05mt",
    grade: 1,
    dateIssued: "2025-01-01",
    status: "active" as const,
  },
  {
    id: "2",
    receiptId: "WR-2025-01",
    name: "Emeka Obi",
    commodity: "Shoes",
    quantity: 1000,
    netWeight: "0.05mt",
    grade: 2,
    dateIssued: "2025-01-01",
    status: "cancelled" as const,
  },
  {
    id: "3",
    receiptId: "WR-2025-01",
    name: "Amina Bello",
    commodity: "Maize",
    quantity: 1500,
    netWeight: "0.05mt",
    grade: 3,
    dateIssued: "2025-01-01",
    status: "active" as const,
  },
  {
    id: "4",
    receiptId: "WR-2025-01",
    name: "Emeka Obi",
    commodity: "Maize",
    quantity: 300,
    netWeight: "0.05mt",
    grade: 3,
    dateIssued: "2025-01-01",
    status: "pledge" as const,
  },
  {
    id: "5",
    receiptId: "WR-2025-01",
    name: "Emeka Obi",
    commodity: "Shoes",
    quantity: 700,
    netWeight: "0.05mt",
    grade: 2,
    dateIssued: "2025-01-01",
    status: "active" as const,
  },
  {
    id: "6",
    receiptId: "WR-2025-01",
    name: "Amina Bello",
    commodity: "Cement",
    quantity: 1000,
    netWeight: "0.05mt",
    grade: 1,
    dateIssued: "2025-01-01",
    status: "pledge" as const,
  },
  {
    id: "7",
    receiptId: "WR-2025-01",
    name: "Emeka Obi",
    commodity: "Cement",
    quantity: 1000,
    netWeight: "0.05mt",
    grade: 3,
    dateIssued: "2025-01-01",
    status: "cancelled" as const,
  },
  {
    id: "8",
    receiptId: "WR-2025-01",
    name: "Emeka Obi",
    commodity: "Cement",
    quantity: 1000,
    netWeight: "0.05mt",
    grade: 2,
    dateIssued: "2025-01-01",
    status: "active" as const,
  },
  {
    id: "9",
    receiptId: "WR-2025-01",
    name: "Amina Bello",
    commodity: "Cement",
    quantity: 1000,
    netWeight: "0.05mt",
    grade: 1,
    dateIssued: "2025-01-01",
    status: "cancelled" as const,
  },
  {
    id: "10",
    receiptId: "WR-2025-01",
    name: "Amina Bello",
    commodity: "Cement",
    quantity: 1000,
    netWeight: "0.05mt",
    grade: 1,
    dateIssued: "2025-01-01",
    status: "pledge" as const,
  },
];

export const WarehouseManagerCommodityDashboard = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const handleNewDeposit = () => {
    openDrawer({
      component: (
        <DepositCommodityForm
          onClose={closeDrawer}
          onSuccess={() => {
            // Optionally refresh the receipts table here
            console.log("Receipt generated successfully!");
          }}
        />
      ),
      size: "70%",
    });
  };

  return (
    <div className="relative flex flex-col h-full p-6 gap-6 overflow-auto">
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
        <div className="absolute -top-40 -right-32 w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#7a4cff]/15 via-[#7a4cff]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-[#3850d9]/15 via-[#3850d9]/8 to-transparent blur-3xl" />
      </div>

      {/* Hero strip */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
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

        <div className="relative flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
              </span>
              Warehouse desk
            </span>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Commodity Management
            </h1>
            <p className="text-sm text-white/75 max-w-md">
              Register new deposits, monitor the floor, and act on receipts as they come in.
            </p>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.18, duration: 0.5, ease }}
            className="hidden lg:flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xl px-4 py-3 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)]"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20">
              <ReceiptItem size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                Quick action
              </span>
              <span className="text-sm font-semibold text-white">
                Register a new deposit
              </span>
            </div>
            <button
              type="button"
              onClick={handleNewDeposit}
              className="ml-2 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#3850d9] hover:bg-white/95 transition-colors cursor-pointer shadow-[0_4px_12px_-4px_rgba(0,0,0,0.25)]"
              aria-label="New deposit"
            >
              <Add size={18} color="#3850d9" />
            </button>
          </motion.div>
        </div>
      </motion.section>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
        }}
        className="relative z-10 flex flex-col gap-6"
      >
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <CommodityOverviewCards />
        </motion.div>

        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex items-center justify-between gap-4"
        >
          <TextInput
            placeholder="Search receipt"
            rightSection={<SearchNormal1 size={16} color="#667085" />}
            classNames={{
              root: "w-80",
              input: "!h-10 !rounded-lg",
            }}
          />

          <div className="flex items-center gap-3">
            <Menu shadow="md" width="target">
              <Menu.Target>
                <button className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] cursor-pointer bg-white transition-colors">
                  All Status
                  <ArrowDown2 size={16} color="#667085" />
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item>All Status</Menu.Item>
                <Menu.Item>Active</Menu.Item>
                <Menu.Item>Cancelled</Menu.Item>
                <Menu.Item>Pledge</Menu.Item>
              </Menu.Dropdown>
            </Menu>

            <Menu shadow="md" width="target">
              <Menu.Target>
                <button className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] cursor-pointer bg-white transition-colors">
                  All commodity
                  <ArrowDown2 size={16} color="#667085" />
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item>All commodity</Menu.Item>
                <Menu.Item>Maize</Menu.Item>
                <Menu.Item>Cement</Menu.Item>
                <Menu.Item>Shoes</Menu.Item>
              </Menu.Dropdown>
            </Menu>

            <Button
              onClick={handleNewDeposit}
              leftSection={<Add size={16} color="#fff" />}
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-9 !px-4 !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
              }}
            >
              New Deposit
            </Button>
          </div>
        </motion.div>

        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
              Registered receipt
            </h2>
            <span className="px-2 py-0.5 bg-[#F9F5FF] text-[#6941C6] text-xs font-semibold rounded-full ring-1 ring-inset ring-[#6941C6]/10 tabular-nums">
              100
            </span>
          </div>
          <RegisteredReceiptsTable receipts={mockReceipts} />
        </motion.div>
      </motion.div>
    </div>
  );
};

"use client";

type TenantRequest = {
  id: string;
  name: string;
  warehouses: number;
};

type WarehouseRequest = {
  id: string;
  name: string;
  location: string;
  capacity: string;
};

const mockTenantRequests: TenantRequest[] = [
  { id: "1", name: "AgriCorp Holdings", warehouses: 10 },
  { id: "2", name: "GrainTech Solutions", warehouses: 10 },
  { id: "3", name: "AgriCorp Holdings", warehouses: 10 },
];

const mockWarehouseRequests: WarehouseRequest[] = [
  {
    id: "1",
    name: "Central Storage Facility",
    location: "Kansas City, MO",
    capacity: "50,000 MT",
  },
  {
    id: "2",
    name: "Midwest Grain Terminal",
    location: "Des Moines, IA",
    capacity: "75,000 MT",
  },
  {
    id: "3",
    name: "Central Storage Facility",
    location: "Kansas City, MO",
    capacity: "50,000 MT",
  },
];

export const PendingRequestsSection = () => {
  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Pending Tenant Request */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[#101828]">
            Pending Tenant Request
          </h3>
          <button className="py-1 px-3 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
            <p className="text-sm font-medium text-[#000]">See All</p>
          </button>
        </div>

        <div className="flex flex-col divide-y divide-[#E5E7EB]">
          {mockTenantRequests.map((tenant) => (
            <div
              key={tenant.id}
              className="flex items-center justify-between py-3"
            >
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium text-[#101828]">
                  {tenant.name}
                </p>
                <p className="text-xs text-[#667085]">
                  {tenant.warehouses} Warehouses
                </p>
              </div>
              <button className="py-1 px-3 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
                <p className="text-sm font-medium text-[#000]">Review</p>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Warehouse Request */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[#101828]">
            Pending Warehouse Request
          </h3>
          <button className="py-1 px-3 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
            <p className="text-sm font-medium text-[#000]">See All</p>
          </button>
        </div>

        <div className="flex flex-col divide-y divide-[#E5E7EB]">
          {mockWarehouseRequests.map((warehouse) => (
            <div
              key={warehouse.id}
              className="flex items-center justify-between py-3"
            >
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium text-[#101828]">
                  {warehouse.name}
                </p>
                <p className="text-xs text-[#667085]">
                  {warehouse.location} • {warehouse.capacity}
                </p>
              </div>
              <button className="py-1 px-3 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
                <p className="text-sm font-medium text-[#000]">Review</p>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

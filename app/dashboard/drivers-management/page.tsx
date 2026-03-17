"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { KpiCard } from "@/components/ui/KpiCard";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusTag, statusToVariant } from "@/components/ui/StatusTag";
import { ActionButton } from "@/components/ui/ActionButton";
import { Pagination } from "@/components/ui/Pagination";
import {
  searchEngine,
  adminUpdateDriverStatus,
  adminUpdateCarStatus,
  getAuthToken,
} from "@/lib/api";
import {
  type UserEntity,
  type CarEntityWithDriver,
  DriverStatusEnum,
  UserTypeEnum,
} from "@/lib/types";

const PAGE_SIZE = 10;
const DRIVER_STATUS_LABELS: Record<string, string> = {
  Pending: "معلق",
  Confirmed: "معتمد",
  Rejected: "مرفوض",
};

const CAR_STATUS_LABELS: Record<string, string> = {
  Pending: "معلق",
  Confirmed: "معتمد",
  Rejected: "مرفوض",
};

type TabId = "approved" | "vehicles" | "drivers" | "cancelled";

export default function DriversManagementPage() {
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("drivers");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drivers, setDrivers] = useState<UserEntity[]>([]);
  const [cars, setCars] = useState<CarEntityWithDriver[]>([]);
  const [totals, setTotals] = useState({
    drivers: 0,
    pendingDrivers: 0,
    acceptedDrivers: 0,
    rejectedDrivers: 0,
    newVehicleRequests: 0,
  });
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    setToken(getAuthToken());
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      searchEngine<UserEntity>(
        {
          entity: "users",
          query: [{ column: "user.type", condition: "= :type", key: "type", value: "Driver" }],
          add_select: ["driver_ext.id", "driver_ext.status"],
          order_by_column: "user.created_at",
          order_by_order: "DESC",
        },
        token,
      ),
      searchEngine<UserEntity>(
        {
          entity: "users",
          query: [
            { column: "user.type", condition: "= :type", key: "type", value: "Driver" },
            {
              column: "driver_ext.status",
              condition: "= :driverStatus",
              key: "driverStatus",
              value: "Pending",
            },
          ],
          add_select: ["driver_ext.id", "driver_ext.status"],
          order_by_column: "user.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
      searchEngine<UserEntity>(
        {
          entity: "users",
          query: [
            { column: "user.type", condition: "= :type", key: "type", value: UserTypeEnum.DRIVER },
            {
              column: "driver_ext.status",
              condition: "= :driverStatus",
              key: "driverStatus",
              value: DriverStatusEnum.CON,
            },
          ],
          add_select: ["driver_ext.id", "driver_ext.status"],
          order_by_column: "user.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
      searchEngine<UserEntity>(
        {
          entity: "users",
          query: [
            { column: "user.type", condition: "= :type", key: "type", value: UserTypeEnum.DRIVER },
            {
              column: "driver_ext.status",
              condition: "= :driverStatus",
              key: "driverStatus",
              value: "Rejected",
            },
          ],
          add_select: ["driver_ext.id", "driver_ext.status"],
          order_by_column: "user.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
      searchEngine<CarEntityWithDriver>(
        {
          entity: "cars",
          query: [
            { column: "car.status", condition: "= :status", key: "status", value: "Pending" },
          ],
          order_by_column: "car.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
    ])
      .then(
        ([
          allDriversRes,
          pendingDriversRes,
          acceptedRes,
          rejectedRes,
          pendingCarsRes,
        ]) => {
          if (cancelled) return;
          setDrivers(allDriversRes.data);

          setTotals({
            drivers: allDriversRes.total,
            pendingDrivers: pendingDriversRes.total,
            acceptedDrivers: acceptedRes.total,
            rejectedDrivers: rejectedRes.total,
            newVehicleRequests: pendingCarsRes.total,
          });
          setCars(pendingCarsRes.data);
        },
      )
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "حدث خطأ");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const tabs = [
    { id: "approved" as const, label: "المعتمدون" },
    { id: "vehicles" as const, label: "طلبات مركبات" },
    { id: "drivers" as const, label: "طلبات السائقين" },
    { id: "cancelled" as const, label: "المرفوضون" },
  ];

  const filteredDrivers = useMemo(() => {
    let list =
      activeTab === "drivers"
        ? drivers.filter((u) => u.driver_ext?.status === "Pending")
        : activeTab === "approved"
          ? drivers.filter((u) => u.driver_ext?.status === "Confirmed")
          : activeTab === "cancelled"
            ? drivers.filter((u) => u.driver_ext?.status === "Rejected")
            : [];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (u) => u.user_name?.toLowerCase().includes(q) || u.phone?.toLowerCase().includes(q),
      );
    }
    return list;
  }, [drivers, activeTab, search]);

  const filteredCars = useMemo(() => {
    if (activeTab !== "vehicles") return [];
    if (!search.trim()) return cars;
    const q = search.trim().toLowerCase();
    return cars.filter(
      (c) =>
        c.driver?.user?.user_name?.toLowerCase().includes(q) ||
        c.driver?.user?.phone?.toLowerCase().includes(q) ||
        c.car_type?.toLowerCase().includes(q) ||
        c.licence?.toLowerCase().includes(q),
    );
  }, [cars, activeTab, search]);

  const totalItems = activeTab === "vehicles" ? filteredCars.length : filteredDrivers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const paginatedDrivers = filteredDrivers.slice(start, start + PAGE_SIZE);
  const paginatedCars = filteredCars.slice(start, start + PAGE_SIZE);

  const handleDriverStatus = async (
    driverUserId: string,
    status: "Confirmed" | "Rejected",
    previousStatus?: string,
  ) => {
    if (!token) return;
    setActionLoading(driverUserId);
    try {
      await adminUpdateDriverStatus(driverUserId, status, token);
      setDrivers((prev) =>
        prev.map((u) =>
          u.id === driverUserId && u.driver_ext
            ? {
                ...u,
                driver_ext: { ...u.driver_ext, status: status as DriverStatusEnum },
              }
            : u,
        ),
      );
      setTotals((t) => ({
        ...t,
        pendingDrivers:
          status === "Confirmed" && previousStatus === "Pending"
            ? t.pendingDrivers - 1
            : t.pendingDrivers,
        acceptedDrivers: status === "Confirmed" ? t.acceptedDrivers + 1 : t.acceptedDrivers,
        rejectedDrivers:
          status === "Confirmed" && previousStatus === "Rejected"
            ? Math.max(0, t.rejectedDrivers - 1)
            : t.rejectedDrivers,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحديث الحالة");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCarStatus = async (carId: string, status: "Confirmed" | "Rejected") => {
    if (!token) return;
    setActionLoading(carId);
    try {
      await adminUpdateCarStatus(carId, status, token);
      setCars((prev) => prev.filter((c) => c.id !== carId));
      setTotals((t) => ({
        ...t,
        newVehicleRequests: Math.max(0, t.newVehicleRequests - 1),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحديث الحالة");
    } finally {
      setActionLoading(null);
    }
  };

  if (!token) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-800">
        يرجى تسجيل الدخول للوصول إلى هذه الصفحة.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">إدارة السائقين</h1>
        <p className="mt-1 text-sm text-gray-500">مراجعة الطلبات والمركبات المنتظرة الموافقة</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="طلبات مركبات جديدة"
          value={totals.newVehicleRequests}
          growth="12%"
          growthUp
        />
        <KpiCard title="طلبات مقبولة" value={totals.acceptedDrivers} growth="12%" growthUp />
        <KpiCard title="طلبات معلقة" value={totals.pendingDrivers} growth="12%" growthUp />
        <KpiCard title="إجمالي السائقين" value={totals.drivers.toLocaleString("ar-EG")} />
      </div>

      <Tabs
        tabs={tabs}
        activeId={activeTab}
        onTabChange={(id) => {
          setActiveTab(id as TabId);
          setCurrentPage(1);
        }}
      />

      <SearchInput value={search} onChange={setSearch} placeholder="بحث عن سائق..." />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <span className="text-gray-500">جاري التحميل...</span>
          </div>
        ) : activeTab === "vehicles" ? (
          <VehiclesTable
            cars={paginatedCars}
            onAccept={(id) => handleCarStatus(id, "Confirmed")}
            onReject={(id) => handleCarStatus(id, "Rejected")}
            actionLoading={actionLoading}
          />
        ) : (
          <DriversTable
            drivers={paginatedDrivers}
            driverTab={activeTab}
            onAccept={(id, previousStatus) => handleDriverStatus(id, "Confirmed", previousStatus)}
            onReject={(id) => handleDriverStatus(id, "Rejected")}
            actionLoading={actionLoading}
          />
        )}
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setCurrentPage} />
      )}
    </div>
  );
}

function DriversTable({
  drivers,
  driverTab,
  onAccept,
  onReject,
  actionLoading,
}: {
  drivers: UserEntity[];
  driverTab: "drivers" | "approved" | "cancelled";
  onAccept: (id: string, previousStatus?: string) => void;
  onReject: (id: string) => void;
  actionLoading: string | null;
}) {
  const showAccept = driverTab === "drivers" || driverTab === "cancelled";
  const showReject = driverTab === "drivers" || driverTab === "approved";
  return (
    <table className="w-full text-right">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50">
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">السائق</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">المركبة</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الحالة</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الإجراء</th>
        </tr>
      </thead>
      <tbody>
        {drivers.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
              لا توجد بيانات
            </td>
          </tr>
        ) : (
          drivers.map((user) => (
            <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50/50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200" />
                  <div>
                    <p className="font-medium text-gray-900">{user.user_name || "—"}</p>
                    <p className="text-sm text-gray-500">{user.phone}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                <VehicleCell user={user} />
              </td>
              <td className="px-4 py-3">
                <StatusTag
                  label={
                    DRIVER_STATUS_LABELS[user.driver_ext?.status ?? ""] ??
                    user.driver_ext?.status ??
                    "—"
                  }
                  variant={statusToVariant(user.driver_ext?.status ?? "")}
                />
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {showAccept && (
                    <ActionButton
                      variant="accept"
                      onClick={() => onAccept(user.id, user.driver_ext?.status)}
                      disabled={actionLoading === user.id}
                    />
                  )}
                  {showReject && (
                    <ActionButton
                      variant="reject"
                      onClick={() => onReject(user.id)}
                      disabled={actionLoading === user.id}
                    />
                  )}
                  <Link href={`/dashboard/drivers-management/${user.id}`}>
                    <ActionButton variant="view" />
                  </Link>
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

function VehicleCell({ user }: { user: UserEntity }) {
  const car = user.driver_ext?.cars?.[0];
  if (!car) return <span className="text-gray-400">—</span>;
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-400">🚗</span>
      <div>
        <p className="font-medium text-gray-900">{car.car_type}</p>
        <p className="text-sm text-gray-500">لوحة: {car.licence}</p>
      </div>
    </div>
  );
}

function VehiclesTable({
  cars,
  onAccept,
  onReject,
  actionLoading,
}: {
  cars: CarEntityWithDriver[];
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  actionLoading: string | null;
}) {
  return (
    <table className="w-full text-right">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50">
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">السائق</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">المركبة</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الحالة</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الإجراء</th>
        </tr>
      </thead>
      <tbody>
        {cars.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
              لا توجد طلبات مركبات
            </td>
          </tr>
        ) : (
          cars.map((car) => {
            const user = car.driver?.user;
            return (
              <tr key={car.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200" />
                    <div>
                      <p className="font-medium text-gray-900">{user?.user_name || "—"}</p>
                      <p className="text-sm text-gray-500">{user?.phone}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">🚗</span>
                    <div>
                      <p className="font-medium text-gray-900">{car.car_type}</p>
                      <p className="text-sm text-gray-500">لوحة: {car.licence}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusTag
                    label={CAR_STATUS_LABELS[car.status] ?? car.status ?? "—"}
                    variant={statusToVariant(car.status)}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <ActionButton
                      variant="accept"
                      onClick={() => onAccept(car.id)}
                      disabled={actionLoading === car.id}
                    />
                    <ActionButton
                      variant="reject"
                      onClick={() => onReject(car.id)}
                      disabled={actionLoading === car.id}
                    />
                    {car.driver?.user?.id && (
                      <Link href={`/dashboard/drivers-management/${car.driver.user.id}`}>
                        <ActionButton variant="view" />
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

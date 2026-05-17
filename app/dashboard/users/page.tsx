"use client";

import { useEffect, useState, useMemo } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusTag, statusToVariant } from "@/components/ui/StatusTag";
import { Pagination } from "@/components/ui/Pagination";
import {
  searchEngine,
  adminBanUser,
  adminUnbanUser,
  getAuthToken,
} from "@/lib/api";
import type { UserEntity, BanEntity } from "@/lib/types";

const PAGE_SIZE = 10;

type TabId = "passengers" | "banned";

export default function UsersManagementPage() {
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("passengers");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [passengers, setPassengers] = useState<UserEntity[]>([]);
  const [bans, setBans] = useState<BanEntity[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [banModal, setBanModal] = useState<{ user: UserEntity } | null>(null);
  const [banReason, setBanReason] = useState("");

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
          query: [
            { column: "user.type", condition: "= :type", key: "type", value: "Passenger" },
          ],
          add_select: ["passenger_ext.id"],
          order_by_column: "user.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
      searchEngine<BanEntity>(
        {
          entity: "bans",
          query: [
            { column: "ban.is_active", condition: "= :active", key: "active", value: true },
          ],
          order_by_column: "ban.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
    ])
      .then(([passengersRes, bansRes]) => {
        if (cancelled) return;
        setPassengers(passengersRes.data);
        setBans(bansRes.data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "حدث خطأ");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [token]);

  const tabs = [
    { id: "passengers" as const, label: "المستخدمين" },
    { id: "banned" as const, label: "المحظورين", badge: bans.length },
  ];

  const filteredPassengers = useMemo(() => {
    if (activeTab !== "passengers") return [];
    const bannedIds = new Set(bans.map((b) => b.user?.id));
    let list = passengers.filter((u) => !bannedIds.has(u.id));
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (u) => u.user_name?.toLowerCase().includes(q) || u.phone?.toLowerCase().includes(q),
      );
    }
    return list;
  }, [passengers, bans, activeTab, search]);

  const filteredBans = useMemo(() => {
    if (activeTab !== "banned") return [];
    let list = bans;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (b) =>
          b.user?.user_name?.toLowerCase().includes(q) ||
          b.user?.phone?.toLowerCase().includes(q) ||
          b.reason?.toLowerCase().includes(q),
      );
    }
    return list;
  }, [bans, activeTab, search]);

  const totalItems = activeTab === "banned" ? filteredBans.length : filteredPassengers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const paginatedPassengers = filteredPassengers.slice(start, start + PAGE_SIZE);
  const paginatedBans = filteredBans.slice(start, start + PAGE_SIZE);

  const handleBan = async () => {
    if (!token || !banModal || !banReason.trim()) return;
    setActionLoading(banModal.user.id);
    try {
      await adminBanUser(banModal.user.id, banReason.trim(), token);
      const res = await searchEngine<BanEntity>(
        {
          entity: "bans",
          query: [
            { column: "ban.is_active", condition: "= :active", key: "active", value: true },
          ],
          order_by_column: "ban.created_at",
          order_by_order: "DESC",
        },
        token,
      );
      setBans(res.data);
      setBanModal(null);
      setBanReason("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل الحظر");
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnban = async (banId: string) => {
    if (!token) return;
    setActionLoading(banId);
    try {
      await adminUnbanUser(banId, token);
      setBans((prev) => prev.filter((b) => b.id !== banId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل إلغاء الحظر");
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
        <h1 className="text-2xl font-bold text-gray-900">إدارة المستخدمين</h1>
        <p className="mt-1 text-sm text-gray-500">عرض المستخدمين وحظرهم</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="إجمالي المستخدمين" value={passengers.length.toLocaleString("ar-EG")} />
        <KpiCard title="المحظورين" value={bans.length.toLocaleString("ar-EG")} />
      </div>

      <Tabs
        tabs={tabs}
        activeId={activeTab}
        onTabChange={(id) => {
          setActiveTab(id as TabId);
          setCurrentPage(1);
        }}
      />

      <SearchInput value={search} onChange={setSearch} placeholder="بحث بالاسم أو رقم الهاتف..." />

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
        ) : activeTab === "banned" ? (
          <BannedTable
            bans={paginatedBans}
            onUnban={handleUnban}
            actionLoading={actionLoading}
          />
        ) : (
          <PassengersTable
            passengers={paginatedPassengers}
            onBan={(user) => setBanModal({ user })}
            actionLoading={actionLoading}
          />
        )}
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setCurrentPage} />
      )}

      {banModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-900">حظر مستخدم</h2>
            <p className="mt-1 text-sm text-gray-500">
              {banModal.user.user_name || banModal.user.phone}
            </p>
            <textarea
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="سبب الحظر..."
              rows={3}
              className="mt-4 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => { setBanModal(null); setBanReason(""); }}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleBan}
                disabled={!banReason.trim() || actionLoading === banModal.user.id}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading === banModal.user.id ? "جاري..." : "حظر"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PassengersTable({
  passengers,
  onBan,
  actionLoading,
}: {
  passengers: UserEntity[];
  onBan: (user: UserEntity) => void;
  actionLoading: string | null;
}) {
  return (
    <table className="w-full text-right">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50">
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">المستخدم</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">رقم الهاتف</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">تاريخ التسجيل</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الإجراء</th>
        </tr>
      </thead>
      <tbody>
        {passengers.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
              لا يوجد مستخدمين
            </td>
          </tr>
        ) : (
          passengers.map((user) => (
            <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50/50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200" />
                  <div>
                    <p className="font-medium text-gray-900">{user.user_name || "—"}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">{user.phone}</td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {new Date(user.created_at).toLocaleDateString("ar-EG")}
              </td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onBan(user)}
                  disabled={actionLoading === user.id}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  حظر
                </button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

function BannedTable({
  bans,
  onUnban,
  actionLoading,
}: {
  bans: BanEntity[];
  onUnban: (banId: string) => void;
  actionLoading: string | null;
}) {
  return (
    <table className="w-full text-right">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50">
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">المستخدم</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">رقم الهاتف</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">سبب الحظر</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">تاريخ الحظر</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الإجراء</th>
        </tr>
      </thead>
      <tbody>
        {bans.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
              لا يوجد محظورين
            </td>
          </tr>
        ) : (
          bans.map((ban) => (
            <tr key={ban.id} className="border-b border-gray-100 hover:bg-gray-50/50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200" />
                  <div>
                    <p className="font-medium text-gray-900">{ban.user?.user_name || "—"}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">{ban.user?.phone}</td>
              <td className="px-4 py-3 text-sm text-gray-600">{ban.reason}</td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {new Date(ban.created_at).toLocaleDateString("ar-EG")}
              </td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onUnban(ban.id)}
                  disabled={actionLoading === ban.id}
                  className="rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-700 hover:bg-green-100 disabled:opacity-50"
                >
                  إلغاء الحظر
                </button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

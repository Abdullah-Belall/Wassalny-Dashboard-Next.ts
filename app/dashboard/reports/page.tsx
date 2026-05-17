"use client";

import { useEffect, useState, useMemo } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusTag, statusToVariant } from "@/components/ui/StatusTag";
import { Pagination } from "@/components/ui/Pagination";
import {
  searchEngine,
  adminUpdateReport,
  getAuthToken,
} from "@/lib/api";
import type { ReportEntity } from "@/lib/types";
import { ReportStatusEnum } from "@/lib/types";

const PAGE_SIZE = 10;

const REPORT_STATUS_LABELS: Record<string, string> = {
  "Pending": "معلق",
  "In Progress": "قيد المراجعة",
  "Resolved": "تم الحل",
  "Reporter Cancel": "إلغاء من المبلغ",
  "Admin Cancel": "إلغاء من الإدارة",
};

type TabId = "all" | "pending" | "in_progress" | "resolved";

const STATUS_FILTER: Record<TabId, string | null> = {
  all: null,
  pending: "Pending",
  in_progress: "In Progress",
  resolved: "Resolved",
};

export default function ReportsManagementPage() {
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("pending");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<ReportEntity[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [reviewModal, setReviewModal] = useState<ReportEntity | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [newStatus, setNewStatus] = useState<ReportStatusEnum>(ReportStatusEnum.IN_PROG);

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

    const statusFilter = STATUS_FILTER[activeTab];
    const query: { column: string; condition: string; key: string; value: string }[] = [];
    if (statusFilter) {
      query.push({
        column: "report.status",
        condition: "= :status",
        key: "status",
        value: statusFilter,
      });
    }

    searchEngine<ReportEntity>(
      {
        entity: "reports",
        query,
        order_by_column: "report.created_at",
        order_by_order: "DESC",
      },
      token,
    )
      .then((res) => {
        if (!cancelled) setReports(res.data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "حدث خطأ");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [token, activeTab]);

  const filteredReports = useMemo(() => {
    if (!search.trim()) return reports;
    const q = search.trim().toLowerCase();
    return reports.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.details?.toLowerCase().includes(q) ||
        r.reporter?.user_name?.toLowerCase().includes(q) ||
        r.reported?.user_name?.toLowerCase().includes(q),
    );
  }, [reports, search]);

  const pendingCount = reports.filter((r) => r.status === ReportStatusEnum.PENDING).length;
  const inProgCount = reports.filter((r) => r.status === ReportStatusEnum.IN_PROG).length;
  const resolvedCount = reports.filter((r) => r.status === ReportStatusEnum.RESOLVED).length;

  const totalItems = filteredReports.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const paginatedReports = filteredReports.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const tabs = [
    { id: "pending" as const, label: "معلق", badge: pendingCount },
    { id: "in_progress" as const, label: "قيد المراجعة", badge: inProgCount },
    { id: "resolved" as const, label: "تم الحل", badge: resolvedCount },
    { id: "all" as const, label: "الكل" },
  ];

  const openReview = (report: ReportEntity) => {
    setReviewModal(report);
    setNewStatus(
      report.status === ReportStatusEnum.PENDING
        ? ReportStatusEnum.IN_PROG
        : report.status === ReportStatusEnum.IN_PROG
          ? ReportStatusEnum.RESOLVED
          : report.status,
    );
    setAdminNotes(report.admin_notes || "");
  };

  const handleReview = async () => {
    if (!token || !reviewModal) return;
    setActionLoading(reviewModal.id);
    try {
      const body: { status?: string; admin_notes?: string } = {};
      if (newStatus) body.status = newStatus;
      if (adminNotes.trim()) body.admin_notes = adminNotes.trim();
      await adminUpdateReport(reviewModal.id, body, token);
      setReports((prev) =>
        prev.map((r) =>
          r.id === reviewModal.id
            ? { ...r, status: newStatus, admin_notes: adminNotes.trim() || r.admin_notes }
            : r,
        ),
      );
      setReviewModal(null);
      setAdminNotes("");
      setNewStatus(ReportStatusEnum.IN_PROG);
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحديث التقرير");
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
        <h1 className="text-2xl font-bold text-gray-900">إدارة البلاغات</h1>
        <p className="mt-1 text-sm text-gray-500">مراجعة البلاغات واتخاذ الإجراءات</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard title="بلاغات معلقة" value={pendingCount} />
        <KpiCard title="قيد المراجعة" value={inProgCount} />
        <KpiCard title="تم الحل" value={resolvedCount} />
      </div>

      <Tabs
        tabs={tabs}
        activeId={activeTab}
        onTabChange={(id) => {
          setActiveTab(id as TabId);
          setCurrentPage(1);
        }}
      />

      <SearchInput value={search} onChange={setSearch} placeholder="بحث في البلاغات..." />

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
        ) : (
          <ReportsTable
            reports={paginatedReports}
            onReview={openReview}
            actionLoading={actionLoading}
          />
        )}
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setCurrentPage} />
      )}

      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-900">مراجعة البلاغ</h2>
            <div className="mt-3 space-y-2 text-sm text-gray-600">
              <p><span className="font-medium text-gray-700">المبلغ:</span> {reviewModal.reporter?.user_name || "—"}</p>
              <p><span className="font-medium text-gray-700">المبلغ عليه:</span> {reviewModal.reported?.user_name || "—"}</p>
              <p><span className="font-medium text-gray-700">العنوان:</span> {reviewModal.title}</p>
              <p><span className="font-medium text-gray-700">التفاصيل:</span> {reviewModal.details}</p>
              <p>
                <span className="font-medium text-gray-700">الحالة الحالية:</span>{" "}
                <StatusTag
                  label={REPORT_STATUS_LABELS[reviewModal.status] ?? reviewModal.status}
                  variant={statusToVariant(reviewModal.status)}
                />
              </p>
              {reviewModal.admin_notes && (
                <p><span className="font-medium text-gray-700">ملاحظات سابقة:</span> {reviewModal.admin_notes}</p>
              )}
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">تحديث الحالة</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as ReportStatusEnum)}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                >
                  <option value={ReportStatusEnum.IN_PROG}>قيد المراجعة</option>
                  <option value={ReportStatusEnum.RESOLVED}>تم الحل</option>
                  <option value={ReportStatusEnum.CAN_BY_ADMIN}>إلغاء من الإدارة</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">ملاحظات الإدارة</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="أضف ملاحظات..."
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => { setReviewModal(null); setAdminNotes(""); setNewStatus(ReportStatusEnum.IN_PROG); }}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleReview}
                disabled={actionLoading === reviewModal.id}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {actionLoading === reviewModal.id ? "جاري..." : "حفظ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportsTable({
  reports,
  onReview,
  actionLoading,
}: {
  reports: ReportEntity[];
  onReview: (report: ReportEntity) => void;
  actionLoading: string | null;
}) {
  return (
    <table className="w-full text-right">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50">
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">المبلغ</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">المبلغ عليه</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">العنوان</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الحالة</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">التاريخ</th>
          <th className="px-4 py-3 text-sm font-semibold text-gray-600">الإجراء</th>
        </tr>
      </thead>
      <tbody>
        {reports.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
              لا توجد بلاغات
            </td>
          </tr>
        ) : (
          reports.map((report) => (
            <tr key={report.id} className="border-b border-gray-100 hover:bg-gray-50/50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200" />
                  <span className="text-sm text-gray-900">{report.reporter?.user_name || "—"}</span>
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200" />
                  <span className="text-sm text-gray-900">{report.reported?.user_name || "—"}</span>
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600 max-w-[200px] truncate">
                {report.title}
              </td>
              <td className="px-4 py-3">
                <StatusTag
                  label={REPORT_STATUS_LABELS[report.status] ?? report.status}
                  variant={statusToVariant(report.status)}
                />
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {new Date(report.created_at).toLocaleDateString("ar-EG")}
              </td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onReview(report)}
                  disabled={actionLoading === report.id}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  مراجعة
                </button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

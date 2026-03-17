"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { KpiCard } from "@/components/ui/KpiCard";
import { Tabs } from "@/components/ui/Tabs";
import { StatusTag, statusToVariant } from "@/components/ui/StatusTag";
import { searchEngine, getAuthToken } from "@/lib/api";
import type { UserEntity, ReportEntity } from "@/lib/types";
import { ReportStatusEnum } from "@/lib/types";

const CLOUDINARY_BASE = "https://res.cloudinary.com/doy0la086/image/upload";
const DRIVER_STATUS_LABELS: Record<string, string> = {
  Pending: "معلق - بانتظار المراجعة",
  Confirmed: "معتمد",
  Rejected: "مرفوض",
};

type DetailTabId = "data" | "complaints";

export default function DriverDetailPage() {
  const params = useParams();
  const driverId = params?.driver_id as string;
  const [token, setToken] = useState<string | null>(null);
  const [driver, setDriver] = useState<UserEntity | null>(null);
  const [reports, setReports] = useState<ReportEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTabId>("data");

  useEffect(() => {
    setToken(getAuthToken());
  }, []);

  useEffect(() => {
    if (!token || !driverId) {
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
            { column: "user.id", condition: "= :id", key: "id", value: driverId },
            { column: "user.type", condition: "= :type", key: "type", value: "Driver" },
          ],
          add_select: ["driver_ext.id", "driver_ext.status", "driver_ext.driving_license"],
          order_by_column: "user.created_at",
          order_by_order: "DESC",
        },
        token,
      ),
      searchEngine<ReportEntity>(
        {
          entity: "reports",
          query: [
            {
              column: "reported.id",
              condition: "= :reportedId",
              key: "reportedId",
              value: driverId,
            },
          ],
          order_by_column: "report.created_at",
          order_by_order: "DESC",
        },
        token,
      ).catch(() => ({ data: [], total: 0 })),
    ])
      .then(([userRes, reportsRes]) => {
        if (cancelled) return;
        setDriver(userRes.data[0] ?? null);
        setReports(reportsRes.data ?? []);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "حدث خطأ");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, driverId]);

  const complaintsResolved = reports.filter((r) => r.status === ReportStatusEnum.RESOLVED).length;
  const complaintsPending = reports.filter((r) => r.status === ReportStatusEnum.PENDING).length;
  const complaintsTotal = reports.length;

  const detailTabs = [
    { id: "data" as const, label: "البيانات والوثائق" },
    { id: "complaints" as const, label: "الشكاوي", badge: complaintsTotal },
  ];

  if (!token) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-800">
        يرجى تسجيل الدخول للوصول إلى هذه الصفحة.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <span className="text-gray-500">جاري التحميل...</span>
      </div>
    );
  }

  if (error || !driver) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/drivers-management"
          className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
        >
          ← العودة لإدارة السائقين
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
          {error ?? "السائق غير موجود"}
        </div>
      </div>
    );
  }

  const statusLabel =
    DRIVER_STATUS_LABELS[driver.driver_ext?.status ?? ""] ?? driver.driver_ext?.status ?? "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/drivers-management"
          className="text-gray-500 hover:text-gray-700"
          aria-label="العودة"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">تفاصيل السائق</h1>
          <p className="mt-1 text-sm text-gray-500">مراجعة البيانات واتخاذ القرار</p>
        </div>
      </div>

      <Tabs
        tabs={detailTabs}
        activeId={activeTab}
        onTabChange={(id) => setActiveTab(id as DetailTabId)}
      />

      {activeTab === "data" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">المركبات المسجلة</h2>
              {driver.driver_ext?.cars?.length ? (
                <div className="space-y-4">
                  {driver.driver_ext.cars.map((car) => (
                    <div
                      key={car.id}
                      className="rounded-lg border border-gray-100 bg-gray-50/50 p-4"
                    >
                      <p className="font-medium text-gray-900">{car.car_type}</p>
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-gray-600">
                        <span>نوع السيارة: {car.car_type}</span>
                        <span>رقم اللوحة: {car.licence}</span>
                        <span>اللون: {car.color}</span>
                        <span>عدد المقاعد: {car.seats_count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">لا توجد مركبات مسجلة</p>
              )}
            </section>
          </div>
          <div className="space-y-6">
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="h-20 w-20 shrink-0 rounded-full bg-gray-200" />
                <div>
                  <p className="font-semibold text-gray-900">{driver.user_name ?? "—"}</p>
                  <p className="text-sm text-gray-500">{driver.phone}</p>
                </div>
                <StatusTag
                  label={statusLabel}
                  variant={statusToVariant(driver.driver_ext?.status ?? "")}
                />
                <div className="w-full border-t border-gray-100 pt-3 text-right">
                  <p className="text-sm text-gray-600">
                    <span className="text-gray-500">الاسم:</span> {driver.user_name ?? "—"}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    <span className="text-gray-500">رقم الهوية:</span> {driver.ssn ?? "—"}
                  </p>
                </div>
              </div>
            </section>
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">الرخص</h2>
              <div className="space-y-4">
                <div className="rounded-lg border border-gray-100 p-3">
                  <p className="text-sm font-medium text-gray-700">الصورة الشخصية</p>
                  <div className="mt-2 flex items-center justify-between text-sm text-gray-500">
                    <span>اضغط للمعاينة</span>
                    <span className="flex items-center gap-1 text-green-600">
                      تم الرفع <span className="text-green-500">واضحة</span>
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-gray-100 p-3">
                  <p className="text-sm font-medium text-gray-700">رخصة القيادة</p>
                  {driver.driver_ext?.driving_license ? (
                    <a
                      href={`${CLOUDINARY_BASE}/${driver.driver_ext.driving_license}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block text-sm text-blue-600 hover:underline"
                    >
                      اضغط للمعاينة
                    </a>
                  ) : (
                    <p className="mt-2 text-sm text-gray-500">اضغط للمعاينة</p>
                  )}
                  <p className="mt-1 text-sm text-green-600">صالحة</p>
                </div>
                <div className="rounded-lg border border-gray-100 p-3">
                  <p className="text-sm font-medium text-gray-700">رخصة المركبة</p>
                  <p className="mt-2 text-sm text-gray-500">اضغط للمعاينة</p>
                  <p className="mt-1 text-sm text-green-600">تم الرفع - صالحة</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === "complaints" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard title="تم حلها" value={complaintsResolved} />
            <KpiCard title="شكاوى معلقة" value={complaintsPending} />
            <KpiCard title="إجمالي الشكاوى" value={complaintsTotal} growth="12%" growthUp />
          </div>
          <div className="space-y-4">
            {reports.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
                لا توجد شكاوى
              </div>
            ) : (
              reports.map((report) => <ComplaintCard key={report.id} report={report} />)
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ComplaintCard({ report }: { report: ReportEntity }) {
  const isResolved = report.status === ReportStatusEnum.RESOLVED;
  const reporterName = report.reporter?.user_name ?? "—";
  const tripRef = report.travel
    ? `رحلة #${report.travel.id.slice(0, 8)} - ${formatMonthYear(report.travel.start_time)}`
    : "—";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200" />
          <div>
            <p className="font-medium text-gray-900">{reporterName}</p>
            <p className="text-sm text-gray-500">عميل</p>
            <p className="text-sm text-gray-500">{tripRef}</p>
          </div>
        </div>
        <StatusTag
          label={isResolved ? "تم الحل" : "معلقة"}
          variant={(isResolved ? "success" : "warning") as any}
        />
      </div>
      <p className="mt-4 text-gray-700">{report.details}</p>
      {isResolved && report.admin_notes && (
        <p className="mt-3 flex items-center gap-2 text-sm text-green-700">
          <span>تم اصدار تحذير رسمي للسائق بتاريخ {formatDate(report.updated_at)}</span>
          <span className="text-green-500">✓</span>
        </p>
      )}
      {!isResolved && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            تحذير السائق
          </button>
          <button
            type="button"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
          >
            إيقاف مؤقت
          </button>
          <button
            type="button"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            حظر
          </button>
        </div>
      )}
    </div>
  );
}

function formatMonthYear(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
  } catch {
    return iso;
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("ar-EG");
  } catch {
    return iso;
  }
}

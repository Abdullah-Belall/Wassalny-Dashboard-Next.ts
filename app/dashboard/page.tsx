import Link from "next/link";

export default function DashboardHomePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
      <p className="text-gray-500">
        مرحباً بك. استخدم القائمة الجانبية للتنقل.
      </p>
      <div className="flex gap-4">
        <Link
          href="/dashboard/drivers-management"
          className="rounded-lg bg-green-500 px-4 py-2 text-white hover:bg-green-600"
        >
          إدارة السائقين
        </Link>
      </div>
    </div>
  );
}

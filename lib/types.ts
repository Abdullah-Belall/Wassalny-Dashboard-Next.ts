// ─── Enums (مطابقة للـ backend) ─────────────────────────────────────────────

export enum UserTypeEnum {
  DRIVER = "Driver",
  PASSENGER = "Passenger",
  ADMIN = "Admin",
}

export enum DriverStatusEnum {
  PEND = "Pending",
  CON = "Confirmed",
  REJ = "Rejected",
}

export enum CarStatusEnum {
  PEND = "Pending",
  CON = "Confirmed",
  REJ = "Rejected",
}

export enum ReportStatusEnum {
  PENDING = "Pending",
  IN_PROG = "In Progress",
  RESOLVED = "Resolved",
  CAN_BY_REPORTER = "Reporter Cancel",
  CAN_BY_ADMIN = "Admin Cancel",
}

export enum TravelStatusEnum {
  PENDING = "Pending",
  BOOKING = "Booking",
  FULLY_BOOKED = "Fully Booked",
  STARTED = "Started",
  IN_PROGRESS = "In Progress",
  ACCIDENT = "Accident",
  MALFUNCTION = "Malfunction",
  FINISHED = "Finished",
  CANCELLED = "Cancelled",
}

export enum TravelPassengerStatusEnum {
  PENDING = "Pending",
  DRIVER_ACCEPT = "Driver Accept",
  DRIVER_REJECT = "Driver Reject",
  CANCELLED_BEFORE_PAID = "Passenger Cancelled Before Pay",
  PAID = "Paid",
  CANCELLED_AFTER_PAID = "Passenger Cancelled After Pay",
  STARTED = "Started",
  IN_PROGRESS = "In Progress",
  ACCIDENT = "Accident",
  MALFUNCTION = "Malfunction",
  FINISHED = "Finished",
}

// ─── Entities (مطابقة للـ backend entities) ─────────────────────────────────

export interface ImageEntity {
  id: string;
  car?: CarEntity;
  image_url: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewEntity {
  id: string;
  travel?: TravelEntity;
  created_at: string;
  updated_at: string;
  // أضف الأعمدة الأخرى من review.entity عند الحاجة
}

export interface ReportEntity {
  id: string;
  code: number;
  reporter?: UserEntity;
  reported?: UserEntity;
  travel?: TravelEntity;
  title: string;
  details: string;
  status: ReportStatusEnum;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TravelsPassengerEntity {
  id: string;
  travel?: TravelEntity;
  passenger?: PassengerUserEntity;
  status: TravelPassengerStatusEnum;
  seats: number;
  total_price: number;
  deposit: number;
  start_time: string;
  start_location: string;
  end_location: string;
  created_at: string;
  updated_at: string;
}

export interface TravelEntity {
  id: string;
  reports?: ReportEntity[];
  car?: CarEntity;
  reviews?: ReviewEntity[];
  travel_passengers?: TravelsPassengerEntity[];
  status: TravelStatusEnum;
  details: string | null;
  start_time: string;
  start_location: string;
  end_location: string;
  duration_by_minutes: number;
  available_seats: number;
  price_per_seat: number;
  created_at: string;
  updated_at: string;
}

export interface CarEntity {
  id: string;
  images?: ImageEntity[];
  travels?: TravelEntity[];
  driver?: DriverUserEntity;
  seats_count: number;
  car_type: string;
  color: string;
  licence: string;
  status: CarStatusEnum;
  created_at: string;
  updated_at: string;
}

export interface DriverUserEntity {
  id: string;
  user?: UserEntity;
  cars?: CarEntity[];
  driving_license: string | null;
  status: DriverStatusEnum;
}

export interface PassengerUserEntity {
  id: string;
  user?: UserEntity;
  passenger_travels?: TravelsPassengerEntity[];
}

export interface UserEntity {
  id: string;
  driver_ext?: DriverUserEntity;
  passenger_ext?: PassengerUserEntity;
  presented_reports?: ReportEntity[];
  reported_reports?: ReportEntity[];
  ssn: string | null;
  index: number;
  user_name: string | null;
  avatar: string | null;
  phone: string;
  password: string;
  type: UserTypeEnum;
  created_at: string;
  updated_at: string;
}

export interface BanEntity {
  id: string;
  user: UserEntity;
  banned_by: UserEntity;
  reason: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ─── أسماء قديمة للتوافق مع الكود الحالي (اختياري) ─────────────────────────
// يمكنك استخدام DriverUserEntity بدلاً من DriverExt و CarEntity بدلاً من DriverCar

export type DriverStatus = DriverStatusEnum;
export type CarStatus = CarStatusEnum;

/** مركبة السائق (نفس CarEntity، للاستخدام في قوائم السائقين) */
export type DriverCar = CarEntity;

/** امتداد السائق (نفس DriverUserEntity) */
export type DriverExt = DriverUserEntity;

/** مستخدم مع سائق ومركبة (للجداول) */
export type CarEntityWithDriver = CarEntity;

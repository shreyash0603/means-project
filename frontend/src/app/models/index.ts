// ============================================================
// MEANS TypeScript Models
// Directly mirror the UML Class Diagram entities
// ============================================================

export interface User {
  id: string;
  name: string;
  email: string;
  contact: string;
  role: 'user' | 'admin' | 'responder';
  gpsLocation?: GpsLocation;
  isActive: boolean;
  lastLogin?: Date;
  createdAt?: Date;
}

export interface GpsLocation {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

// MedicalProfile — Class Diagram: "has" composition with User
export interface EmergencyContact {
  name: string;
  relationship: string;
  contact: string;
}

export interface MedicalProfile {
  id?: string;
  user: string;
  bloodType: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
  emergencyContacts: EmergencyContact[];
  additionalNotes: string;
  updatedAt?: Date;
}

// EmergencyAlert — Class Diagram with full State Diagram status enum
export type AlertStatus =
  | 'Triggered'
  | 'Confirming'
  | 'Cancelled'
  | 'Active'
  | 'Notified'
  | 'Acknowledged'
  | 'InProgress'
  | 'Resolved'
  | 'Archived';

export interface NotificationLog {
  recipient: string;
  recipientContact?: string;
  method: 'sms' | 'push' | 'api';
  status: 'sent' | 'failed' | 'pending';
  sentAt: Date;
  message: string;
}

export interface NearestHospital {
  hospitalId: string | null;
  name: string;
  contact: string | null;
  address: string;
  distanceKm: number;
  availableBeds: number | null;
  source: 'means_database' | 'google_maps';
}

export interface MedicalSnapshot {
  bloodType: string;
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
  emergencyContacts: EmergencyContact[];
  additionalNotes: string;
}

export interface StatusHistory {
  status: AlertStatus;
  changedAt: Date;
  note?: string;
}

export interface EmergencyAlert {
  id: string;
  user: string | User;
  status: AlertStatus;
  coordinates: GpsLocation;
  locationAddress: string;
  medicalSnapshot: MedicalSnapshot;
  nearestHospital: NearestHospital | null;
  notificationLog: NotificationLog[];
  acknowledgedBy: string | null;
  acknowledgedAt: Date | null;
  resolvedAt: Date | null;
  statusHistory: StatusHistory[];
  createdAt: Date;
  updatedAt: Date;
}

// Responder (Abstract) — Hospital and Ambulance subtypes
export interface Responder {
  id: string;
  name: string;
  contact: string;
  email: string;
  type: 'Hospital' | 'Ambulance' | 'ERSS' | 'Other';
  isVerified: boolean;
  location: GpsLocation;
  address: string;
  isActive: boolean;
}

export interface Hospital extends Responder {
  availableBeds: number;
  totalBeds: number;
  specializations: string[];
  emergencyContactNumber: string;
  registrationNumber?: string;
}

// AlertLog — append-only audit trail
export interface AlertLog {
  id: string;
  alert: string;
  user: string;
  eventType: string;
  description: string;
  metadata: Record<string, unknown>;
  performedBy: string | User | null;
  ipAddress: string | null;
  createdAt: Date;
}

// Auth
export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  contact: string;
  password: string;
  role?: 'user' | 'admin' | 'responder';
}

// API Response wrapper matching backend responseHelper
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: unknown[];
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    currentPage: number;
    totalPages: number;
    totalAlerts?: number;
    totalUsers?: number;
    perPage: number;
  };
}

// Alert trigger request
export interface TriggerAlertRequest {
  longitude: number;
  latitude: number;
  confirmed: boolean;
}

// Dashboard stats
export interface DashboardStats {
  totalUsers: number;
  totalAlerts: number;
  activeAlerts: number;
  totalResponders: number;
  resolvedAlerts: number;
  resolutionRate: string;
}

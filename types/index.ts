export type UserRole = 'teacher' | 'student';

export interface User {
  _id: string;
  email: string;
  password: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface Student {
  _id: string;
  userId: string;
  fullName: string;
  rollNumber: string;
  classSection: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Teacher {
  _id: string;
  userId: string;
  fullName: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Attendance {
  _id: string;
  studentId: string;
  classSection: string;
  date: string;
  status: 'present' | 'absent';
  markedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LeaveRequest {
  _id: string;
  studentId: string;
  reason: string;
  fromDate: string;
  toDate: string;
  documentUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  error: string | null;
}
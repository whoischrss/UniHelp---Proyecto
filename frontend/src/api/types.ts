export type Role = 'ADMIN' | 'TECHNICIAN' | 'SOLICITANT';
export type ReportStatus = 'PENDING' | 'IN_PROGRESS' | 'WAITING_PARTS' | 'RESOLVED' | 'CANCELLED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export type UserSummary = Pick<User, 'id' | 'email' | 'fullName' | 'role'>;

export interface Category {
  id: string;
  name: string;
  description: string | null;
}

export interface Location {
  id: string;
  building: string;
  roomOrArea: string;
  description: string | null;
}

export interface ReportLog {
  id: string;
  action: string;
  previousStatus: ReportStatus | null;
  newStatus: ReportStatus | null;
  comment: string | null;
  createdAt: string;
  user: UserSummary;
}

export interface Attachment {
  id: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  createdAt: string;
  uploader: UserSummary;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  status: ReportStatus;
  priority: Priority;
  rating: number | null;
  ratingComment: string | null;
  createdAt: string;
  updatedAt: string;
  creatorId: string;
  technicianId: string | null;
  creator: UserSummary;
  technician: UserSummary | null;
  category: Category;
  location: Location;
  _count?: { attachments: number; logs: number };
}

export interface ReportDetail extends Report {
  logs: ReportLog[];
  attachments: Attachment[];
}

export interface Session {
  accessToken: string;
  user: User;
}

export interface DashboardStats {
  total: number;
  unassigned: number;
  byStatus: Record<ReportStatus, number>;
  byPriority: Record<Priority, number>;
  byCategory: { name: string; count: number }[];
  byTechnician: { name: string; assigned: number; resolved: number; open: number }[];
  avgRating: number | null;
  ratedCount: number;
}

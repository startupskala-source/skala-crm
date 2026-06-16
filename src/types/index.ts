// ===================== USER =====================
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  role: string;
  phone?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ===================== CONTACT =====================
export interface Contact {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  position?: string | null;
  department?: string | null;
  avatar?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
  source?: LeadSource | null;
  status: ContactStatus;
  notes?: string | null;
  userId: string;
  companyId?: string | null;
  company?: Company | null;
  tags?: Tag[];
  createdAt: Date;
  updatedAt: Date;
}

export type ContactStatus = "ACTIVE" | "INACTIVE" | "LEAD" | "CUSTOMER" | "CHURNED";

// ===================== COMPANY =====================
export interface Company {
  id: string;
  name: string;
  domain?: string | null;
  industry?: string | null;
  size?: CompanySize | null;
  revenue?: number | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  logo?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  cnpj?: string | null;
  description?: string | null;
  userId: string;
  contacts?: Contact[];
  createdAt: Date;
  updatedAt: Date;
}

export type CompanySize = "MICRO" | "SMALL" | "MEDIUM" | "LARGE" | "ENTERPRISE";

// ===================== LEAD =====================
export interface Lead {
  id: string;
  title: string;
  value?: number | null;
  source?: LeadSource | null;
  score: number;
  priority: Priority;
  expectedCloseDate?: Date | null;
  description?: string | null;
  userId: string;
  contactId?: string | null;
  contact?: Contact | null;
  companyId?: string | null;
  company?: Company | null;
  stageId: string;
  stage?: PipelineStage | null;
  tags?: Tag[];
  createdAt: Date;
  updatedAt: Date;
}

export type LeadSource =
  | "WEBSITE"
  | "REFERRAL"
  | "SOCIAL_MEDIA"
  | "EMAIL_CAMPAIGN"
  | "COLD_CALL"
  | "ADVERTISEMENT"
  | "PARTNER"
  | "EVENT"
  | "ORGANIC"
  | "OTHER";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

// ===================== DEAL =====================
export interface Deal {
  id: string;
  title: string;
  value: number;
  status: DealStatus;
  probability: number;
  expectedCloseDate?: Date | null;
  closedDate?: Date | null;
  lostReason?: string | null;
  description?: string | null;
  userId: string;
  contactId?: string | null;
  contact?: Contact | null;
  companyId?: string | null;
  company?: Company | null;
  stageId: string;
  stage?: PipelineStage | null;
  createdAt: Date;
  updatedAt: Date;
}

export type DealStatus = "OPEN" | "WON" | "LOST";

// ===================== PIPELINE =====================
export interface Pipeline {
  id: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  stages?: PipelineStage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PipelineStage {
  id: string;
  name: string;
  color: string;
  order: number;
  probability: number;
  pipelineId: string;
  leads?: Lead[];
  deals?: Deal[];
}

// ===================== TASK =====================
export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate?: Date | null;
  completedAt?: Date | null;
  category: TaskCategory;
  userId: string;
  user?: User | null;
  createdAt: Date;
  updatedAt: Date;
}

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
export type TaskCategory = "CALL" | "EMAIL" | "MEETING" | "FOLLOW_UP" | "PROPOSAL" | "DEMO" | "OTHER";

// ===================== ACTIVITY =====================
export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description?: string | null;
  date: Date;
  duration?: number | null;
  userId: string;
  user?: User | null;
  contactId?: string | null;
  contact?: Contact | null;
  companyId?: string | null;
  leadId?: string | null;
  dealId?: string | null;
  createdAt: Date;
}

export type ActivityType =
  | "CALL"
  | "EMAIL"
  | "MEETING"
  | "NOTE"
  | "TASK"
  | "DEAL_CREATED"
  | "DEAL_WON"
  | "DEAL_LOST"
  | "STAGE_CHANGED"
  | "CONTACT_CREATED"
  | "LEAD_CREATED";

// ===================== TAG =====================
export interface Tag {
  id: string;
  name: string;
  color: string;
}

// ===================== EMAIL =====================
export interface EmailMessage {
  id: string;
  subject: string;
  body: string;
  from: string;
  to: string;
  status: EmailStatus;
  sentAt?: Date | null;
  readAt?: Date | null;
  contactId?: string | null;
  contact?: Contact | null;
  createdAt: Date;
}

export type EmailStatus = "DRAFT" | "SENT" | "DELIVERED" | "READ" | "FAILED";

// ===================== MESSAGE (Chat) =====================
export interface ChatMessage {
  id: string;
  content: string;
  isRead: boolean;
  senderId: string;
  sender?: User | null;
  receiverId: string;
  receiver?: User | null;
  createdAt: Date;
}

// ===================== NOTIFICATION =====================
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string | null;
  userId: string;
  createdAt: Date;
}

export type NotificationType =
  | "DEAL_WON"
  | "DEAL_LOST"
  | "TASK_DUE"
  | "TASK_ASSIGNED"
  | "LEAD_ASSIGNED"
  | "MESSAGE_RECEIVED"
  | "MEETING_REMINDER"
  | "SYSTEM";

// ===================== DASHBOARD =====================
export interface DashboardStats {
  totalContacts: number;
  totalLeads: number;
  totalDeals: number;
  totalRevenue: number;
  conversionRate: number;
  openTasks: number;
  wonDealsThisMonth: number;
  revenueThisMonth: number;
}

export interface ChartData {
  name: string;
  value: number;
  color?: string;
}

// ===================== NAVIGATION =====================
export interface NavItem {
  title: string;
  href: string;
  icon: string;
  badge?: number;
  children?: NavItem[];
}

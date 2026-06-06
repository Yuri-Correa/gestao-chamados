export type DemoScenario = 'Essential' | 'Recommended' | 'Complete'
export type UserRole = 'Admin' | 'Attendant' | 'Requester'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  demoScenario: DemoScenario
  consentGiven?: boolean
}

export interface LoginResponse {
  token: string
  user: User
}

export type TicketStatus =
  | 'Open'
  | 'InAnalysis'
  | 'InProgress'
  | 'WaitingClient'
  | 'Resolved'
  | 'Closed'
  | 'Cancelled'

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type TicketCategory = 'Access' | 'System' | 'Infrastructure' | 'General'

export interface TicketCategoryTreeItem {
  id: string
  name: string
  defaultPriority: TicketPriority
  sortOrder: number
  children: TicketCategoryTreeItem[]
}

export interface TicketCategoryAdminItem {
  id: string
  name: string
  defaultPriority: TicketPriority
  parentId?: string | null
  parentName?: string | null
  sortOrder: number
  isActive: boolean
}

export interface TicketSummary {
  id: string
  number: number
  title: string
  category: TicketCategory
  categoryItemId?: string | null
  categoryName?: string
  subCategoryName?: string | null
  priority: TicketPriority
  status: TicketStatus
  requesterName: string
  assigneeName?: string
  openedAt: string
  isOverdue: boolean
}

export interface TicketComment {
  id: string
  authorName: string
  content: string
  createdAt: string
}

export interface TicketAttachment {
  id: string
  fileName: string
  sizeBytes: number
  uploadedAt?: string
  createdAt?: string
}

export interface TicketDetail extends TicketSummary {
  description: string
  requesterId?: string
  assigneeId?: string | null
  closedAt?: string
  comments: TicketComment[]
  attachments: TicketAttachment[]
}

export interface Notification {
  id: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  ticketId?: string
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: UserRole
  demoScenario: DemoScenario
  isDeleted: boolean
  createdAt: string
}

export interface AssigneeOption {
  id: string
  name: string
}

export interface CreateUserPayload {
  name: string
  email: string
  password: string
  role: UserRole
  demoScenario: DemoScenario
}

export interface CreateTicketCategoryPayload {
  name: string
  defaultPriority: TicketPriority
  parentId?: string | null
  sortOrder: number
}

export interface UpdateTicketCategoryPayload {
  name: string
  defaultPriority: TicketPriority
  parentId?: string | null
  sortOrder: number
  isActive: boolean
}

export interface UpdateUserPayload {
  name: string
  email: string
  role: UserRole
  demoScenario: DemoScenario
  reactivate: boolean
  currentPassword: string
}

export interface SlaSetting {
  priority: TicketPriority
  responseHours: number
  resolutionHours: number
}

export interface DashboardStats {
  openTickets: number
  inProgressTickets: number
  resolvedThisMonth: number
  overdueTickets: number
  avgResolutionHours?: number
  ticketsByStatus?: Record<string, number>
  ticketsByPriority?: Record<string, number>
}

export interface ClientReportTicket {
  id: string
  number: number
  title: string
  status: TicketStatus
  priority: TicketPriority
  openedAt: string
  assigneeName?: string | null
  clientOrganizationName?: string | null
  clientDocumentNumber?: string | null
}

export interface ClientReportGroup {
  documentType: string
  documentNumber: string
  organizationName: string
  openCount: number
  inProgressCount: number
  resolvedCount: number
  totalCount: number
  tickets: ClientReportTicket[]
}

export interface AnalystReportRow {
  analystId: string
  analystName: string
  openCount: number
  inProgressCount: number
  resolvedCount: number
  totalCount: number
  tickets: ClientReportTicket[]
}

export interface ReportsOverview {
  clients: ClientReportGroup[]
  analysts: AnalystReportRow[]
}

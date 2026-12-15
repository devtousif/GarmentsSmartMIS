export interface User {
  employeeId: string; fullName: string; email: string; role: string; department: string;
  designation: string; assignedBlock: string; phoneNumber: string; isActive: boolean;
}
export interface LoginResponse { token: string; expiresAtUtc: string; user: User; }

export interface Block { blockId: number; blockCode: string; nameBn: string; floorNo: number; }
export interface WorkCenter { workCenterId: number; code: string; name: string; nameBn: string; category: string; flowOrder: number; }
export interface Line { lineId: number; lineCode: string; blockId: number; lineType: string; isActive: boolean; }
export interface Lookups { blocks: Block[]; workCenters: WorkCenter[]; lines: Line[]; }

export interface BlockMetric {
  blockCode: string; nameBn: string; floorNo: number; targetQty: number; producedQty: number;
  wipQty: number; defectQty: number; efficiencyPct: number; activeLines: number;
}
export interface WorkCenterMetric extends WorkCenter {
  targetQty: number; producedQty: number; wipQty: number; defectQty: number; efficiencyPct: number;
}
export interface DeviceMetric { deviceType: string; total: number; active: number; reserve: number; assigned: number; }
export interface Dashboard {
  productionDate: string | null; selectedBlock: string | null; blocks: BlockMetric[];
  workCenters: WorkCenterMetric[]; devices: DeviceMetric[]; overloadedRouters: WifiRouter[];
  openAgendas: number; blockedAgendas: number;
}
export interface LogOutput {
  workCenterId: number; lineId: number; hourSlot: number; targetQty: number;
  producedQty: number; wipQty: number; defectQty: number;
}

export interface Device {
  deviceId: number; assetTag: string; deviceType: string; status: 'ActiveOnFloor' | 'ReserveBuffer';
  assignedEmployeeId: string | null; assignedEmployeeName: string | null; block: string;
  lineCode: string | null; workCenter: string | null;
  hasRemote: boolean | null; hasMouse: boolean | null; hasKeyboard: boolean | null; updatedAt: string;
}
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number; }

export interface WifiRouter {
  routerId: number; routerName: string; block: string; locationNote: string; bandwidthMbps: number;
  frequencyBand: string; channelNo: number; connectedDevicesCount: number; stabilityPct: number;
  status: 'Normal' | 'HighLoad'; lastRebalancedAt: string | null;
}

export const TEAMS = ['ME-KSI-21', 'SM Team', 'Network Team'] as const;
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export const AGENDA_STATUSES = ['Pending', 'InProgress', 'Blocked', 'Done'] as const;

export interface Agenda {
  agendaId: number; team: string; title: string; description: string | null; priority: string;
  status: string; blockerNote: string | null; assignedEmployeeId: string;
  assignedEmployeeName: string | null; block: string; dueDate: string; updatedAt: string;
}
export type AgendaInput = Pick<Agenda, 'team' | 'title' | 'priority' | 'status' | 'assignedEmployeeId' | 'block' | 'dueDate'>
  & { description: string; blockerNote: string };

export interface EmployeeOption { employeeId: string; fullName: string; department: string; assignedBlock: string; }

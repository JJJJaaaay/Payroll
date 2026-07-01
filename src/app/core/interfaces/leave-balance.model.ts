export interface LeaveBalance {
  id?: string;
  employeeId: string;
  leaveTypeId: string;
  leaveTypeName: string;
  totalEntitled: number;
  used: number;
  remaining: number;
  carryOverFromPrevious: number;
  year: number;
}

export interface LeaveType {
  id?: string;
  code: string;
  name: string;
  defaultDays: number;
  carryOver: boolean;
  maxCarryOver: number;
  requiresDocument: boolean;
  status: 'active' | 'inactive';
}

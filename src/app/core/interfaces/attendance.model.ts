export interface Attendance {
  id?: string;
  employeeId: string;
  employeeName: string;
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  totalHours: number;
  status: 'present' | 'late' | 'absent' | 'half-day';
  lateMinutes: number;
  undertimeMinutes: number;
}

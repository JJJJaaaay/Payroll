export interface Schedule {
  id?: string;
  name: string;
  timeIn: string;
  timeOut: string;
  breakStart: string;
  breakEnd: string;
  gracePeriod: number;
  otThreshold: number;
  offsetPolicy: boolean;
  status: 'active' | 'inactive';
}

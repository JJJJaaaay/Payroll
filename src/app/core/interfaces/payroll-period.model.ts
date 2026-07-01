export interface PayrollPeriod {
  id?: string;
  startDate: string;
  endDate: string;
  status: 'draft' | 'processing' | 'approved' | 'released' | 'completed' | 'locked';
  createdAt: string;
  processedBy?: string;
  approvedBy?: string;
  approvedAt?: string;
  releasedAt?: string;
}

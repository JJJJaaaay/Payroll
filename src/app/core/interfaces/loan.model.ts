export interface Loan {
  id?: string;
  employeeId: string;
  loanType: string;
  principal: number;
  interest: number;
  months: number;
  monthlyAmortization: number;
  remainingBalance: number;
  status: 'active' | 'paid' | 'defaulted';
}

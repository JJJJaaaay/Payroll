export interface ContributionBracket {
  id?: string;
  type: 'sss' | 'philhealth' | 'pagibig';
  salaryFrom: number;
  salaryTo: number;
  employeeShare: number;
  employerShare: number;
  monthlyContribution: number;
  year: number;
}

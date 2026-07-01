export interface TaxBracket {
  id?: string;
  annualSalaryFrom: number;
  annualSalaryTo: number;
  taxAmount: number;
  percentageOver: number;
  year: number;
}

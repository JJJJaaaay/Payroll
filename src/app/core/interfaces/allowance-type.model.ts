export interface AllowanceType {
  id?: string;
  name: string;
  isTaxable: boolean;
  amount: number;
  status: 'active' | 'inactive';
}

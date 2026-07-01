export interface Department {
  id?: string;
  code: string;
  name: string;
  head: string;
  status: 'active' | 'inactive';
}

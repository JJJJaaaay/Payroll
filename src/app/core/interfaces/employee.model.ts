export interface Employee {
  id?: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  department: string;
  position: string;
  hireDate: string;
  employmentStatus: 'active' | 'inactive' | 'terminated';
  basicSalary: number;
  phoneNumber: string;
  address: string;
  role: string;
  scheduleId?: string;
  profilePicture?: string;
}

import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login';
import { RegisterComponent } from './features/auth/register/register';
import { DashboardComponent } from './features/dashboard/dashboard';
import { DashboardHomeComponent } from './features/dashboard/dashboard-home';
import { EmployeeListComponent } from './features/employees/employee-list';
import { EmployeeFormComponent } from './features/employees/employee-form';
import { DepartmentListComponent } from './features/departments/department-list';
import { DepartmentFormComponent } from './features/departments/department-form';
import { AttendanceComponent } from './features/attendance/attendance';
import { CorrectionRequestsComponent } from './features/attendance/correction-requests';
import { ScheduleListComponent } from './features/schedules/schedule-list';
import { ScheduleFormComponent } from './features/schedules/schedule-form';
import { LeaveTypeListComponent } from './features/leave-types/leave-type-list';
import { LeaveTypeFormComponent } from './features/leave-types/leave-type-form';
import { LeaveRequestComponent } from './features/leaves/leave-request';
import { LeaveApprovalComponent } from './features/leaves/leave-approval';
import { PayrollRunComponent } from './features/payroll/payroll-run';
import { PayrollApprovalComponent } from './features/payroll/payroll-approval';
import { PayslipComponent } from './features/payroll/payslip';
import { ReportsComponent } from './features/reports/reports';
import { ContributionListComponent } from './features/contributions/contribution-list';
import { ContributionFormComponent } from './features/contributions/contribution-form';
import { LoansComponent } from './features/loans/loans';
import { OtRequestsComponent } from './features/ot-requests/ot-requests';
import { HolidaysComponent } from './features/holidays/holidays';
import { AllowancesComponent } from './features/allowances/allowances';
import { AdminSetupComponent } from './features/admin/admin-setup';
import { OtRateMaintenanceComponent } from './features/ot-rates/ot-rate-maintenance';
import { EmployeeProfileComponent } from './features/profile/employee-profile';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: '',
    component: DashboardComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardHomeComponent },
      { path: 'employees', component: EmployeeListComponent },
      { path: 'employees/add', component: EmployeeFormComponent },
      { path: 'employees/edit/:id', component: EmployeeFormComponent },
      { path: 'departments', component: DepartmentListComponent },
      { path: 'departments/add', component: DepartmentFormComponent },
      { path: 'departments/edit/:id', component: DepartmentFormComponent },
      { path: 'attendance', component: AttendanceComponent },
      { path: 'correction-requests', component: CorrectionRequestsComponent },
      { path: 'schedules', component: ScheduleListComponent },
      { path: 'schedules/add', component: ScheduleFormComponent },
      { path: 'schedules/edit/:id', component: ScheduleFormComponent },
      { path: 'leave-types', component: LeaveTypeListComponent },
      { path: 'leave-types/add', component: LeaveTypeFormComponent },
      { path: 'leave-types/edit/:id', component: LeaveTypeFormComponent },
      { path: 'my-leaves', component: LeaveRequestComponent },
      { path: 'leave-approvals', component: LeaveApprovalComponent },
      { path: 'payroll', component: PayrollRunComponent },
      { path: 'payroll-approval', component: PayrollApprovalComponent },
      { path: 'payslip', component: PayslipComponent },
      { path: 'reports', component: ReportsComponent },
      { path: 'contributions', component: ContributionListComponent },
      { path: 'contributions/add', component: ContributionFormComponent },
      { path: 'contributions/edit/:id', component: ContributionFormComponent },
      { path: 'loans', component: LoansComponent },
      { path: 'ot-requests', component: OtRequestsComponent },
      { path: 'holidays', component: HolidaysComponent },
      { path: 'allowances', component: AllowancesComponent },
      { path: 'ot-rates', component: OtRateMaintenanceComponent },
      { path: 'admin-setup', component: AdminSetupComponent },
      { path: 'profile', component: EmployeeProfileComponent },
    ],
  },
  { path: '**', redirectTo: 'login' },
];

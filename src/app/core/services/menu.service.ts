import { Injectable, inject } from '@angular/core';
import { Auth } from './auth';

export interface MenuItem {
  label: string;
  icon: string;
  routerLink: string;
  roles: string[];
  children?: MenuItem[];
}

@Injectable({ providedIn: 'root' })
export class MenuService {
  private auth = inject(Auth);

  private allMenus: MenuItem[] = [
    { label: 'Dashboard', icon: 'pi pi-home', routerLink: '/dashboard', roles: ['hr_manager', 'hr_staff', 'department_head', 'employee'] },
    { label: 'My Profile', icon: 'pi pi-user', routerLink: '/profile', roles: ['hr_manager', 'hr_staff', 'department_head', 'employee'] },
    { label: 'Employee Management', icon: 'pi pi-users', routerLink: '/employees', roles: ['hr_manager', 'hr_staff'] },
    { label: 'Department Management', icon: 'pi pi-building', routerLink: '/departments', roles: ['hr_manager'] },
    { label: 'Work Schedule', icon: 'pi pi-calendar', routerLink: '/schedules', roles: ['hr_manager'] },
    { label: 'Attendance', icon: 'pi pi-clock', routerLink: '/attendance', roles: ['hr_manager', 'hr_staff', 'department_head', 'employee'] },
    { label: 'Correction Requests', icon: 'pi pi-file-edit', routerLink: '/correction-requests', roles: ['hr_manager', 'hr_staff', 'department_head', 'employee'] },
    { label: 'My Leaves', icon: 'pi pi-calendar-minus', routerLink: '/my-leaves', roles: ['employee'] },
    { label: 'Leave Approvals', icon: 'pi pi-check-circle', routerLink: '/leave-approvals', roles: ['hr_manager', 'department_head'] },
    { label: 'OT Requests', icon: 'pi pi-stopwatch', routerLink: '/ot-requests', roles: ['hr_manager', 'hr_staff', 'department_head', 'employee'] },
    { label: 'Loans', icon: 'pi pi-credit-card', routerLink: '/loans', roles: ['hr_manager', 'hr_staff'] },
    { label: 'Payroll', icon: 'pi pi-calculator', routerLink: '/payroll', roles: ['hr_manager', 'hr_staff'] },
    { label: 'Payroll Approval', icon: 'pi pi-check-square', routerLink: '/payroll-approval', roles: ['hr_manager', 'department_head'] },
    { label: 'Payslip', icon: 'pi pi-receipt', routerLink: '/payslip', roles: ['hr_manager', 'hr_staff', 'department_head', 'employee'] },
    { label: 'Reports', icon: 'pi pi-chart-bar', routerLink: '/reports', roles: ['hr_manager', 'hr_staff', 'department_head'] },
    {
      label: 'Maintenance', icon: 'pi pi-cog', routerLink: '/maintenance', roles: ['hr_manager'],
      children: [
        { label: "Gov't Contributions", icon: 'pi pi-dollar', routerLink: '/contributions', roles: ['hr_manager'] },
        { label: 'OT & Pay Rates', icon: 'pi pi-percentage', routerLink: '/ot-rates', roles: ['hr_manager'] },
        { label: 'Leave Types', icon: 'pi pi-list', routerLink: '/leave-types', roles: ['hr_manager'] },
        { label: 'Holiday Calendar', icon: 'pi pi-sun', routerLink: '/holidays', roles: ['hr_manager'] },
        { label: 'Allowance Types', icon: 'pi pi-wallet', routerLink: '/allowances', roles: ['hr_manager'] },
      ],
    },
    { label: 'Admin Setup', icon: 'pi pi-shield', routerLink: '/admin-setup', roles: ['hr_manager'] },
  ];

  getUserMenus(): MenuItem[] {
    const userRole = this.auth.getUserRole();
    return this.filterMenusByRole(this.allMenus, userRole);
  }

  private filterMenusByRole(menus: MenuItem[], role: string): MenuItem[] {
    return menus
      .filter((menu) => {
        if (menu.roles.includes(role)) {
          if (menu.children) menu.children = this.filterMenusByRole(menu.children, role);
          return true;
        }
        return false;
      })
      .map((menu) => ({ ...menu }));
  }
}

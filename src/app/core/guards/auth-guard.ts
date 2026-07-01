import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

const HR_ONLY_ROUTES = [
  'employees', 'departments', 'schedules', 'leave-types',
  'leave-approvals', 'payroll', 'payroll-approval', 'contributions',
  'loans', 'reports', 'holidays', 'allowances', 'admin-setup',
];

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    router.navigate(['/login'], {
      queryParams: { returnUrl: state.url, reason: 'session_expired' },
    });
    return false;
  }

  const role = auth.getUserRole();
  const requestedPath = state.url.split('/')[1];

  if (role === 'pending') {
    router.navigate(['/login'], { queryParams: { reason: 'pending_approval' } });
    return false;
  }

  if (
    HR_ONLY_ROUTES.some((r) => requestedPath.startsWith(r)) &&
    role !== 'hr_manager' && role !== 'hr_staff'
  ) {
    router.navigate(['/dashboard']);
    return false;
  }

  return true;
};

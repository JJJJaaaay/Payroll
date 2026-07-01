import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';
import Swal from 'sweetalert2';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(Auth);

  // Read from sessionStorage (fixed from localStorage)
  const token = auth.getToken();

  // Proactive expiry check on every outgoing request. json-server won't
  // return a 401 for an expired token (it doesn't validate auth headers at all),
  // so without this check an expired session would silently keep working until
  // the user navigated to a new route (where the guard would catch it).
  // Checking here means any HTTP call from an expired session triggers a
  // clean logout immediately, regardless of navigation.
  if (token && auth.isTokenExpired(token)) {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    Swal.fire({
      icon: 'warning',
      title: 'Session Expired',
      text: 'Your session has expired. Please login again.',
      confirmButtonColor: '#3085d6',
    }).then(() => {
      router.navigate(['/login']);
    });
    return throwError(() => new Error('Token expired'));
  }

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return next(authReq).pipe(
    catchError((error) => {
      // Handle real 401s from the server (relevant when the backend
      // eventually moves to .NET which will actually validate JWTs).
      if (error.status === 401) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        Swal.fire({
          icon: 'warning',
          title: 'Session Expired',
          text: 'Please login again.',
          confirmButtonColor: '#3085d6',
        }).then(() => {
          router.navigate(['/login']);
        });
      }
      return throwError(() => error);
    }),
  );
};

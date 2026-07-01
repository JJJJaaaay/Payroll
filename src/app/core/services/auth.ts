import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

export interface RegisterPostData {
  fullName: string;
  username: string;
  password: string;
  confirmPassword?: string;
  role?: string;
}

export interface LoginData {
  username: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private baseUrl = 'http://localhost:3000';

  // Session duration: 8 hours (covers a full working day).
  // Using sessionStorage (not localStorage) so the session clears automatically
  // when the browser tab is closed — matching the stated session management requirement.
  private readonly SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  registerUser(postData: any): Observable<any> {
    const { fullName, username, password, role, employeeDetails } = postData;
    const user = {
      fullName,
      username,
      password,
      role: role || 'pending',
      employeeDetails: employeeDetails || null,
    };
    return this.http.post(`${this.baseUrl}/user`, user);
  }

  login(loginData: LoginData): Observable<any> {
    // Filter by username on the query string so we only receive at most one
    // user record from the server, rather than downloading every user's data
    // (including plaintext passwords for all accounts) on every login attempt.
    // Note: json-server does a contains match, not exact, so we still validate
    // the exact match client-side — but the payload is now scoped to one user.
    return this.http
      .get<any[]>(`${this.baseUrl}/user?username=${encodeURIComponent(loginData.username)}`)
      .pipe(
        map((users) => {
          const foundUser = users.find(
            (user) => user.username === loginData.username && user.password === loginData.password,
          );
          if (!foundUser) {
            throw new Error('Invalid credentials');
          }
          if (foundUser.role === 'pending') {
            throw new Error(
              'Your account is pending approval. Please wait for HR to approve your registration.',
            );
          }

          // Build a structured token payload (not a real signed JWT since
          // json-server cannot verify signatures, but structured identically
          // to a real JWT payload so the codebase is ready for a real JWT
          // swap when the backend moves to .NET). The btoa() encoding is
          // not cryptographic — it's equivalent to base64 encoding, not signing.
          // A real implementation would use a server-issued signed JWT.
          const tokenPayload = {
            sub: foundUser.id,
            username: foundUser.username,
            fullName: foundUser.fullName,
            role: foundUser.role,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor((Date.now() + this.SESSION_DURATION_MS) / 1000),
          };

          // Store only the non-sensitive session data needed for UI — not the
          // full user record (which includes the plaintext password from db.json).
          const sessionUser = {
            id: foundUser.id,
            username: foundUser.username,
            fullName: foundUser.fullName,
            role: foundUser.role,
          };

          const token = btoa(JSON.stringify(tokenPayload));

          // sessionStorage: clears on tab/browser close, never persists across restarts.
          // Previously used localStorage which persists indefinitely.
          sessionStorage.setItem('token', token);
          sessionStorage.setItem('user', JSON.stringify(sessionUser));

          return { token, user: sessionUser };
        }),
      );
  }

  logout(): void {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return sessionStorage.getItem('token');
  }

  getUser(): any {
    const user = sessionStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  // Checks both presence AND expiry of the token.
  // Previously only checked presence — an expired token still passed the guard.
  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    return !this.isTokenExpired(token);
  }

  // Decodes the base64 payload and checks whether the exp claim has passed.
  // The interceptor and guard both call this so expired sessions are caught
  // at the navigation level AND on every outgoing HTTP request.
  isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token));
      const nowSeconds = Math.floor(Date.now() / 1000);
      return payload.exp < nowSeconds;
    } catch {
      // Malformed token — treat as expired
      return true;
    }
  }

  getUserRole(): string {
    const user = this.getUser();
    return user?.role || '';
  }

  getUserFullName(): string {
    const user = this.getUser();
    return user?.fullName || 'User';
  }

  getPendingUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/user?role=pending`);
  }

  updateUserRole(id: string, newRole: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/user/${id}`, { role: newRole });
  }

  deleteUser(id: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/user/${id}`);
  }

  changePassword(userId: string, currentPassword: string, newPassword: string): Observable<any> {
    return this.http.get<any[]>(`${this.baseUrl}/user?id=${userId}`).pipe(
      map((users) => {
        const user = users.find((u) => u.id === userId);
        if (!user) throw new Error('User not found.');
        if (user.password !== currentPassword) throw new Error('Current password is incorrect.');
        return user;
      }),
      switchMap(() => this.http.patch(`${this.baseUrl}/user/${userId}`, { password: newPassword })),
    );
  }
}

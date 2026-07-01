import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, map, switchMap } from 'rxjs';
import { Employee } from '../interfaces/employee.model';

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  getEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.baseUrl}/employees`);
  }

  getEmployeeById(id: string): Observable<Employee> {
    return this.http.get<Employee>(`${this.baseUrl}/employees/${id}`);
  }

  addEmployee(employee: Employee): Observable<Employee> {
    return this.http.post<Employee>(`${this.baseUrl}/employees`, employee);
  }

  updateEmployee(id: string, employee: Employee): Observable<Employee> {
    return this.http.put<Employee>(`${this.baseUrl}/employees/${id}`, employee);
  }

  deleteEmployee(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/employees/${id}`);
  }

  generateEmployeeId(): Observable<string> {
    return this.getEmployees().pipe(
      map((employees) => {
        if (!employees || employees.length === 0) return 'E001';
        const maxId = employees.reduce((max, emp) => {
          // Guard against records with missing/malformed employeeId so this
          // never throws on bad data (was: emp.employeeId.replace(...) crashed
          // if employeeId was undefined).
          if (!emp.employeeId) return max;
          const num = parseInt(emp.employeeId.replace(/[^0-9]/g, ''), 10);
          return !isNaN(num) && num > max ? num : max;
        }, 0);
        const nextNum = maxId + 1;
        return `E${nextNum.toString().padStart(3, '0')}`;
      }),
    );
  }

  checkEmailExists(email: string, excludeId?: string): Observable<boolean> {
    return this.getEmployees().pipe(
      map((employees) =>
        employees.some(
          (emp) => emp.email.toLowerCase() === email.toLowerCase() && emp.id !== excludeId,
        ),
      ),
    );
  }

  // Server-side-style duplicate check for employeeId, used as a final guard
  // right before submit since ID generation is client-side and can race
  // under concurrent adds (two HR staff adding employees at the same time).
  checkEmployeeIdExists(employeeId: string, excludeId?: string): Observable<boolean> {
    return this.getEmployees().pipe(
      map((employees) =>
        employees.some((emp) => emp.employeeId === employeeId && emp.id !== excludeId),
      ),
    );
  }
}

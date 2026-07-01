import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Attendance } from '../interfaces/attendance.model';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  getAttendance(): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`${this.baseUrl}/attendance`);
  }

  getAttendanceByEmployee(employeeId: string): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`${this.baseUrl}/attendance?employeeId=${employeeId}`);
  }

  getAttendanceByDate(employeeId: string, date: string): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(
      `${this.baseUrl}/attendance?employeeId=${employeeId}&date=${date}`,
    );
  }

  addAttendance(record: Attendance): Observable<Attendance> {
    return this.http.post<Attendance>(`${this.baseUrl}/attendance`, record);
  }

  updateAttendance(id: string, record: Attendance): Observable<Attendance> {
    return this.http.put<Attendance>(`${this.baseUrl}/attendance/${id}`, record);
  }
}

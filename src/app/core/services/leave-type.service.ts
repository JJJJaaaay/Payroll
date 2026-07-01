import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LeaveType } from '../interfaces/leave-type.model';

@Injectable({ providedIn: 'root' })
export class LeaveTypeService {
  private baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  getLeaveTypes(): Observable<LeaveType[]> {
    return this.http.get<LeaveType[]>(`${this.baseUrl}/leaveTypes`);
  }

  getActiveLeaveTypes(): Observable<LeaveType[]> {
    return this.http.get<LeaveType[]>(`${this.baseUrl}/leaveTypes?status=active`);
  }

  getLeaveTypeById(id: string): Observable<LeaveType> {
    return this.http.get<LeaveType>(`${this.baseUrl}/leaveTypes/${id}`);
  }

  addLeaveType(leaveType: LeaveType): Observable<LeaveType> {
    return this.http.post<LeaveType>(`${this.baseUrl}/leaveTypes`, leaveType);
  }

  updateLeaveType(id: string, leaveType: LeaveType): Observable<LeaveType> {
    return this.http.put<LeaveType>(`${this.baseUrl}/leaveTypes/${id}`, leaveType);
  }

  deleteLeaveType(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/leaveTypes/${id}`);
  }
}

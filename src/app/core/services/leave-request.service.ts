import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LeaveRequest } from '../interfaces/leave-request.model';

@Injectable({ providedIn: 'root' })
export class LeaveRequestService {
  private baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  getLeaveRequests(): Observable<LeaveRequest[]> {
    return this.http.get<LeaveRequest[]>(`${this.baseUrl}/leaveRequests`);
  }

  getLeaveRequestsByEmployee(employeeId: string): Observable<LeaveRequest[]> {
    return this.http.get<LeaveRequest[]>(`${this.baseUrl}/leaveRequests?employeeId=${employeeId}`);
  }

  getPendingLeaveRequests(): Observable<LeaveRequest[]> {
    return this.http.get<LeaveRequest[]>(`${this.baseUrl}/leaveRequests?status=pending`);
  }

  getLeaveRequestById(id: string): Observable<LeaveRequest> {
    return this.http.get<LeaveRequest>(`${this.baseUrl}/leaveRequests/${id}`);
  }

  addLeaveRequest(request: LeaveRequest): Observable<LeaveRequest> {
    return this.http.post<LeaveRequest>(`${this.baseUrl}/leaveRequests`, request);
  }

  updateLeaveRequest(id: string, request: LeaveRequest): Observable<LeaveRequest> {
    return this.http.put<LeaveRequest>(`${this.baseUrl}/leaveRequests/${id}`, request);
  }

  deleteLeaveRequest(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/leaveRequests/${id}`);
  }
}

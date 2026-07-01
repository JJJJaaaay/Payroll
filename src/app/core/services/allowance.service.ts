import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AllowanceType } from '../interfaces/allowance-type.model';

@Injectable({ providedIn: 'root' })
export class AllowanceService {
  private baseUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}

  getAllowances(): Observable<AllowanceType[]> {
    return this.http.get<AllowanceType[]>(`${this.baseUrl}/allowances`);
  }

  addAllowance(data: AllowanceType): Observable<AllowanceType> {
    return this.http.post<AllowanceType>(`${this.baseUrl}/allowances`, data);
  }

  updateAllowance(id: string, data: AllowanceType): Observable<AllowanceType> {
    return this.http.put<AllowanceType>(`${this.baseUrl}/allowances/${id}`, data);
  }

  deleteAllowance(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/allowances/${id}`);
  }
}

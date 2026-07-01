import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Loan } from '../interfaces/loan.model';

@Injectable({ providedIn: 'root' })
export class LoanService {
  private baseUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}

  getAllLoans(): Observable<Loan[]> {
    return this.http.get<Loan[]>(`${this.baseUrl}/loans`);
  }

  getLoansByEmployee(employeeId: string): Observable<Loan[]> {
    return this.http.get<Loan[]>(`${this.baseUrl}/loans?employeeId=${employeeId}&status=active`);
  }

  addLoan(loan: Loan): Observable<Loan> {
    return this.http.post<Loan>(`${this.baseUrl}/loans`, loan);
  }

  updateLoan(id: string, loan: Loan): Observable<Loan> {
    return this.http.put<Loan>(`${this.baseUrl}/loans/${id}`, loan);
  }

  deleteLoan(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/loans/${id}`);
  }
}

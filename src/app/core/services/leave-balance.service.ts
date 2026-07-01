import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import { LeaveBalance } from '../interfaces/leave-balance.model';
import { LeaveTypeService } from './leave-type.service';

@Injectable({ providedIn: 'root' })
export class LeaveBalanceService {
  private baseUrl = 'http://localhost:3000';

  constructor(
    private http: HttpClient,
    private leaveTypeService: LeaveTypeService,
  ) {}

  getLeaveBalances(): Observable<LeaveBalance[]> {
    return this.http.get<LeaveBalance[]>(`${this.baseUrl}/leaveBalances`);
  }

  getLeaveBalancesByEmployee(employeeId: string): Observable<LeaveBalance[]> {
    return this.http.get<LeaveBalance[]>(`${this.baseUrl}/leaveBalances?employeeId=${employeeId}`);
  }

  addLeaveBalance(balance: LeaveBalance): Observable<LeaveBalance> {
    return this.http.post<LeaveBalance>(`${this.baseUrl}/leaveBalances`, balance);
  }

  updateLeaveBalance(id: string, balance: LeaveBalance): Observable<LeaveBalance> {
    return this.http.put<LeaveBalance>(`${this.baseUrl}/leaveBalances/${id}`, balance);
  }

  deleteLeaveBalance(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/leaveBalances/${id}`);
  }

  refreshYearlyBalances(employeeId: string): Observable<LeaveBalance[]> {
    const currentYear = new Date().getFullYear();
    return this.getLeaveBalancesByEmployee(employeeId).pipe(
      switchMap((balances) => {
        const existingForCurrentYear = balances.filter((b) => b.year === currentYear);
        if (existingForCurrentYear.length > 0) {
          return of(balances);
        }
        const lastYearBalances = balances.filter((b) => b.year === currentYear - 1);
        return this.leaveTypeService.getActiveLeaveTypes().pipe(
          switchMap((types) => {
            const newBalances: LeaveBalance[] = [];
            types.forEach((type) => {
              if (type.id) {
                const lastYearBalance = lastYearBalances.find((b) => b.leaveTypeId === type.id);
                let carryOver = 0;
                if (type.carryOver && lastYearBalance && lastYearBalance.remaining > 0) {
                  carryOver = Math.min(lastYearBalance.remaining, type.maxCarryOver);
                }
                const newBalance: LeaveBalance = {
                  employeeId: employeeId,
                  leaveTypeId: type.id,
                  leaveTypeName: type.name,
                  totalEntitled: type.defaultDays + carryOver,
                  used: 0,
                  remaining: type.defaultDays + carryOver,
                  carryOverFromPrevious: carryOver,
                  year: currentYear,
                };
                newBalances.push(newBalance);
              }
            });
            return forkJoin(newBalances.map((b) => this.addLeaveBalance(b)));
          }),
          switchMap(() => this.getLeaveBalancesByEmployee(employeeId)),
        );
      }),
    );
  }
}

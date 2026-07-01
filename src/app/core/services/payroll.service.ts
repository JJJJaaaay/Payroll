import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { PayrollPeriod } from '../interfaces/payroll-period.model';
import { PayrollItem } from '../interfaces/payroll.model';

@Injectable({ providedIn: 'root' })
export class PayrollService {
  private baseUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}

  getPeriods(): Observable<PayrollPeriod[]> {
    return this.http.get<PayrollPeriod[]>(`${this.baseUrl}/payrollPeriods`);
  }
  addPeriod(period: PayrollPeriod): Observable<PayrollPeriod> {
    return this.http.post<PayrollPeriod>(`${this.baseUrl}/payrollPeriods`, period);
  }
  updatePeriod(id: string, period: PayrollPeriod): Observable<PayrollPeriod> {
    return this.http.put<PayrollPeriod>(`${this.baseUrl}/payrollPeriods/${id}`, period);
  }
  getPayrollItems(periodId: string): Observable<PayrollItem[]> {
    return this.http.get<PayrollItem[]>(`${this.baseUrl}/payrollItems?periodId=${periodId}`);
  }

  // json-server has no /batch route - plain json-server only supports one
  // resource operation per request. addPayrollItems previously POSTed to
  // /payrollItems/batch, which would 404 if it were ever actually called
  // (it wasn't, since computePayroll() never persisted its results).
  // forkJoin fires one real POST per item and waits for all of them.
  addPayrollItems(items: PayrollItem[]): Observable<PayrollItem[]> {
    if (items.length === 0) return of([]);
    const requests = items.map((item) =>
      this.http.post<PayrollItem>(`${this.baseUrl}/payrollItems`, item),
    );
    return forkJoin(requests);
  }

  // Used when re-computing a draft period: deletes previously-computed items
  // for that period first, so re-running Compute doesn't append duplicate
  // rows on top of the old draft.
  deletePayrollItemsByPeriod(periodId: string): Observable<void[]> {
    return this.getPayrollItems(periodId).pipe(
      switchMap((items) => {
        if (items.length === 0) return of([]);
        const deletes = items.map((item) =>
          this.http.delete<void>(`${this.baseUrl}/payrollItems/${item.id}`),
        );
        return forkJoin(deletes);
      }),
    );
  }

  updatePayrollItem(id: string, item: PayrollItem): Observable<PayrollItem> {
    return this.http.put<PayrollItem>(`${this.baseUrl}/payrollItems/${id}`, item);
  }
}

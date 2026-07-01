import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ContributionBracket } from '../interfaces/contribution.model';

@Injectable({ providedIn: 'root' })
export class ContributionService {
  private baseUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}

  getContributions(): Observable<ContributionBracket[]> {
    return this.http.get<ContributionBracket[]>(`${this.baseUrl}/contributions`);
  }

  getContributionsByType(type: string): Observable<ContributionBracket[]> {
    return this.http.get<ContributionBracket[]>(`${this.baseUrl}/contributions?type=${type}`);
  }

  addContribution(contribution: ContributionBracket): Observable<ContributionBracket> {
    return this.http.post<ContributionBracket>(`${this.baseUrl}/contributions`, contribution);
  }

  updateContribution(
    id: string,
    contribution: ContributionBracket,
  ): Observable<ContributionBracket> {
    return this.http.put<ContributionBracket>(`${this.baseUrl}/contributions/${id}`, contribution);
  }

  deleteContribution(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/contributions/${id}`);
  }

  // Finds the bracket whose salary range contains the given monthly salary,
  // for a given type and year. Used by payroll computation to look up the
  // employee's actual SSS/PhilHealth/Pag-IBIG share instead of the previous
  // hardcoded 0. Returns null if no bracket covers the salary (e.g. missing
  // seed data for that year) so the caller can decide how to handle it -
  // never silently computes a wrong number.
  findBracketForSalary(
    brackets: ContributionBracket[],
    type: 'sss' | 'philhealth' | 'pagibig',
    monthlySalary: number,
    year: number,
  ): ContributionBracket | null {
    const matches = brackets.filter(
      (b) => b.type === type && b.year === year && monthlySalary >= b.salaryFrom && monthlySalary <= b.salaryTo,
    );
    if (matches.length === 0) return null;
    // If seed data has overlapping brackets (shouldn't happen, but the
    // contribution-form module doesn't enforce this at the DB level in
    // json-server), prefer the narrowest range as the most specific match.
    return matches.reduce((best, cur) =>
      cur.salaryTo - cur.salaryFrom < best.salaryTo - best.salaryFrom ? cur : best,
    );
  }
}

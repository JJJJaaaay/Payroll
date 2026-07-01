import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TaxBracket } from '../interfaces/tax-bracket.model';

@Injectable({ providedIn: 'root' })
export class TaxService {
  private baseUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}

  getTaxBrackets(): Observable<TaxBracket[]> {
    return this.http.get<TaxBracket[]>(`${this.baseUrl}/taxBrackets`);
  }

  // Computes monthly withholding tax under TRAIN Law's progressive structure.
  // TaxBracket fields are defined annually (annualSalaryFrom/To), so we
  // annualize the monthly taxable income first, find the matching bracket,
  // apply (taxAmount + percentageOver% of the excess over the bracket floor),
  // then convert the result back down to a monthly figure.
  //
  // monthlyTaxableIncome should already exclude SSS/PhilHealth/Pag-IBIG
  // employee shares (those are tax-exempt under TRAIN Law) - the caller
  // (payroll-run.ts) is responsible for passing in income net of those.
  computeMonthlyTax(brackets: TaxBracket[], monthlyTaxableIncome: number, year: number): number {
    if (monthlyTaxableIncome <= 0) return 0;

    const annualTaxableIncome = monthlyTaxableIncome * 12;
    const yearBrackets = brackets.filter((b) => b.year === year);
    if (yearBrackets.length === 0) return 0; // no bracket data seeded for this year - don't fabricate a number

    const bracket = yearBrackets
      .filter((b) => annualTaxableIncome >= b.annualSalaryFrom)
      .sort((a, b) => b.annualSalaryFrom - a.annualSalaryFrom)[0];

    if (!bracket) return 0; // income below the lowest bracket floor (e.g. below the tax-exempt threshold)

    const excess = annualTaxableIncome - bracket.annualSalaryFrom;
    const annualTax = bracket.taxAmount + excess * (bracket.percentageOver / 100);

    return +(annualTax / 12).toFixed(2);
  }
}

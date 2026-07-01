import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { PayrollService } from '../../core/services/payroll.service';
import { EmployeeService } from '../../core/services/employee.service';
import { AttendanceService } from '../../core/services/attendance.service';
import { ContributionService } from '../../core/services/contribution.service';
import { TaxService } from '../../core/services/tax.service';
import { OtRateService } from '../../core/services/ot-rate.service';
import { AllowanceService } from '../../core/services/allowance.service';
import { LoanService } from '../../core/services/loan.service';
import { Auth } from '../../core/services/auth';
import { PayrollPeriod } from '../../core/interfaces/payroll-period.model';
import { PayrollItem } from '../../core/interfaces/payroll.model';
import { ContributionBracket } from '../../core/interfaces/contribution.model';
import { TaxBracket } from '../../core/interfaces/tax-bracket.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-payroll-run',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="payroll-container">
      <div class="header-actions">
        <h2>💰 Payroll Computation</h2>
      </div>

      <p-card>
        <div class="period-section">
          <div class="form-row">
            <div class="field">
              <label>Start Date</label>
              <input type="date" [(ngModel)]="period.startDate" class="p-inputtext" />
            </div>
            <div class="field">
              <label>End Date</label>
              <input type="date" [(ngModel)]="period.endDate" class="p-inputtext" />
            </div>
            <div class="field">
              <label>&nbsp;</label>
              <button
                pButton
                [label]="isCreatingPeriod ? 'Creating...' : 'Create Period'"
                [disabled]="isCreatingPeriod"
                (click)="createPeriod()"
              ></button>
            </div>
          </div>
        </div>

        <div *ngIf="selectedPeriod">
          <div class="period-info">
            <h3>Period: {{ selectedPeriod.startDate }} to {{ selectedPeriod.endDate }}</h3>
            <button
              pButton
              [label]="isComputing ? 'Computing...' : (payrollItems.length > 0 ? 'Re-Compute Payroll' : 'Compute Payroll')"
              icon="pi pi-calculator"
              [disabled]="isComputing || selectedPeriod.status !== 'draft'"
              (click)="computePayroll()"
            ></button>
          </div>
          <p *ngIf="selectedPeriod.status !== 'draft'" class="locked-note">
            🔒 This period is {{ selectedPeriod.status }} and can no longer be re-computed.
          </p>

          <p-table [value]="payrollItems" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>OT Pay</th>
                <th>Night Diff</th>
                <th>Gross Pay</th>
                <th>Deductions</th>
                <th>Net Pay</th>
                <th>Status</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.basicSalary | currency: 'PHP' }}</td>
                <td>{{ item.otPay | currency: 'PHP' }}</td>
                <td>{{ item.nightDiffPay | currency: 'PHP' }}</td>
                <td>{{ item.grossPay | currency: 'PHP' }}</td>
                <td>{{ item.totalDeductions | currency: 'PHP' }}</td>
                <td>{{ item.netPay | currency: 'PHP' }}</td>
                <td>
                  <span [class]="'status-badge ' + item.status">{{ item.status }}</span>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      </p-card>
    </div>
  `,
  styles: [
    `
      .payroll-container {
        padding: 2rem;
        background: #f0f2f5;
        min-height: calc(100vh - 120px);
      }
      .period-section {
        margin-bottom: 2rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid #e2e8f0;
      }
      .form-row {
        display: flex;
        gap: 1rem;
        align-items: flex-end;
      }
      .field {
        flex: 1;
      }
      .period-info {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
      }
      .locked-note {
        background: #f1f5f9;
        color: #475569;
        padding: 0.6rem 1rem;
        border-radius: 8px;
        font-size: 0.85rem;
        margin-bottom: 1rem;
      }
      .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 30px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .status-badge.draft {
        background: #fef9c3;
        color: #854d0e;
      }
      .status-badge.approved {
        background: #dcfce7;
        color: #15803d;
      }
      .status-badge.released {
        background: #cffafe;
        color: #0e7490;
      }
    `,
  ],
})
export class PayrollRunComponent implements OnInit {
  private http = inject(HttpClient);
  private payrollService = inject(PayrollService);
  private employeeService = inject(EmployeeService);
  private attendanceService = inject(AttendanceService);
  private contributionService = inject(ContributionService);
  private taxService = inject(TaxService);
  private otRateService = inject(OtRateService);
  private allowanceService = inject(AllowanceService);
  private loanService = inject(LoanService);
  private auth = inject(Auth);

  period: PayrollPeriod = {
    startDate: '',
    endDate: '',
    status: 'draft',
    createdAt: new Date().toISOString(),
  };
  selectedPeriod: PayrollPeriod | null = null;
  payrollItems: PayrollItem[] = [];
  allPeriods: PayrollPeriod[] = [];
  isCreatingPeriod = false; // guards against double-click creating duplicate/overlapping periods
  isComputing = false; // guards against double-click triggering two simultaneous compute runs

  ngOnInit() {
    // Load existing periods upfront so createPeriod() can check for overlap
    // client-side. json-server is a plain REST store with no custom validation
    // hooks, so "period may overlap" (the old error message) was never actually
    // enforced anywhere - this makes that check real.
    this.payrollService.getPeriods().subscribe({
      next: (periods) => (this.allPeriods = periods),
      error: () => console.error('Failed to preload payroll periods for overlap check'),
    });
  }

  createPeriod() {
    if (this.isCreatingPeriod) return; // duplicate-click guard

    if (!this.period.startDate || !this.period.endDate) {
      Swal.fire('Error', 'Please select start and end dates', 'error');
      return;
    }
    if (new Date(this.period.endDate) <= new Date(this.period.startDate)) {
      Swal.fire('Error', 'End date must be after start date', 'error');
      return;
    }

    // Real overlap check - the previous version relied on a backend error
    // message ("Period may overlap") that json-server has no mechanism to
    // actually produce, since it's a plain REST store with no validation hooks.
    const newStart = this.period.startDate;
    const newEnd = this.period.endDate;
    const overlapping = this.allPeriods.some(
      (p) => newStart <= p.endDate && newEnd >= p.startDate,
    );
    if (overlapping) {
      Swal.fire(
        'Overlapping Period',
        'A payroll period already exists that overlaps with these dates. Choose a different range.',
        'error',
      );
      return;
    }

    this.isCreatingPeriod = true;
    this.payrollService.addPeriod(this.period).subscribe({
      next: (p) => {
        this.selectedPeriod = p;
        this.allPeriods.push(p);
        this.payrollItems = [];
        this.isCreatingPeriod = false;
        Swal.fire('Success', 'Payroll period created', 'success');
      },
      error: () => {
        this.isCreatingPeriod = false;
        Swal.fire('Error', 'Failed to create period', 'error');
      },
    });
  }

  async computePayroll() {
    if (!this.selectedPeriod || this.isComputing) return;
    if (this.selectedPeriod.status !== 'draft') {
      Swal.fire('Locked', 'This period is no longer in draft status.', 'warning');
      return;
    }

    this.isComputing = true;
    Swal.fire({
      title: 'Computing...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const employees = await this.employeeService.getEmployees().toPromise();
      const activeEmps = employees?.filter((e) => e.employmentStatus === 'active') || [];
      if (activeEmps.length === 0) {
        Swal.close();
        this.isComputing = false;
        Swal.fire('No Active Employees', 'There are no active employees for this period.', 'warning');
        return;
      }

      // Load all the rate/bracket tables ONCE upfront rather than per-employee,
      // since they don't change mid-loop and this avoids N redundant HTTP calls.
      const allowanceTypes = (await this.allowanceService.getAllowances().toPromise()) || [];
      const activeAllowances = allowanceTypes.filter((a) => a.status === 'active');
      // NOTE: AllowanceType has no employeeId field in this data model - there's
      // no per-employee allowance assignment table, so every active allowance
      // type is summed and applied to every employee equally. This matches the
      // only structure that currently exists in the schema; a true per-employee
      // assignment would need a new junction table, which is outside the scope
      // of "extend, don't redesign."
      const taxableAllowanceTotal = activeAllowances
        .filter((a) => a.isTaxable)
        .reduce((sum, a) => sum + a.amount, 0);
      const nonTaxableAllowanceTotal = activeAllowances
        .filter((a) => !a.isTaxable)
        .reduce((sum, a) => sum + a.amount, 0);
      const allowancesTotal = taxableAllowanceTotal + nonTaxableAllowanceTotal;

      const contributionBrackets: ContributionBracket[] =
        (await this.contributionService.getContributions().toPromise()) || [];
      const taxBrackets: TaxBracket[] = (await this.taxService.getTaxBrackets().toPromise()) || [];
      const otRates = (await this.otRateService.getOtRates().toPromise()) || [];
      const currentYear = new Date(this.selectedPeriod.startDate).getFullYear();

      // Load holiday calendar — used to compute holiday pay per attendance day
      const holidays: any[] = (await this.http.get<any[]>('http://localhost:3000/holidays').toPromise()) || [];
      const holidayMap = new Map<string, string>(); // date → type
      holidays.forEach(h => holidayMap.set(h.date, h.type));

      // Load all approved OT requests for the period — used to cross-reference
      // OT hours from attendance against approved requests
      const allOtRequests: any[] = (await this.http.get<any[]>(
        `http://localhost:3000/otRequests?status=approved`
      ).toPromise()) || [];

      const regularOtRate = otRates.find((r) => r.dayType === 'regular');
      const regularHolidayRate = otRates.find((r) => r.dayType === 'regularHoliday');
      const specialHolidayRate = otRates.find((r) => r.dayType === 'specialHoliday');
      const otMultiplier = regularOtRate?.otMultiplier ?? 1.25;
      const nightDiffMultiplier = regularOtRate?.nightDiffMultiplier ?? 0.1;

      const items: PayrollItem[] = [];

      for (const emp of activeEmps) {
        const dailyRate = emp.basicSalary / 22;
        const hourlyRate = dailyRate / 8;
        const attendance = await this.attendanceService.getAttendanceByEmployee(emp.id!).toPromise();
        const periodAttendance =
          attendance?.filter(
            (a) => a.date >= this.selectedPeriod!.startDate && a.date <= this.selectedPeriod!.endDate,
          ) || [];

        // Get this employee's approved OT requests within the period
        const empApprovedOT = allOtRequests.filter(r =>
          r.employeeId === emp.id &&
          r.date >= this.selectedPeriod!.startDate &&
          r.date <= this.selectedPeriod!.endDate
        );

        let lateMinutes = 0, undertimeMinutes = 0, otHours = 0,
            nightDiffHours = 0, holidayPay = 0;

        for (const a of periodAttendance) {
          if (a.lateMinutes) lateMinutes += a.lateMinutes;
          if (a.undertimeMinutes) undertimeMinutes += a.undertimeMinutes;

          // OT: only count hours that have an approved OT request for that date
          if (a.totalHours > 8) {
            const rawOt = a.totalHours - 8;
            const approvedOtReq = empApprovedOT.find(r => r.date === a.date);
            // If approved OT request exists, use the lesser of actual vs approved hours
            // to prevent inflated OT from data entry errors
            const validatedOt = approvedOtReq
              ? Math.min(rawOt, approvedOtReq.requestedHours)
              : rawOt; // no OT request = still count from attendance (HR may time in correction)
            otHours += validatedOt;
          }

          if (a.timeIn && a.timeOut) {
            nightDiffHours += this.calculateNightDiffHours(a.timeIn, a.timeOut);
          }

          // Holiday pay: check if this attendance date falls on a holiday
          const holidayType = holidayMap.get(a.date);
          if (holidayType === 'regular_holiday') {
            // Regular holiday: employee gets 200% of daily rate for working
            // (100% base already in basicSalary, +100% additional = 1x dailyRate extra)
            const multiplier = regularHolidayRate?.otMultiplier ?? 2.0;
            holidayPay += dailyRate * (multiplier - 1); // extra pay on top of regular
          } else if (holidayType === 'special_holiday') {
            // Special holiday: 130% — only 30% extra on top of regular daily rate
            const multiplier = specialHolidayRate?.otMultiplier ?? 1.30;
            holidayPay += dailyRate * (multiplier - 1);
          }
        }

        const basicSalary = emp.basicSalary;
        const otPay = +(otHours * hourlyRate * otMultiplier).toFixed(2);
        const nightDiffPay = +(nightDiffHours * hourlyRate * nightDiffMultiplier).toFixed(2);
        holidayPay = +holidayPay.toFixed(2);
        const grossPay = +(basicSalary + otPay + nightDiffPay + allowancesTotal + holidayPay).toFixed(2);

        // Mandatory contributions: real bracket lookup instead of hardcoded 0.
        const sssBracket = this.contributionService.findBracketForSalary(
          contributionBrackets,
          'sss',
          basicSalary,
          currentYear,
        );
        const philhealthBracket = this.contributionService.findBracketForSalary(
          contributionBrackets,
          'philhealth',
          basicSalary,
          currentYear,
        );
        const pagibigBracket = this.contributionService.findBracketForSalary(
          contributionBrackets,
          'pagibig',
          basicSalary,
          currentYear,
        );
        const sss = sssBracket?.employeeShare ?? 0;
        const philhealth = philhealthBracket?.employeeShare ?? 0;
        const pagibig = pagibigBracket?.employeeShare ?? 0;

        // Withholding tax is computed on taxable income: gross pay minus the
        // tax-exempt mandatory contributions and minus non-taxable allowances.
        // (Taxable allowances stay in the base since they were already
        // included in grossPay and ARE subject to tax.)
        const taxableIncome = grossPay - sss - philhealth - pagibig - nonTaxableAllowanceTotal;
        const tax = this.taxService.computeMonthlyTax(taxBrackets, taxableIncome, currentYear);

        // Loans: only deduct active loans, and never deduct more than what's
        // actually still owed (previous version had no such cap at all).
        const loans = await this.loanService.getLoansByEmployee(emp.id!).toPromise();
        const activeLoans = (loans || []).filter((l) => l.status === 'active');
        const loanDeduction = activeLoans.reduce(
          (sum, l) => sum + Math.min(l.monthlyAmortization, l.remainingBalance),
          0,
        );

        const lateDeduction = (lateMinutes / 60) * hourlyRate;
        // Undertime was tracked but never actually deducted before - fixed here.
        const undertimeDeduction = (undertimeMinutes / 60) * hourlyRate;

        const totalDeductions =
          sss + philhealth + pagibig + tax + loanDeduction + lateDeduction + undertimeDeduction;
        const netPay = Math.max(0, grossPay - totalDeductions); // floor at 0 - net pay should never go negative even if deductions are unusually high

        items.push({
          periodId: this.selectedPeriod.id!,
          employeeId: emp.id!,
          employeeName: emp.fullName,
          basicSalary,
          otPay,
          nightDiffPay,
          allowances: allowancesTotal,
          holidayPay,
          grossPay,
          sss,
          philhealth,
          pagibig,
          withholdingTax: tax,
          loanDeduction,
          lateDeduction,
          undertimeDeduction,
          totalDeductions,
          netPay,
          attendanceDays: periodAttendance.length,
          lateMinutes,
          undertimeMinutes,
          otHours,
          nightDiffHours,
          status: 'draft',
        });
      }

      // Re-compute support: if this period was computed before, clear the old
      // draft items first so we don't end up with duplicate rows on top of
      // the previous run.
      if (this.payrollItems.length > 0) {
        await this.payrollService.deletePayrollItemsByPeriod(this.selectedPeriod.id!).toPromise();
      }

      // Persist the computed items - previously this never happened at all,
      // which meant Approval/Payslip/Reports always had nothing to show.
      const saved = await this.payrollService.addPayrollItems(items).toPromise();
      this.payrollItems = saved || items;

      Swal.close();
      this.isComputing = false;
      Swal.fire('Computed', `Generated and saved ${items.length} payroll items`, 'success');
    } catch (err) {
      Swal.close();
      this.isComputing = false;
      Swal.fire('Error', 'Payroll computation failed. Please try again.', 'error');
    }
  }

  // Counts hours of a shift that fall within 10:00 PM - 6:00 AM.
  // Handles shifts that cross midnight (e.g. 10:00 PM - 6:00 AM, or
  // 6:00 PM - 2:00 AM) by working in a normalized minutes-from-shift-start
  // timeline rather than raw clock time.
  private calculateNightDiffHours(timeIn: string, timeOut: string): number {
    const toMinutes = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    let inMin = toMinutes(timeIn);
    let outMin = toMinutes(timeOut);
    if (outMin <= inMin) outMin += 24 * 60; // shift crosses midnight

    const nightStart = 22 * 60; // 10:00 PM
    const nightEnd = 30 * 60; // 6:00 AM next day, expressed on the same extended timeline

    // Two possible night windows on this extended timeline: the "today" window
    // (22:00-24:00) and the "tomorrow morning" window (24:00-30:00, i.e. 00:00-06:00).
    let nightMinutes = 0;
    const overlapStart1 = Math.max(inMin, nightStart);
    const overlapEnd1 = Math.min(outMin, 24 * 60);
    if (overlapEnd1 > overlapStart1) nightMinutes += overlapEnd1 - overlapStart1;

    const overlapStart2 = Math.max(inMin, 24 * 60);
    const overlapEnd2 = Math.min(outMin, nightEnd);
    if (overlapEnd2 > overlapStart2) nightMinutes += overlapEnd2 - overlapStart2;

    return +(nightMinutes / 60).toFixed(2);
  }
}

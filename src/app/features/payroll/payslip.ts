import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { PayrollService } from '../../core/services/payroll.service';
import { EmployeeService } from '../../core/services/employee.service';
import { Auth } from '../../core/services/auth';
import { PayrollPeriod } from '../../core/interfaces/payroll-period.model';
import { PayrollItem } from '../../core/interfaces/payroll.model';
import { Employee } from '../../core/interfaces/employee.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-payslip',
  standalone: true,
  imports: [CommonModule, FormsModule, CardModule, ButtonModule],
  template: `
    <div class="payslip-wrapper">
      <div class="page-header no-print">
        <div>
          <h2 class="page-title">🧾 Payslip</h2>
          <p class="page-subtitle">View and print employee payslips</p>
        </div>
      </div>

      <!-- Selectors - hidden on print -->
      <div class="selectors no-print">
        <p-card>
          <div class="selector-row">
            <div class="field" *ngIf="userRole === 'hr_manager' || userRole === 'hr_staff'">
              <label>Employee</label>
              <select [(ngModel)]="selectedEmployeeId" (change)="loadPayslip()" class="p-inputtext">
                <option value="">-- Select Employee --</option>
                <option *ngFor="let emp of employees" [value]="emp.id">{{ emp.fullName }}</option>
              </select>
            </div>
            <div class="field">
              <label>Pay Period</label>
              <select [(ngModel)]="selectedPeriodId" (change)="loadPayslip()" class="p-inputtext">
                <option value="">-- Select Period --</option>
                <option *ngFor="let p of periods" [value]="p.id">
                  {{ p.startDate }} to {{ p.endDate }} ({{ p.status }})
                </option>
              </select>
            </div>
          </div>
        </p-card>
      </div>

      <!-- No data state -->
      <div class="no-data no-print" *ngIf="!payslipItem && !loading">
        <p-card>
          <div class="empty-state">
            <i class="pi pi-file" style="font-size:3rem; color:#94a3b8"></i>
            <p>Select an employee and pay period to view the payslip.</p>
          </div>
        </p-card>
      </div>

      <!-- Actual printable payslip -->
      <div class="payslip-doc" *ngIf="payslipItem && currentEmployee" id="payslipDoc">
        <div class="payslip-header">
          <div class="company-info">
            <h1>PAYROLL MANAGEMENT SYSTEM</h1>
            <p>Official Payslip — Confidential</p>
          </div>
          <div class="period-badge">
            {{ selectedPeriod?.startDate }} to {{ selectedPeriod?.endDate }}
          </div>
        </div>

        <div class="employee-section">
          <div class="emp-col">
            <div class="emp-row"><span class="lbl">Employee Name:</span><span class="val">{{ currentEmployee.fullName }}</span></div>
            <div class="emp-row"><span class="lbl">Employee ID:</span><span class="val">{{ currentEmployee.employeeId }}</span></div>
            <div class="emp-row"><span class="lbl">Department:</span><span class="val">{{ currentEmployee.department }}</span></div>
          </div>
          <div class="emp-col">
            <div class="emp-row"><span class="lbl">Position:</span><span class="val">{{ currentEmployee.position }}</span></div>
            <div class="emp-row"><span class="lbl">Date Hired:</span><span class="val">{{ currentEmployee.hireDate }}</span></div>
            <div class="emp-row"><span class="lbl">Status:</span><span class="val">{{ currentEmployee.employmentStatus | titlecase }}</span></div>
          </div>
        </div>

        <div class="payslip-body">
          <div class="earnings-col">
            <h3 class="section-title">EARNINGS</h3>
            <div class="line-item">
              <span>Basic Salary</span>
              <span>{{ payslipItem.basicSalary | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.otPay > 0">
              <span>Overtime Pay <small>({{ payslipItem.otHours }}hrs)</small></span>
              <span>{{ payslipItem.otPay | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.nightDiffPay > 0">
              <span>Night Differential <small>({{ payslipItem.nightDiffHours }}hrs)</small></span>
              <span>{{ payslipItem.nightDiffPay | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.holidayPay > 0">
              <span>Holiday Pay</span>
              <span>{{ payslipItem.holidayPay | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.allowances > 0">
              <span>Allowances</span>
              <span>{{ payslipItem.allowances | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item total">
              <span>GROSS PAY</span>
              <span>{{ payslipItem.grossPay | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
          </div>

          <div class="deductions-col">
            <h3 class="section-title">DEDUCTIONS</h3>
            <div class="line-item">
              <span>SSS</span>
              <span>{{ payslipItem.sss | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item">
              <span>PhilHealth</span>
              <span>{{ payslipItem.philhealth | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item">
              <span>Pag-IBIG</span>
              <span>{{ payslipItem.pagibig | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.withholdingTax > 0">
              <span>Withholding Tax</span>
              <span>{{ payslipItem.withholdingTax | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.loanDeduction > 0">
              <span>Loan Deduction</span>
              <span>{{ payslipItem.loanDeduction | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="payslipItem.lateDeduction > 0">
              <span>Late Deduction <small>({{ payslipItem.lateMinutes }}min)</small></span>
              <span>{{ payslipItem.lateDeduction | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item" *ngIf="(payslipItem.undertimeDeduction || 0) > 0">
              <span>Undertime Deduction <small>({{ payslipItem.undertimeMinutes }}min)</small></span>
              <span>{{ payslipItem.undertimeDeduction | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
            <div class="line-item total">
              <span>TOTAL DEDUCTIONS</span>
              <span>{{ payslipItem.totalDeductions | currency:'PHP':'symbol':'1.2-2' }}</span>
            </div>
          </div>
        </div>

        <div class="net-pay-section">
          <span class="net-label">NET PAY</span>
          <span class="net-amount">{{ payslipItem.netPay | currency:'PHP':'symbol':'1.2-2' }}</span>
        </div>

        <div class="attendance-summary">
          <span><strong>Days Worked:</strong> {{ payslipItem.attendanceDays }}</span>
          <span><strong>OT Hours:</strong> {{ payslipItem.otHours || 0 }}</span>
          <span><strong>Late (min):</strong> {{ payslipItem.lateMinutes || 0 }}</span>
          <span><strong>Undertime (min):</strong> {{ payslipItem.undertimeMinutes || 0 }}</span>
        </div>

        <div class="payslip-footer">
          <div class="sig-block">
            <div class="sig-line"></div>
            <p>Prepared by</p>
          </div>
          <div class="sig-block">
            <div class="sig-line"></div>
            <p>Approved by</p>
          </div>
          <div class="sig-block">
            <div class="sig-line"></div>
            <p>Received by (Employee)</p>
          </div>
        </div>
      </div>

      <!-- Print button -->
      <div class="print-actions no-print" *ngIf="payslipItem">
        <button pButton label="Print / Save as PDF" icon="pi pi-print" class="p-button-primary" (click)="printPayslip()"></button>
      </div>
    </div>
  `,
  styles: [`
    .payslip-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .selectors { margin-bottom: 1.5rem; }
    .selector-row { display: flex; gap: 1.5rem; flex-wrap: wrap; }
    .field { flex: 1; min-width: 200px; }
    .field label { display: block; font-weight: 600; margin-bottom: 0.5rem; color: #1e293b; }
    .field select { width: 100%; padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; }
    .empty-state { text-align: center; padding: 2rem; color: #94a3b8; }

    /* Payslip document styles */
    .payslip-doc {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
      max-width: 900px;
      margin: 0 auto 1.5rem;
    }
    .payslip-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #1e293b;
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
    }
    .company-info h1 { margin: 0; font-size: 1.3rem; color: #1e293b; }
    .company-info p { margin: 0; color: #64748b; font-size: 0.85rem; }
    .period-badge {
      background: #1e293b;
      color: white;
      padding: 0.5rem 1rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .employee-section {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      background: #f8fafc;
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
    }
    .emp-row { display: flex; gap: 0.5rem; padding: 0.25rem 0; font-size: 0.9rem; }
    .lbl { color: #64748b; min-width: 120px; }
    .val { font-weight: 600; color: #1e293b; }
    .payslip-body {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      margin-bottom: 1.5rem;
    }
    .section-title {
      background: #1e293b;
      color: white;
      padding: 0.5rem 1rem;
      margin: 0 0 0.75rem;
      border-radius: 6px;
      font-size: 0.85rem;
      letter-spacing: 0.05em;
    }
    .line-item {
      display: flex;
      justify-content: space-between;
      padding: 0.4rem 0.5rem;
      font-size: 0.9rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .line-item.total {
      font-weight: 700;
      background: #f1f5f9;
      border-radius: 6px;
      margin-top: 0.5rem;
      border-bottom: none;
      padding: 0.5rem 0.75rem;
    }
    .line-item small { color: #94a3b8; font-size: 0.75rem; }
    .net-pay-section {
      background: linear-gradient(135deg, #1e293b, #334155);
      color: white;
      padding: 1.25rem 1.5rem;
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .net-label { font-size: 1rem; font-weight: 600; letter-spacing: 0.1em; }
    .net-amount { font-size: 1.8rem; font-weight: 700; }
    .attendance-summary {
      display: flex;
      gap: 2rem;
      padding: 0.75rem 1rem;
      background: #f8fafc;
      border-radius: 8px;
      font-size: 0.85rem;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
    }
    .payslip-footer {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 2rem;
      margin-top: 2rem;
      padding-top: 1rem;
      border-top: 1px solid #e2e8f0;
    }
    .sig-block { text-align: center; }
    .sig-line { border-top: 1px solid #1e293b; margin-bottom: 0.5rem; }
    .sig-block p { margin: 0; font-size: 0.8rem; color: #64748b; }
    .print-actions { display: flex; justify-content: center; margin-top: 1rem; }

    @media print {
      .no-print { display: none !important; }
      .payslip-wrapper { padding: 0; background: white; }
      .payslip-doc { box-shadow: none; border-radius: 0; }
    }

    @media (max-width: 768px) {
      .payslip-body { grid-template-columns: 1fr; }
      .employee-section { grid-template-columns: 1fr; }
      .payslip-footer { grid-template-columns: 1fr; }
      .attendance-summary { gap: 1rem; }
    }
  `]
})
export class PayslipComponent implements OnInit {
  private payrollService = inject(PayrollService);
  private employeeService = inject(EmployeeService);
  private auth = inject(Auth);

  userRole = '';
  employees: Employee[] = [];
  periods: PayrollPeriod[] = [];
  selectedEmployeeId = '';
  selectedPeriodId = '';
  selectedPeriod: PayrollPeriod | null = null;
  payslipItem: PayrollItem | null = null;
  currentEmployee: Employee | null = null;
  loading = false;

  ngOnInit() {
    this.userRole = this.auth.getUserRole();
    this.loadPeriods();

    if (this.userRole === 'hr_manager' || this.userRole === 'hr_staff') {
      this.loadEmployees();
    } else {
      // Employee viewing their own payslip — resolve their employee record by email
      this.employeeService.getEmployees().subscribe({
        next: (emps) => {
          const me = emps.find(e => e.email === this.auth.getUser()?.username);
          if (me) {
            this.selectedEmployeeId = me.id!;
            this.currentEmployee = me;
          }
        }
      });
    }
  }

  loadEmployees() {
    this.employeeService.getEmployees().subscribe({
      next: (emps) => this.employees = emps.filter(e => e.employmentStatus === 'active'),
      error: () => Swal.fire('Error', 'Failed to load employees', 'error')
    });
  }

  loadPeriods() {
    this.payrollService.getPeriods().subscribe({
      next: (periods) => this.periods = periods,
      error: () => Swal.fire('Error', 'Failed to load periods', 'error')
    });
  }

  loadPayslip() {
    if (!this.selectedEmployeeId || !this.selectedPeriodId) {
      this.payslipItem = null;
      return;
    }
    this.loading = true;
    this.selectedPeriod = this.periods.find(p => p.id === this.selectedPeriodId) || null;

    // Load employee record if not already set (HR viewing different employees)
    if (!this.currentEmployee || this.currentEmployee.id !== this.selectedEmployeeId) {
      this.employeeService.getEmployees().subscribe({
        next: (emps) => {
          this.currentEmployee = emps.find(e => e.id === this.selectedEmployeeId) || null;
        }
      });
    }

    this.payrollService.getPayrollItems(this.selectedPeriodId).subscribe({
      next: (items) => {
        this.payslipItem = items.find(i => i.employeeId === this.selectedEmployeeId) || null;
        this.loading = false;
        if (!this.payslipItem) {
          Swal.fire('Not Found', 'No payslip found for this employee and period. Make sure payroll has been computed and approved.', 'info');
        }
      },
      error: () => {
        this.loading = false;
        Swal.fire('Error', 'Failed to load payslip', 'error');
      }
    });
  }

  printPayslip() {
    window.print();
  }
}

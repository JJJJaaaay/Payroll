import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { PayrollService } from '../../core/services/payroll.service';
import { PayrollPeriod } from '../../core/interfaces/payroll-period.model';
import { PayrollItem } from '../../core/interfaces/payroll.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule],
  template: `
    <div class="reports-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">📊 Reports Generation</h2>
          <p class="page-subtitle">Payroll summary & government contribution reports</p>
        </div>
      </div>

      <!-- Period selector -->
      <p-card class="selector-card">
        <div class="selector-row">
          <div class="field">
            <label>Pay Period</label>
            <select [(ngModel)]="selectedPeriodId" (change)="loadReport()" class="p-inputtext">
              <option value="">-- Select Period --</option>
              <option *ngFor="let p of periods" [value]="p.id">
                {{ p.startDate }} to {{ p.endDate }} ({{ p.status }})
              </option>
            </select>
          </div>
          <div class="report-tabs" *ngIf="payrollItems.length > 0">
            <button pButton [class]="activeTab === 'summary' ? 'p-button-primary' : 'p-button-outlined'" label="Payroll Summary" (click)="activeTab='summary'"></button>
            <button pButton [class]="activeTab === 'sss' ? 'p-button-primary' : 'p-button-outlined'" label="SSS Report" (click)="activeTab='sss'"></button>
            <button pButton [class]="activeTab === 'philhealth' ? 'p-button-primary' : 'p-button-outlined'" label="PhilHealth" (click)="activeTab='philhealth'"></button>
            <button pButton [class]="activeTab === 'pagibig' ? 'p-button-primary' : 'p-button-outlined'" label="Pag-IBIG" (click)="activeTab='pagibig'"></button>
            <button pButton [class]="activeTab === 'tax' ? 'p-button-primary' : 'p-button-outlined'" label="BIR/Tax" (click)="activeTab='tax'"></button>
          </div>
        </div>
      </p-card>

      <!-- Empty state -->
      <p-card *ngIf="!selectedPeriodId || payrollItems.length === 0">
        <div class="empty-state">
          <i class="pi pi-chart-bar" style="font-size:3rem;color:#94a3b8"></i>
          <p>Select a pay period to generate reports. Make sure payroll has been computed first.</p>
        </div>
      </p-card>

      <!-- Payroll Summary -->
      <div *ngIf="activeTab === 'summary' && payrollItems.length > 0">
        <p-card>
          <div class="report-header">
            <h3>Payroll Summary — {{ selectedPeriod?.startDate }} to {{ selectedPeriod?.endDate }}</h3>
            <button pButton label="Export CSV" icon="pi pi-download" class="p-button-success" (click)="exportCSV('summary')"></button>
          </div>
          <!-- Summary stats -->
          <div class="stats-row">
            <div class="stat-box"><div class="stat-val">{{ payrollItems.length }}</div><div class="stat-lbl">Employees</div></div>
            <div class="stat-box"><div class="stat-val">{{ totalGross | currency:'PHP':'symbol':'1.0-0' }}</div><div class="stat-lbl">Total Gross</div></div>
            <div class="stat-box"><div class="stat-val">{{ totalDeductions | currency:'PHP':'symbol':'1.0-0' }}</div><div class="stat-lbl">Total Deductions</div></div>
            <div class="stat-box highlight"><div class="stat-val">{{ totalNet | currency:'PHP':'symbol':'1.0-0' }}</div><div class="stat-lbl">Total Net Pay</div></div>
          </div>
          <p-table [value]="payrollItems" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>OT Pay</th>
                <th>Allowances</th>
                <th>Gross Pay</th>
                <th>Total Deductions</th>
                <th>Net Pay</th>
                <th>Status</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.basicSalary | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.otPay | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.allowances | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong>{{ item.grossPay | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td>{{ item.totalDeductions | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong class="net-val">{{ item.netPay | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><span [class]="'badge ' + item.status">{{ item.status }}</span></td>
              </tr>
            </ng-template>
            <ng-template pTemplate="footer">
              <tr class="footer-row">
                <td><strong>TOTAL</strong></td>
                <td>{{ totalBasic | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ totalOT | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ totalAllowances | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong>{{ totalGross | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td>{{ totalDeductions | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong class="net-val">{{ totalNet | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td></td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>

      <!-- SSS Report -->
      <div *ngIf="activeTab === 'sss' && payrollItems.length > 0">
        <p-card>
          <div class="report-header">
            <h3>SSS Contribution Report — {{ selectedPeriod?.startDate }} to {{ selectedPeriod?.endDate }}</h3>
            <button pButton label="Export CSV" icon="pi pi-download" class="p-button-success" (click)="exportCSV('sss')"></button>
          </div>
          <p-table [value]="payrollItems" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>Employee Share (EE)</th>
                <th>Employer Share (ER)</th>
                <th>Total Contribution</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.basicSalary | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.sss | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.sss * 2 | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong>{{ item.sss * 3 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
            <ng-template pTemplate="footer">
              <tr class="footer-row">
                <td><strong>TOTAL</strong></td>
                <td></td>
                <td><strong>{{ totalSSS | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><strong>{{ totalSSS * 2 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><strong>{{ totalSSS * 3 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>

      <!-- PhilHealth Report -->
      <div *ngIf="activeTab === 'philhealth' && payrollItems.length > 0">
        <p-card>
          <div class="report-header">
            <h3>PhilHealth Contribution Report — {{ selectedPeriod?.startDate }} to {{ selectedPeriod?.endDate }}</h3>
            <button pButton label="Export CSV" icon="pi pi-download" class="p-button-success" (click)="exportCSV('philhealth')"></button>
          </div>
          <p-table [value]="payrollItems" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>Employee Share</th>
                <th>Employer Share</th>
                <th>Total</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.basicSalary | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.philhealth | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.philhealth | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong>{{ item.philhealth * 2 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
            <ng-template pTemplate="footer">
              <tr class="footer-row">
                <td><strong>TOTAL</strong></td>
                <td></td>
                <td><strong>{{ totalPhilHealth | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><strong>{{ totalPhilHealth | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><strong>{{ totalPhilHealth * 2 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>

      <!-- Pag-IBIG Report -->
      <div *ngIf="activeTab === 'pagibig' && payrollItems.length > 0">
        <p-card>
          <div class="report-header">
            <h3>Pag-IBIG Contribution Report — {{ selectedPeriod?.startDate }} to {{ selectedPeriod?.endDate }}</h3>
            <button pButton label="Export CSV" icon="pi pi-download" class="p-button-success" (click)="exportCSV('pagibig')"></button>
          </div>
          <p-table [value]="payrollItems" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>Employee Share</th>
                <th>Employer Share</th>
                <th>Total</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.basicSalary | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.pagibig | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.pagibig | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong>{{ item.pagibig * 2 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
            <ng-template pTemplate="footer">
              <tr class="footer-row">
                <td><strong>TOTAL</strong></td>
                <td></td>
                <td><strong>{{ totalPagIbig | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><strong>{{ totalPagIbig | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
                <td><strong>{{ totalPagIbig * 2 | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>

      <!-- BIR / Tax Report -->
      <div *ngIf="activeTab === 'tax' && payrollItems.length > 0">
        <p-card>
          <div class="report-header">
            <h3>BIR Withholding Tax Report — {{ selectedPeriod?.startDate }} to {{ selectedPeriod?.endDate }}</h3>
            <button pButton label="Export CSV" icon="pi pi-download" class="p-button-success" (click)="exportCSV('tax')"></button>
          </div>
          <p-table [value]="payrollItems" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Gross Pay</th>
                <th>SSS</th>
                <th>PhilHealth</th>
                <th>Pag-IBIG</th>
                <th>Taxable Income</th>
                <th>Withholding Tax</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.grossPay | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.sss | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.philhealth | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ item.pagibig | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td>{{ (item.grossPay - item.sss - item.philhealth - item.pagibig) | currency:'PHP':'symbol':'1.2-2' }}</td>
                <td><strong>{{ item.withholdingTax | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
            <ng-template pTemplate="footer">
              <tr class="footer-row">
                <td><strong>TOTAL</strong></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td><strong>{{ totalTax | currency:'PHP':'symbol':'1.2-2' }}</strong></td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>
    </div>
  `,
  styles: [`
    .reports-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .selector-card { margin-bottom: 1.5rem; }
    .selector-row { display: flex; gap: 1.5rem; align-items: flex-end; flex-wrap: wrap; }
    .field { min-width: 250px; }
    .field label { display: block; font-weight: 600; margin-bottom: 0.5rem; color: #1e293b; }
    .field select { width: 100%; padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; }
    .report-tabs { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .empty-state { text-align: center; padding: 2rem; color: #94a3b8; }
    .report-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem; }
    .report-header h3 { margin: 0; color: #1e293b; }
    .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .stat-box { background: #f8fafc; border-radius: 10px; padding: 1rem; text-align: center; border: 1px solid #e2e8f0; }
    .stat-box.highlight { background: #1e293b; color: white; }
    .stat-val { font-size: 1.3rem; font-weight: 700; }
    .stat-lbl { font-size: 0.8rem; color: #64748b; margin-top: 0.25rem; }
    .stat-box.highlight .stat-lbl { color: #94a3b8; }
    .net-val { color: #16a34a; }
    .badge { padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
    .badge.approved { background: #dcfce7; color: #16a34a; }
    .badge.draft { background: #fef9c3; color: #ca8a04; }
    .badge.rejected { background: #fee2e2; color: #dc2626; }
    .footer-row td { background: #f1f5f9; font-weight: 600; }
    @media (max-width: 768px) {
      .selector-row { flex-direction: column; }
      .report-tabs { flex-direction: column; }
    }
  `]
})
export class ReportsComponent implements OnInit {
  private payrollService = inject(PayrollService);

  periods: PayrollPeriod[] = [];
  payrollItems: PayrollItem[] = [];
  selectedPeriodId = '';
  selectedPeriod: PayrollPeriod | null = null;
  activeTab = 'summary';

  // Computed totals
  totalBasic = 0; totalOT = 0; totalAllowances = 0;
  totalGross = 0; totalDeductions = 0; totalNet = 0;
  totalSSS = 0; totalPhilHealth = 0; totalPagIbig = 0; totalTax = 0;

  ngOnInit() {
    this.payrollService.getPeriods().subscribe({
      next: (p) => this.periods = p,
      error: () => Swal.fire('Error', 'Failed to load periods', 'error')
    });
  }

  loadReport() {
    if (!this.selectedPeriodId) { this.payrollItems = []; return; }
    this.selectedPeriod = this.periods.find(p => p.id === this.selectedPeriodId) || null;
    this.payrollService.getPayrollItems(this.selectedPeriodId).subscribe({
      next: (items) => {
        this.payrollItems = items;
        this.computeTotals();
      },
      error: () => Swal.fire('Error', 'Failed to load payroll data', 'error')
    });
  }

  computeTotals() {
    this.totalBasic = this.sum('basicSalary');
    this.totalOT = this.sum('otPay');
    this.totalAllowances = this.sum('allowances');
    this.totalGross = this.sum('grossPay');
    this.totalDeductions = this.sum('totalDeductions');
    this.totalNet = this.sum('netPay');
    this.totalSSS = this.sum('sss');
    this.totalPhilHealth = this.sum('philhealth');
    this.totalPagIbig = this.sum('pagibig');
    this.totalTax = this.sum('withholdingTax');
  }

  private sum(field: keyof PayrollItem): number {
    return this.payrollItems.reduce((s, i) => s + ((i[field] as number) || 0), 0);
  }

  exportCSV(type: string) {
    let headers: string[] = [];
    let rows: string[][] = [];

    if (type === 'summary') {
      headers = ['Employee', 'Basic Salary', 'OT Pay', 'Allowances', 'Gross Pay', 'Total Deductions', 'Net Pay', 'Status'];
      rows = this.payrollItems.map(i => [i.employeeName, String(i.basicSalary), String(i.otPay), String(i.allowances), String(i.grossPay), String(i.totalDeductions), String(i.netPay), i.status]);
    } else if (type === 'sss') {
      headers = ['Employee', 'Basic Salary', 'EE Share', 'ER Share', 'Total'];
      rows = this.payrollItems.map(i => [i.employeeName, String(i.basicSalary), String(i.sss), String(i.sss * 2), String(i.sss * 3)]);
    } else if (type === 'philhealth') {
      headers = ['Employee', 'Basic Salary', 'EE Share', 'ER Share', 'Total'];
      rows = this.payrollItems.map(i => [i.employeeName, String(i.basicSalary), String(i.philhealth), String(i.philhealth), String(i.philhealth * 2)]);
    } else if (type === 'pagibig') {
      headers = ['Employee', 'Basic Salary', 'EE Share', 'ER Share', 'Total'];
      rows = this.payrollItems.map(i => [i.employeeName, String(i.basicSalary), String(i.pagibig), String(i.pagibig), String(i.pagibig * 2)]);
    } else if (type === 'tax') {
      headers = ['Employee', 'Gross Pay', 'SSS', 'PhilHealth', 'Pag-IBIG', 'Taxable Income', 'Withholding Tax'];
      rows = this.payrollItems.map(i => [i.employeeName, String(i.grossPay), String(i.sss), String(i.philhealth), String(i.pagibig), String(i.grossPay - i.sss - i.philhealth - i.pagibig), String(i.withholdingTax)]);
    }

    const period = `${this.selectedPeriod?.startDate}_${this.selectedPeriod?.endDate}`;
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_report_${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

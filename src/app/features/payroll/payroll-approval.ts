import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { PayrollService } from '../../core/services/payroll.service';
import { Auth } from '../../core/services/auth';
import { PayrollPeriod } from '../../core/interfaces/payroll-period.model';
import { PayrollItem } from '../../core/interfaces/payroll.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-payroll-approval',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="approval-container">
      <div class="header-actions">
        <h2>✅ Payroll Approval</h2>
      </div>

      <p-card>
        <div class="period-selector">
          <label>Select Pay Period</label>
          <select [(ngModel)]="selectedPeriodId" (change)="loadPayrollItems()" class="p-inputtext">
            <option [value]="">-- Select Period --</option>
            <option *ngFor="let p of periods" [value]="p.id">
              {{ p.startDate }} to {{ p.endDate }}
            </option>
          </select>
        </div>

        <div *ngIf="payrollItems.length > 0">
          <p-table [value]="payrollItems" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>Employee</th>
                <th>Basic Salary</th>
                <th>Gross Pay</th>
                <th>Deductions</th>
                <th>Net Pay</th>
                <th>Status</th>
                <th *ngIf="canApprove">Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-item>
              <tr>
                <td>{{ item.employeeName }}</td>
                <td>{{ item.basicSalary | currency: 'PHP' }}</td>
                <td>{{ item.grossPay | currency: 'PHP' }}</td>
                <td>{{ item.totalDeductions | currency: 'PHP' }}</td>
                <td>{{ item.netPay | currency: 'PHP' }}</td>
                <td>
                  <span [class]="'status-badge ' + item.status">{{ item.status }}</span>
                </td>
                <td *ngIf="canApprove">
                  <button
                    pButton
                    icon="pi pi-check"
                    class="p-button-success p-button-text"
                    (click)="approveItem(item)"
                    *ngIf="item.status === 'draft'"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-times"
                    class="p-button-danger p-button-text"
                    (click)="rejectItem(item)"
                    *ngIf="item.status === 'draft'"
                  ></button>
                </td>
              </tr>
            </ng-template>
          </p-table>

          <div class="approval-actions" *ngIf="canApprove && pendingCount > 0">
            <button
              pButton
              label="Approve All"
              icon="pi pi-check-circle"
              class="p-button-success"
              (click)="approveAll()"
            ></button>
            <button
              pButton
              label="Reject All"
              icon="pi pi-times-circle"
              class="p-button-danger"
              (click)="rejectAll()"
            ></button>
          </div>

          <div class="release-section" *ngIf="canRelease && allApproved">
            <button
              pButton
              label="Release Payroll"
              icon="pi pi-dollar"
              class="p-button-primary"
              (click)="releasePayroll()"
            ></button>
          </div>
        </div>
      </p-card>
    </div>
  `,
  styles: [
    `
      .approval-container {
        padding: 2rem;
        background: #f0f2f5;
        min-height: calc(100vh - 120px);
      }
      .header-actions {
        margin-bottom: 1.5rem;
      }
      .period-selector {
        margin-bottom: 1.5rem;
      }
      .period-selector label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 600;
      }
      .period-selector select {
        width: 300px;
        padding: 0.5rem;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
      }
      .approval-actions {
        margin-top: 1.5rem;
        display: flex;
        gap: 1rem;
        justify-content: flex-end;
      }
      .release-section {
        margin-top: 1.5rem;
        text-align: center;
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
      .status-badge.rejected {
        background: #fee2e2;
        color: #b91c1c;
      }
      .status-badge.released {
        background: #cffafe;
        color: #0e7490;
      }
    `,
  ],
})
export class PayrollApprovalComponent implements OnInit {
  private payrollService = inject(PayrollService);
  private auth = inject(Auth);

  periods: PayrollPeriod[] = [];
  selectedPeriodId: string = '';
  payrollItems: PayrollItem[] = [];
  userRole: string = '';

  get canApprove(): boolean {
    return this.userRole === 'hr_manager';
  }

  get canRelease(): boolean {
    return this.userRole === 'hr_manager';
  }

  get allApproved(): boolean {
    return (
      this.payrollItems.length > 0 && this.payrollItems.every((item) => item.status === 'approved')
    );
  }

  get pendingCount(): number {
    return this.payrollItems.filter((item) => item.status === 'draft').length;
  }

  ngOnInit() {
    this.userRole = this.auth.getUserRole();
    this.loadPeriods();
  }

  loadPeriods() {
    this.payrollService.getPeriods().subscribe({
      next: (data) => (this.periods = data),
      error: () => Swal.fire('Error', 'Failed to load periods', 'error'),
    });
  }

  loadPayrollItems() {
    if (!this.selectedPeriodId) return;
    this.payrollService.getPayrollItems(this.selectedPeriodId).subscribe({
      next: (data) => (this.payrollItems = data),
      error: () => Swal.fire('Error', 'Failed to load payroll items', 'error'),
    });
  }

  approveItem(item: PayrollItem) {
    item.status = 'approved';
    item.approvedBy = this.auth.getUserFullName();
    item.approvedAt = new Date().toISOString();
    this.payrollService.updatePayrollItem(item.id!, item).subscribe({
      next: () => {
        Swal.fire('Approved', `${item.employeeName} payroll approved`, 'success');
        this.loadPayrollItems();
      },
      error: () => Swal.fire('Error', 'Failed to approve', 'error'),
    });
  }

  rejectItem(item: PayrollItem) {
    item.status = 'rejected';
    this.payrollService.updatePayrollItem(item.id!, item).subscribe({
      next: () => {
        Swal.fire('Rejected', `${item.employeeName} payroll rejected`, 'success');
        this.loadPayrollItems();
      },
      error: () => Swal.fire('Error', 'Failed to reject', 'error'),
    });
  }

  approveAll() {
    const pending = this.payrollItems.filter((i) => i.status === 'draft');
    if (pending.length === 0) {
      Swal.fire('No pending', 'All items are already processed', 'info');
      return;
    }
    Swal.fire({
      title: 'Approve all?',
      text: `Approve ${pending.length} payroll items?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, approve all',
    }).then((result) => {
      if (result.isConfirmed) {
        pending.forEach((item) => {
          item.status = 'approved';
          item.approvedBy = this.auth.getUserFullName();
          item.approvedAt = new Date().toISOString();
          this.payrollService.updatePayrollItem(item.id!, item).subscribe();
        });
        Swal.fire('Approved', 'All pending items have been approved', 'success');
        this.loadPayrollItems();
      }
    });
  }

  rejectAll() {
    const pending = this.payrollItems.filter((i) => i.status === 'draft');
    if (pending.length === 0) {
      Swal.fire('No pending', 'All items are already processed', 'info');
      return;
    }
    Swal.fire({
      title: 'Reject all?',
      text: `Reject ${pending.length} payroll items?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, reject all',
    }).then((result) => {
      if (result.isConfirmed) {
        pending.forEach((item) => {
          item.status = 'rejected';
          this.payrollService.updatePayrollItem(item.id!, item).subscribe();
        });
        Swal.fire('Rejected', 'All pending items have been rejected', 'success');
        this.loadPayrollItems();
      }
    });
  }

  releasePayroll() {
    const period = this.periods.find((p) => p.id === this.selectedPeriodId);
    if (!period) return;
    Swal.fire({
      title: 'Release Payroll',
      text: `Release payroll for period ${period.startDate} to ${period.endDate}? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      confirmButtonText: 'Yes, release',
    }).then((result) => {
      if (result.isConfirmed) {
        period.status = 'locked';
        period.releasedAt = new Date().toISOString();
        this.payrollService.updatePeriod(period.id!, period).subscribe({
          next: () => {
            Swal.fire('Released', 'Payroll has been released and locked', 'success');
            this.loadPeriods();
          },
          error: () => Swal.fire('Error', 'Failed to release payroll', 'error'),
        });
      }
    });
  }
}

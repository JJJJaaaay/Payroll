import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { LeaveTypeService } from '../../core/services/leave-type.service';
import { LeaveRequestService } from '../../core/services/leave-request.service';
import { LeaveBalanceService } from '../../core/services/leave-balance.service';
import { EmployeeService } from '../../core/services/employee.service';
import { Auth } from '../../core/services/auth';
import { LeaveType } from '../../core/interfaces/leave-type.model';
import { LeaveRequest } from '../../core/interfaces/leave-request.model';
import { LeaveBalance } from '../../core/interfaces/leave-balance.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-leave-request',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, CardModule, InputTextModule],
  template: `
    <div class="leave-container">
      <div class="header-actions">
        <h2>📅 My Leave Requests</h2>
        <button
          pButton
          label="New Leave Request"
          icon="pi pi-plus"
          class="p-button-success"
          (click)="openRequestModal()"
        ></button>
      </div>

      <p-card header="My Leave Balances" class="balance-card">
        <div class="balance-grid">
          <div *ngFor="let bal of balances" class="balance-item">
            <strong>{{ bal.leaveTypeName }}</strong>
            <span>Available: {{ bal.remaining }} days</span>
            <span>Used: {{ bal.used }} days</span>
            <span *ngIf="bal.carryOverFromPrevious > 0"
              >Carry over: {{ bal.carryOverFromPrevious }}</span
            >
          </div>
        </div>
      </p-card>

      <div class="modal-overlay" *ngIf="showRequestForm">
        <div class="modal-content">
          <div class="modal-header">
            <h3>New Leave Request</h3>
            <button class="modal-close" (click)="closeModal()">×</button>
          </div>
          <form #reqForm="ngForm" (ngSubmit)="submitRequest()">
            <div class="field">
              <label>Leave Type <span class="required">*</span></label>
              <select
                [(ngModel)]="newRequest.leaveTypeId"
                name="leaveTypeId"
                required
                (change)="onLeaveTypeChange()"
                class="p-inputtext custom-select"
              >
                <option value="" disabled selected>Select leave type</option>
                <option *ngFor="let type of leaveTypes" [value]="type.id">{{ type.name }}</option>
              </select>
            </div>
            <div class="form-row">
              <div class="field">
                <label>Start Date <span class="required">*</span></label>
                <input
                  type="date"
                  [(ngModel)]="newRequest.startDate"
                  name="startDate"
                  required
                  (change)="validateDates()"
                  class="p-inputtext custom-select"
                  [min]="minDate"
                />
              </div>
              <div class="field">
                <label>End Date <span class="required">*</span></label>
                <input
                  type="date"
                  [(ngModel)]="newRequest.endDate"
                  name="endDate"
                  required
                  (change)="validateDates()"
                  class="p-inputtext custom-select"
                  [min]="newRequest.startDate || minDate"
                />
              </div>
            </div>
            <div class="field">
              <label>Number of Days</label>
              <input
                type="number"
                [(ngModel)]="newRequest.days"
                name="days"
                readonly
                disabled
                class="p-inputtext custom-select"
              />
            </div>
            <div class="field">
              <label>Reason <span class="required">*</span></label>
              <textarea
                rows="3"
                [(ngModel)]="newRequest.reason"
                name="reason"
                required
                class="p-inputtext"
                style="width:100%; padding:0.75rem; border-radius:12px; border:1px solid #cbd5e1;"
              ></textarea>
            </div>
            <div class="form-buttons">
              <button
                pButton
                label="Cancel"
                type="button"
                class="p-button-secondary"
                (click)="closeModal()"
              ></button>
              <button
                pButton
                [label]="isSubmitting ? 'Submitting...' : 'Submit'"
                [icon]="isSubmitting ? 'pi pi-spin pi-spinner' : ''"
                type="submit"
                class="p-button-primary"
                [disabled]="!isFormValid || isSubmitting"
              ></button>
            </div>
          </form>
        </div>
      </div>

      <p-card header="Leave History">
        <p-table [value]="leaveHistory" [paginator]="true" [rows]="10">
          <ng-template pTemplate="header">
            <tr>
              <th>Leave Type</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Status</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-req>
            <tr>
              <td>{{ req.leaveTypeName }}</td>
              <td>{{ req.startDate }}</td>
              <td>{{ req.endDate }}</td>
              <td>{{ req.days }}</td>
              <td>{{ req.reason }}</td>
              <td>
                <span [class]="'status-badge ' + req.status">{{ req.status | titlecase }}</span>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </p-card>
    </div>
  `,
  styles: [
    `
      .leave-container {
        padding: 2rem;
        background: #f0f2f5;
        min-height: calc(100vh - 120px);
      }
      .header-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
      }
      .balance-card {
        margin-bottom: 1.5rem;
      }
      .balance-grid {
        display: flex;
        gap: 1.5rem;
        flex-wrap: wrap;
      }
      .balance-item {
        background: white;
        padding: 1rem 1.5rem;
        border-radius: 16px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
        min-width: 160px;
        border-left: 4px solid #667eea;
      }
      .balance-item strong {
        display: block;
        font-size: 1.1rem;
        margin-bottom: 0.5rem;
        color: #1e293b;
      }
      .balance-item span {
        display: block;
        font-size: 0.85rem;
        color: #475569;
      }
      .modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        backdrop-filter: blur(4px);
      }
      .modal-content {
        background: white;
        border-radius: 24px;
        width: 550px;
        max-width: 90%;
        box-shadow: 0 20px 35px rgba(0, 0, 0, 0.2);
        animation: fadeIn 0.2s ease;
      }
      .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1.2rem 1.5rem;
        border-bottom: 1px solid #e2e8f0;
      }
      .modal-header h3 {
        margin: 0;
        font-size: 1.3rem;
        font-weight: 600;
        color: #1e293b;
      }
      .modal-close {
        background: none;
        border: none;
        font-size: 1.8rem;
        cursor: pointer;
        color: #94a3b8;
        transition: color 0.2s;
      }
      .modal-close:hover {
        color: #ef4444;
      }
      form {
        padding: 1.5rem;
      }
      .form-row {
        display: flex;
        gap: 1rem;
        margin-bottom: 0;
      }
      .form-row .field {
        flex: 1;
      }
      .field {
        margin-bottom: 1.2rem;
      }
      label {
        font-weight: 600;
        color: #1e293b;
        display: block;
        margin-bottom: 0.4rem;
        font-size: 0.85rem;
      }
      .required {
        color: #ef4444;
        margin-left: 2px;
      }
      .custom-select {
        width: 100%;
        padding: 0.7rem;
        border-radius: 12px;
        border: 1px solid #cbd5e1;
        background: white;
        font-size: 0.9rem;
        transition: all 0.2s;
      }
      .custom-select:focus {
        outline: none;
        border-color: #667eea;
        box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
      }
      textarea {
        font-family: inherit;
        resize: vertical;
      }
      .form-buttons {
        display: flex;
        justify-content: flex-end;
        gap: 1rem;
        margin-top: 1.5rem;
      }
      button[type='submit']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 30px;
        font-size: 0.75rem;
        font-weight: 600;
        display: inline-block;
      }
      .status-badge.pending {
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
      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: scale(0.95);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
    `,
  ],
})
export class LeaveRequestComponent implements OnInit {
  private leaveTypeService = inject(LeaveTypeService);
  private leaveRequestService = inject(LeaveRequestService);
  private leaveBalanceService = inject(LeaveBalanceService);
  private employeeService = inject(EmployeeService);
  private auth = inject(Auth);

  leaveTypes: LeaveType[] = [];
  balances: LeaveBalance[] = [];
  leaveHistory: LeaveRequest[] = [];
  currentEmployee: any = null;
  showRequestForm = false;
  minDate: string = '';
  isFormValid = false;
  isSubmitting = false; // guards against double-click submitting two requests before balance reflects the first

  newRequest: any = {
    leaveTypeId: '',
    startDate: '',
    endDate: '',
    days: 0,
    reason: '',
  };

  ngOnInit() {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
    this.loadCurrentEmployee();
  }

  loadCurrentEmployee() {
    const user = this.auth.getUser();
    this.employeeService.getEmployees().subscribe({
      next: (employees) => {
        this.currentEmployee = employees.find((emp) => emp.email === user.username);
        if (this.currentEmployee) {
          this.loadLeaveTypes();
          this.refreshBalances();
          this.loadHistory();
        } else {
          Swal.fire('Error', 'Employee record not found', 'error');
        }
      },
      error: () => Swal.fire('Error', 'Failed to load employee', 'error'),
    });
  }

  refreshBalances() {
    this.leaveBalanceService.refreshYearlyBalances(this.currentEmployee.id).subscribe({
      next: (balances) => (this.balances = balances),
      error: () => console.error('Failed to refresh balances'),
    });
  }

  loadLeaveTypes() {
    this.leaveTypeService.getActiveLeaveTypes().subscribe({
      next: (data) => (this.leaveTypes = data),
      error: () => Swal.fire('Error', 'Failed to load leave types', 'error'),
    });
  }

  loadHistory() {
    this.leaveRequestService.getLeaveRequestsByEmployee(this.currentEmployee.id).subscribe({
      next: (data) => (this.leaveHistory = data),
      error: () => Swal.fire('Error', 'Failed to load history', 'error'),
    });
  }

  openRequestModal() {
    this.newRequest = { leaveTypeId: '', startDate: '', endDate: '', days: 0, reason: '' };
    this.isFormValid = false;
    this.showRequestForm = true;
  }

  closeModal() {
    this.showRequestForm = false;
  }

  onLeaveTypeChange() {
    this.validateDates();
  }

  validateDates() {
    if (!this.newRequest.startDate || !this.newRequest.endDate) {
      this.newRequest.days = 0;
      this.isFormValid = false;
      return;
    }
    const start = new Date(this.newRequest.startDate);
    const end = new Date(this.newRequest.endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      Swal.fire('Invalid Date', 'Start date cannot be in the past.', 'warning');
      this.newRequest.startDate = '';
      this.newRequest.endDate = '';
      this.newRequest.days = 0;
      this.isFormValid = false;
      return;
    }
    if (end < start) {
      Swal.fire('Invalid Date', 'End date must be after or equal to start date.', 'warning');
      this.newRequest.endDate = '';
      this.newRequest.days = 0;
      this.isFormValid = false;
      return;
    }
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    this.newRequest.days = diffDays;
    const selectedType = this.leaveTypes.find((t) => t.id === this.newRequest.leaveTypeId);
    if (selectedType) {
      const balance = this.balances.find((b) => b.leaveTypeId === this.newRequest.leaveTypeId);
      if (!balance || balance.remaining < this.newRequest.days) {
        Swal.fire(
          'Insufficient Balance',
          `You only have ${balance?.remaining || 0} days left for ${selectedType.name}.`,
          'error',
        );
        this.isFormValid = false;
        return;
      }
    }
    this.isFormValid = true;
  }

  async submitRequest() {
    if (this.isSubmitting) return; // duplicate-click guard

    if (
      !this.newRequest.leaveTypeId ||
      !this.newRequest.startDate ||
      !this.newRequest.endDate ||
      !this.newRequest.reason
    ) {
      Swal.fire('Incomplete', 'Please fill all fields', 'warning');
      return;
    }

    this.isSubmitting = true;

    const startDate = this.newRequest.startDate;
    const endDate = this.newRequest.endDate;

    // Check for overlapping leave requests
    const existingRequests = await this.leaveRequestService
      .getLeaveRequestsByEmployee(this.currentEmployee.id)
      .toPromise();
    const overlapping = existingRequests?.filter((req) => {
      if (req.status !== 'pending' && req.status !== 'approved') return false;
      const reqStart = req.startDate;
      const reqEnd = req.endDate;
      // Overlap condition: new start <= existing end AND new end >= existing start
      return startDate <= reqEnd && endDate >= reqStart;
    });

    if (overlapping && overlapping.length > 0) {
      this.isSubmitting = false;
      Swal.fire(
        'Conflict',
        'You already have a pending or approved leave request that overlaps with these dates.',
        'error',
      );
      return;
    }

    const selectedType = this.leaveTypes.find((t) => t.id === this.newRequest.leaveTypeId);
    const balance = this.balances.find((b) => b.leaveTypeId === this.newRequest.leaveTypeId);
    if (!balance || balance.remaining < this.newRequest.days) {
      this.isSubmitting = false;
      Swal.fire(
        'Insufficient Balance',
        `You only have ${balance?.remaining || 0} days left.`,
        'error',
      );
      return;
    }

    const request: LeaveRequest = {
      employeeId: this.currentEmployee.id,
      employeeName: this.currentEmployee.fullName,
      leaveTypeId: this.newRequest.leaveTypeId,
      leaveTypeName: selectedType!.name,
      startDate: startDate,
      endDate: endDate,
      days: this.newRequest.days,
      reason: this.newRequest.reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.leaveRequestService.addLeaveRequest(request).subscribe({
      next: () => {
        this.isSubmitting = false;
        Swal.fire('Submitted', 'Leave request submitted for approval', 'success');
        this.closeModal();
        this.loadHistory();
      },
      error: () => {
        this.isSubmitting = false;
        Swal.fire('Error', 'Failed to submit request', 'error');
      },
    });
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { HttpClient } from '@angular/common/http';
import { Auth } from '../../core/services/auth';
import { EmployeeService } from '../../core/services/employee.service';
import { AttendanceService } from '../../core/services/attendance.service';
import { Employee } from '../../core/interfaces/employee.model';
import Swal from 'sweetalert2';

interface CorrectionRequest {
  id?: string;
  employeeId: string;
  employeeName: string;
  attendanceDate: string;
  currentTimeIn: string | null;
  currentTimeOut: string | null;
  requestedTimeIn: string;
  requestedTimeOut: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

@Component({
  selector: 'app-correction-requests',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, TooltipModule],
  template: `
    <div class="correction-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">📝 Correction Requests</h2>
          <p class="page-subtitle">{{ isHR ? 'Review attendance correction requests' : 'File a time-in/out correction' }}</p>
        </div>
        <button pButton label="File Correction" icon="pi pi-plus" class="p-button-success add-btn"
          (click)="openModal()" *ngIf="!isHR"></button>
      </div>

      <!-- HR Tabs -->
      <div class="tabs" *ngIf="isHR">
        <button pButton [class]="activeTab === 'pending' ? 'p-button-primary' : 'p-button-outlined'" label="Pending" (click)="activeTab='pending'"></button>
        <button pButton [class]="activeTab === 'all' ? 'p-button-primary' : 'p-button-outlined'" label="All" (click)="activeTab='all'"></button>
      </div>

      <p-card class="table-card">
        <p-table [value]="filteredRequests" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th *ngIf="isHR">Employee</th>
              <th>Date</th>
              <th>Current Time</th>
              <th>Requested Time</th>
              <th>Reason</th>
              <th>Status</th>
              <th *ngIf="isHR && activeTab === 'pending'">Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-req>
            <tr>
              <td *ngIf="isHR">{{ req.employeeName }}</td>
              <td>{{ req.attendanceDate }}</td>
              <td>
                <small>In: {{ req.currentTimeIn || '—' }}<br>Out: {{ req.currentTimeOut || '—' }}</small>
              </td>
              <td>
                <small><strong>In: {{ req.requestedTimeIn }}</strong><br><strong>Out: {{ req.requestedTimeOut }}</strong></small>
              </td>
              <td>{{ req.reason }}</td>
              <td><span [class]="'badge ' + req.status">{{ req.status }}</span></td>
              <td *ngIf="isHR && activeTab === 'pending'">
                <button pButton icon="pi pi-check" class="p-button-success p-button-text p-button-rounded"
                  [disabled]="processingIds.has(req.id!)" (click)="approve(req)" pTooltip="Approve & Apply"></button>
                <button pButton icon="pi pi-times" class="p-button-danger p-button-text p-button-rounded"
                  [disabled]="processingIds.has(req.id!)" (click)="reject(req)" pTooltip="Reject"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td [attr.colspan]="isHR ? 7 : 5" style="text-align:center;padding:2rem;">No correction requests found.</td></tr>
          </ng-template>
        </p-table>
      </p-card>

      <!-- File Correction Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <span>📝 File Correction Request</span>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>Attendance Date <span class="req">*</span></label>
              <input type="date" [(ngModel)]="form.attendanceDate" class="p-inputtext full-w"
                [max]="today" (change)="loadCurrentAttendance()" />
              <div class="p-error" *ngIf="formErrors.attendanceDate">{{ formErrors.attendanceDate }}</div>
            </div>
            <div class="current-time-info" *ngIf="currentAttendance">
              <small>📌 Current record: Time In <strong>{{ currentAttendance.timeIn || 'none' }}</strong> / Time Out <strong>{{ currentAttendance.timeOut || 'none' }}</strong></small>
            </div>
            <div class="form-row">
              <div class="field">
                <label>Correct Time In <span class="req">*</span></label>
                <input type="time" [(ngModel)]="form.requestedTimeIn" class="p-inputtext full-w" />
                <div class="p-error" *ngIf="formErrors.requestedTimeIn">{{ formErrors.requestedTimeIn }}</div>
              </div>
              <div class="field">
                <label>Correct Time Out <span class="req">*</span></label>
                <input type="time" [(ngModel)]="form.requestedTimeOut" class="p-inputtext full-w" />
                <div class="p-error" *ngIf="formErrors.requestedTimeOut">{{ formErrors.requestedTimeOut }}</div>
              </div>
            </div>
            <div class="field">
              <label>Reason <span class="req">*</span></label>
              <textarea [(ngModel)]="form.reason" rows="3" class="p-inputtext full-w" maxlength="300"
                placeholder="Why is correction needed?"></textarea>
              <div class="p-error" *ngIf="formErrors.reason">{{ formErrors.reason }}</div>
            </div>
          </div>
          <div class="modal-footer">
            <button pButton label="Cancel" class="p-button-secondary" (click)="closeModal()"></button>
            <button pButton [label]="isSubmitting ? 'Submitting...' : 'Submit'" [disabled]="isSubmitting"
              class="p-button-primary" (click)="submit()"></button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .correction-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .add-btn { border-radius: 30px; }
    .tabs { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
    .table-card { border-radius: 20px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .badge { padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
    .badge.pending { background: #fef9c3; color: #ca8a04; }
    .badge.approved { background: #dcfce7; color: #16a34a; }
    .badge.rejected { background: #fee2e2; color: #dc2626; }
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-card { background: white; border-radius: 20px; width: 100%; max-width: 520px; overflow: hidden; }
    .modal-header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 1.1rem; font-weight: 600; }
    .close-btn { background: none; border: none; color: white; font-size: 1.2rem; cursor: pointer; }
    .modal-body { padding: 1.5rem; }
    .modal-footer { padding: 1rem 1.5rem; display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid #e2e8f0; }
    .field { margin-bottom: 1rem; }
    .field label { display: block; font-weight: 600; color: #1e293b; margin-bottom: 0.4rem; }
    .req { color: #ef4444; }
    .full-w { width: 100%; padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; box-sizing: border-box; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .current-time-info { background: #f0f9ff; border-radius: 8px; padding: 0.6rem 0.8rem; margin-bottom: 1rem; font-size: 0.85rem; color: #0369a1; }
    .p-error { color: #ef4444; font-size: 0.85rem; margin-top: 0.25rem; }
    @media (max-width: 640px) { .form-row { grid-template-columns: 1fr; } }
  `]
})
export class CorrectionRequestsComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private employeeService = inject(EmployeeService);
  private attendanceService = inject(AttendanceService);
  private baseUrl = 'http://localhost:3000';

  allRequests: CorrectionRequest[] = [];
  currentEmployee: Employee | null = null;
  currentAttendance: any = null;
  isHR = false;
  activeTab = 'pending';
  showModal = false;
  isSubmitting = false;
  processingIds = new Set<string>();
  formErrors: any = {};
  today = new Date().toISOString().split('T')[0];

  form = this.emptyForm();

  get filteredRequests(): CorrectionRequest[] {
    if (this.isHR) {
      return this.activeTab === 'pending'
        ? this.allRequests.filter(r => r.status === 'pending')
        : this.allRequests;
    }
    return this.allRequests.filter(r => r.employeeId === this.currentEmployee?.id);
  }

  ngOnInit() {
    const role = this.auth.getUserRole();
    this.isHR = role === 'hr_manager' || role === 'hr_staff';
    if (!this.isHR) {
      this.employeeService.getEmployees().subscribe({
        next: (emps) => {
          this.currentEmployee = emps.find(e => e.email === this.auth.getUser()?.username) || null;
          this.load();
        }
      });
    } else {
      this.load();
    }
  }

  emptyForm() {
    return { attendanceDate: '', requestedTimeIn: '', requestedTimeOut: '', reason: '' };
  }

  load() {
    this.http.get<CorrectionRequest[]>(`${this.baseUrl}/correctionRequests`).subscribe({
      next: (data) => this.allRequests = data.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      error: () => Swal.fire('Error', 'Failed to load requests', 'error')
    });
  }

  openModal() {
    this.form = this.emptyForm();
    this.formErrors = {};
    this.currentAttendance = null;
    this.showModal = true;
  }

  closeModal() { this.showModal = false; }

  loadCurrentAttendance() {
    if (!this.form.attendanceDate || !this.currentEmployee) return;
    this.attendanceService.getAttendanceByDate(this.currentEmployee.id!, this.form.attendanceDate).subscribe({
      next: (records) => {
        this.currentAttendance = records[0] || null;
        if (this.currentAttendance) {
          this.form.requestedTimeIn = this.currentAttendance.timeIn || '';
          this.form.requestedTimeOut = this.currentAttendance.timeOut || '';
        }
      }
    });
  }

  validate(): boolean {
    this.formErrors = {};
    if (!this.form.attendanceDate) this.formErrors.attendanceDate = 'Date is required.';
    if (!this.form.requestedTimeIn) this.formErrors.requestedTimeIn = 'Correct time-in is required.';
    if (!this.form.requestedTimeOut) this.formErrors.requestedTimeOut = 'Correct time-out is required.';
    if (this.form.requestedTimeOut && this.form.requestedTimeIn &&
        this.form.requestedTimeOut <= this.form.requestedTimeIn)
      this.formErrors.requestedTimeOut = 'Time-out must be after time-in.';
    if (!this.form.reason?.trim() || this.form.reason.trim().length < 10)
      this.formErrors.reason = 'Please provide a detailed reason (at least 10 characters).';
    // Check for duplicate pending correction for same date
    const dup = this.allRequests.find(r =>
      r.employeeId === this.currentEmployee?.id &&
      r.attendanceDate === this.form.attendanceDate &&
      r.status === 'pending'
    );
    if (dup) this.formErrors.attendanceDate = 'You already have a pending correction for this date.';
    return Object.keys(this.formErrors).length === 0;
  }

  submit() {
    if (!this.validate() || this.isSubmitting || !this.currentEmployee) return;
    this.isSubmitting = true;
    const request: CorrectionRequest = {
      employeeId: this.currentEmployee.id!,
      employeeName: this.currentEmployee.fullName,
      attendanceDate: this.form.attendanceDate,
      currentTimeIn: this.currentAttendance?.timeIn || null,
      currentTimeOut: this.currentAttendance?.timeOut || null,
      requestedTimeIn: this.form.requestedTimeIn,
      requestedTimeOut: this.form.requestedTimeOut,
      reason: this.form.reason,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    this.http.post(`${this.baseUrl}/correctionRequests`, request).subscribe({
      next: () => {
        this.isSubmitting = false;
        Swal.fire('Submitted', 'Correction request submitted for HR review.', 'success');
        this.closeModal();
        this.load();
      },
      error: () => { this.isSubmitting = false; Swal.fire('Error', 'Failed to submit', 'error'); }
    });
  }

  approve(req: CorrectionRequest) {
    if (this.processingIds.has(req.id!)) return;
    Swal.fire({
      title: 'Approve & Apply Correction',
      html: `Apply correction for <strong>${req.employeeName}</strong> on <strong>${req.attendanceDate}</strong>?<br>
             <small>New Time In: ${req.requestedTimeIn} | Time Out: ${req.requestedTimeOut}</small>`,
      icon: 'question', showCancelButton: true,
      confirmButtonColor: '#22c55e', confirmButtonText: 'Approve & Apply'
    }).then(async r => {
      if (!r.isConfirmed) return;
      this.processingIds.add(req.id!);
      try {
        // Find the attendance record and update it
        const records = await this.attendanceService.getAttendanceByDate(req.employeeId, req.attendanceDate).toPromise();
        if (records && records.length > 0) {
          const record = records[0];
          const inMin = this.timeToMin(req.requestedTimeIn);
          const outMin = this.timeToMin(req.requestedTimeOut);
          const totalHours = +((outMin - inMin) / 60).toFixed(2);
          await this.attendanceService.updateAttendance(record.id!, {
            ...record,
            timeIn: req.requestedTimeIn,
            timeOut: req.requestedTimeOut,
            totalHours: Math.max(0, totalHours),
            status: 'present'
          }).toPromise();
        }
        // Mark request as approved
        req.status = 'approved';
        req.approvedBy = this.auth.getUserFullName();
        req.approvedAt = new Date().toISOString();
        await this.http.put(`${this.baseUrl}/correctionRequests/${req.id}`, req).toPromise();
        this.processingIds.delete(req.id!);
        Swal.fire('Approved', 'Attendance record updated.', 'success');
        this.load();
      } catch {
        this.processingIds.delete(req.id!);
        Swal.fire('Error', 'Failed to apply correction', 'error');
      }
    });
  }

  reject(req: CorrectionRequest) {
    if (this.processingIds.has(req.id!)) return;
    Swal.fire({
      title: 'Reject Correction',
      text: `Reject correction request for ${req.employeeName} on ${req.attendanceDate}?`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', confirmButtonText: 'Reject'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.processingIds.add(req.id!);
      req.status = 'rejected';
      req.approvedBy = this.auth.getUserFullName();
      this.http.put(`${this.baseUrl}/correctionRequests/${req.id}`, req).subscribe({
        next: () => { this.processingIds.delete(req.id!); Swal.fire('Rejected', 'Request rejected.', 'success'); this.load(); },
        error: () => { this.processingIds.delete(req.id!); Swal.fire('Error', 'Failed to reject', 'error'); }
      });
    });
  }

  private timeToMin(t: string): number {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }
}

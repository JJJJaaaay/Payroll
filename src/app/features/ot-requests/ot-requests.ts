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
import { Employee } from '../../core/interfaces/employee.model';
import Swal from 'sweetalert2';

interface OtRequest {
  id?: string;
  employeeId: string;
  employeeName: string;
  date: string;
  requestedHours: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

@Component({
  selector: 'app-ot-requests',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, TooltipModule],
  template: `
    <div class="ot-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">⏰ Overtime Requests</h2>
          <p class="page-subtitle">{{ isHR ? 'Manage all OT requests' : 'Submit and track your OT requests' }}</p>
        </div>
        <button pButton label="File OT Request" icon="pi pi-plus" class="p-button-success add-btn" (click)="openModal()" *ngIf="!isHR"></button>
      </div>

      <!-- Tabs for HR -->
      <div class="tabs" *ngIf="isHR">
        <button pButton [class]="activeTab === 'pending' ? 'p-button-primary' : 'p-button-outlined'" label="Pending" (click)="activeTab='pending'"></button>
        <button pButton [class]="activeTab === 'all' ? 'p-button-primary' : 'p-button-outlined'" label="All Requests" (click)="activeTab='all'"></button>
      </div>

      <p-card class="table-card">
        <p-table [value]="filteredRequests" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th *ngIf="isHR">Employee</th>
              <th>Date</th>
              <th>Requested Hours</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Approved By</th>
              <th *ngIf="isHR && activeTab === 'pending'">Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-req>
            <tr>
              <td *ngIf="isHR">{{ req.employeeName }}</td>
              <td>{{ req.date }}</td>
              <td>{{ req.requestedHours }} hrs</td>
              <td>{{ req.reason }}</td>
              <td><span [class]="'badge ' + req.status">{{ req.status }}</span></td>
              <td>{{ req.approvedBy || '—' }}</td>
              <td *ngIf="isHR && activeTab === 'pending'">
                <button pButton icon="pi pi-check" class="p-button-success p-button-text p-button-rounded"
                  [disabled]="processingIds.has(req.id)" (click)="approve(req)" pTooltip="Approve"></button>
                <button pButton icon="pi pi-times" class="p-button-danger p-button-text p-button-rounded"
                  [disabled]="processingIds.has(req.id)" (click)="reject(req)" pTooltip="Reject"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td [attr.colspan]="isHR ? 7 : 5" style="text-align:center;padding:2rem;">No OT requests found.</td></tr>
          </ng-template>
        </p-table>
      </p-card>

      <!-- File OT Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <span>⏰ File OT Request</span>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>Date <span class="req">*</span></label>
              <input type="date" [(ngModel)]="form.date" class="p-inputtext full-w" [min]="minDate" [max]="maxDate" />
              <div class="p-error" *ngIf="formErrors.date">{{ formErrors.date }}</div>
            </div>
            <div class="field">
              <label>Requested OT Hours <span class="req">*</span></label>
              <input type="number" [(ngModel)]="form.requestedHours" min="0.5" max="8" step="0.5" class="p-inputtext full-w" />
              <small style="color:#64748b">Max 8 hours OT per day</small>
              <div class="p-error" *ngIf="formErrors.requestedHours">{{ formErrors.requestedHours }}</div>
            </div>
            <div class="field">
              <label>Reason <span class="req">*</span></label>
              <textarea [(ngModel)]="form.reason" rows="3" class="p-inputtext full-w" maxlength="300" placeholder="Reason for overtime..."></textarea>
              <div class="p-error" *ngIf="formErrors.reason">{{ formErrors.reason }}</div>
            </div>
          </div>
          <div class="modal-footer">
            <button pButton label="Cancel" class="p-button-secondary" (click)="closeModal()"></button>
            <button pButton [label]="isSubmitting ? 'Submitting...' : 'Submit'" [disabled]="isSubmitting" class="p-button-primary" (click)="submit()"></button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .ot-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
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
    .modal-card { background: white; border-radius: 20px; width: 100%; max-width: 500px; overflow: hidden; }
    .modal-header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 1.1rem; font-weight: 600; }
    .close-btn { background: none; border: none; color: white; font-size: 1.2rem; cursor: pointer; }
    .modal-body { padding: 1.5rem; }
    .modal-footer { padding: 1rem 1.5rem; display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid #e2e8f0; }
    .field { margin-bottom: 1rem; }
    .field label { display: block; font-weight: 600; color: #1e293b; margin-bottom: 0.4rem; }
    .req { color: #ef4444; }
    .full-w { width: 100%; padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; }
    .p-error { color: #ef4444; font-size: 0.85rem; margin-top: 0.25rem; }
  `]
})
export class OtRequestsComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private employeeService = inject(EmployeeService);
  private baseUrl = 'http://localhost:3000';

  allRequests: OtRequest[] = [];
  currentEmployee: Employee | null = null;
  isHR = false;
  activeTab = 'pending';
  showModal = false;
  isSubmitting = false;
  processingIds = new Set<string>();
  formErrors: any = {};
  minDate = '';
  maxDate = '';

  form = this.emptyForm();

  get filteredRequests(): OtRequest[] {
    if (this.isHR) {
      return this.activeTab === 'pending'
        ? this.allRequests.filter(r => r.status === 'pending')
        : this.allRequests;
    }
    return this.allRequests.filter(r => r.employeeId === this.currentEmployee?.id);
  }

  ngOnInit() {
    const role = this.auth.getUserRole();
    this.isHR = role === 'hr_manager' || role === 'department_head';

    // Set date range: can file OT up to 7 days back, up to tomorrow
    const today = new Date();
    const past = new Date(today); past.setDate(past.getDate() - 7);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    this.minDate = past.toISOString().split('T')[0];
    this.maxDate = tomorrow.toISOString().split('T')[0];

    if (!this.isHR) {
      this.employeeService.getEmployees().subscribe({
        next: (emps) => {
          this.currentEmployee = emps.find(e => e.email === this.auth.getUser()?.username) || null;
          this.loadRequests();
        }
      });
    } else {
      this.loadRequests();
    }
  }

  emptyForm() {
    return { date: '', requestedHours: 1, reason: '' };
  }

  loadRequests() {
    this.http.get<OtRequest[]>(`${this.baseUrl}/otRequests`).subscribe({
      next: (data) => this.allRequests = data.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      error: () => Swal.fire('Error', 'Failed to load OT requests', 'error')
    });
  }

  openModal() {
    this.form = this.emptyForm();
    this.formErrors = {};
    this.showModal = true;
  }

  closeModal() { this.showModal = false; }

  validateForm(): boolean {
    this.formErrors = {};
    if (!this.form.date) this.formErrors.date = 'Date is required.';
    if (!this.form.requestedHours || this.form.requestedHours <= 0) this.formErrors.requestedHours = 'Hours must be greater than 0.';
    if (this.form.requestedHours > 8) this.formErrors.requestedHours = 'Maximum 8 OT hours per day.';
    if (!this.form.reason?.trim()) this.formErrors.reason = 'Reason is required.';
    if (this.form.reason?.trim().length < 10) this.formErrors.reason = 'Please provide a more detailed reason (at least 10 characters).';
    return Object.keys(this.formErrors).length === 0;
  }

  submit() {
    if (!this.validateForm() || this.isSubmitting) return;
    if (!this.currentEmployee) { Swal.fire('Error', 'Employee record not found.', 'error'); return; }

    // Check for duplicate OT request on same date
    const duplicate = this.allRequests.find(r =>
      r.employeeId === this.currentEmployee!.id &&
      r.date === this.form.date &&
      (r.status === 'pending' || r.status === 'approved')
    );
    if (duplicate) {
      Swal.fire('Duplicate', 'You already have a pending or approved OT request for this date.', 'warning');
      return;
    }

    this.isSubmitting = true;
    const request: OtRequest = {
      employeeId: this.currentEmployee.id!,
      employeeName: this.currentEmployee.fullName,
      date: this.form.date,
      requestedHours: this.form.requestedHours,
      reason: this.form.reason,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    this.http.post<OtRequest>(`${this.baseUrl}/otRequests`, request).subscribe({
      next: () => {
        this.isSubmitting = false;
        Swal.fire('Submitted', 'OT request submitted for approval.', 'success');
        this.closeModal();
        this.loadRequests();
      },
      error: () => {
        this.isSubmitting = false;
        Swal.fire('Error', 'Failed to submit OT request', 'error');
      }
    });
  }

  approve(req: OtRequest) {
    if (this.processingIds.has(req.id!)) return;
    Swal.fire({
      title: 'Approve OT Request',
      html: `Approve <strong>${req.requestedHours} hrs</strong> OT for <strong>${req.employeeName}</strong> on ${req.date}?`,
      icon: 'question', showCancelButton: true, confirmButtonColor: '#22c55e', confirmButtonText: 'Approve'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.processingIds.add(req.id!);
      req.status = 'approved';
      req.approvedBy = this.auth.getUserFullName();
      req.approvedAt = new Date().toISOString();
      this.http.put(`${this.baseUrl}/otRequests/${req.id}`, req).subscribe({
        next: () => { this.processingIds.delete(req.id!); Swal.fire('Approved', 'OT request approved.', 'success'); this.loadRequests(); },
        error: () => { this.processingIds.delete(req.id!); Swal.fire('Error', 'Failed to approve', 'error'); }
      });
    });
  }

  reject(req: OtRequest) {
    if (this.processingIds.has(req.id!)) return;
    Swal.fire({
      title: 'Reject OT Request',
      text: `Reject OT request for ${req.employeeName} on ${req.date}?`,
      icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'Reject'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.processingIds.add(req.id!);
      req.status = 'rejected';
      req.approvedBy = this.auth.getUserFullName();
      this.http.put(`${this.baseUrl}/otRequests/${req.id}`, req).subscribe({
        next: () => { this.processingIds.delete(req.id!); Swal.fire('Rejected', 'OT request rejected.', 'success'); this.loadRequests(); },
        error: () => { this.processingIds.delete(req.id!); Swal.fire('Error', 'Failed to reject', 'error'); }
      });
    });
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { FormsModule } from '@angular/forms';
import { LeaveRequestService } from '../../core/services/leave-request.service';
import { LeaveBalanceService } from '../../core/services/leave-balance.service';
import { Auth } from '../../core/services/auth';
import { LeaveRequest } from '../../core/interfaces/leave-request.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-leave-approval',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule, FormsModule],
  template: `
    <div class="approval-container">
      <div class="header-actions">
        <h2>✅ Leave Approvals</h2>
      </div>

      <p-card>
        <p-table [value]="pendingRequests" [paginator]="true" [rows]="10">
          <ng-template pTemplate="header">
            <tr>
              <th>Employee</th>
              <th>Leave Type</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-req>
            <tr>
              <td>{{ req.employeeName }}</td>
              <td>{{ req.leaveTypeName }}</td>
              <td>{{ req.startDate }}</td>
              <td>{{ req.endDate }}</td>
              <td>{{ req.days }}</td>
              <td>{{ req.reason }}</td>
              <td>
                <button
                  pButton
                  label="Approve"
                  icon="pi pi-check"
                  class="p-button-success p-button-text"
                  [disabled]="processingIds.has(req.id)"
                  (click)="approve(req)"
                ></button>
                <button
                  pButton
                  label="Reject"
                  icon="pi pi-times"
                  class="p-button-danger p-button-text"
                  [disabled]="processingIds.has(req.id)"
                  (click)="reject(req)"
                ></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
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
    `,
  ],
})
export class LeaveApprovalComponent implements OnInit {
  private leaveRequestService = inject(LeaveRequestService);
  private leaveBalanceService = inject(LeaveBalanceService);
  private auth = inject(Auth);

  pendingRequests: LeaveRequest[] = [];
  processingIds = new Set<string>(); // guards against double-click double-deducting leave balance

  ngOnInit() {
    this.loadPending();
  }

  loadPending() {
    this.leaveRequestService.getPendingLeaveRequests().subscribe({
      next: (data) => (this.pendingRequests = data),
      error: () => Swal.fire('Error', 'Failed to load pending requests', 'error'),
    });
  }

  approve(req: LeaveRequest) {
    if (this.processingIds.has(req.id!)) return;

    Swal.fire({
      title: 'Approve Leave Request',
      html: `Approve <strong>${req.days} day(s)</strong> of <strong>${req.leaveTypeName}</strong> for <strong>${req.employeeName}</strong>?<br><small>${req.startDate} to ${req.endDate}</small>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#22c55e',
      confirmButtonText: 'Yes, approve',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.processingIds.add(req.id!);

      const currentYear = new Date().getFullYear();
      this.leaveBalanceService.getLeaveBalancesByEmployee(req.employeeId).subscribe({
        next: (balances) => {
          const balance = balances.find(
            (b) => b.leaveTypeId === req.leaveTypeId && b.year === currentYear,
          );
          if (!balance) {
            this.processingIds.delete(req.id!);
            Swal.fire('Error', 'Leave balance not found for this year', 'error');
            return;
          }
          if (balance.remaining < req.days) {
            this.processingIds.delete(req.id!);
            Swal.fire('Error', 'Insufficient balance', 'error');
            return;
          }
          balance.used += req.days;
          // Floor at 0 as defense-in-depth - the remaining < req.days check above
          // should already prevent this, but a race condition (e.g. two approvals
          // firing near-simultaneously against a stale balance read) shouldn't be
          // able to push the stored value negative.
          balance.remaining = Math.max(0, balance.remaining - req.days);
          this.leaveBalanceService.updateLeaveBalance(balance.id!, balance).subscribe({
            next: () => {
              req.status = 'approved';
              req.approvedAt = new Date().toISOString();
              req.approvedBy = this.auth.getUserFullName();
              this.leaveRequestService.updateLeaveRequest(req.id!, req).subscribe({
                next: () => {
                  this.processingIds.delete(req.id!);
                  Swal.fire('Approved', 'Leave request approved and balance updated', 'success');
                  this.loadPending();
                },
                error: () => {
                  this.processingIds.delete(req.id!);
                  Swal.fire('Error', 'Failed to update request', 'error');
                },
              });
            },
            error: () => {
              this.processingIds.delete(req.id!);
              Swal.fire('Error', 'Failed to update balance', 'error');
            },
          });
        },
        error: () => {
          this.processingIds.delete(req.id!);
          Swal.fire('Error', 'Failed to fetch balance', 'error');
        },
      });
    });
  }

  reject(req: LeaveRequest) {
    if (this.processingIds.has(req.id!)) return;

    Swal.fire({
      title: 'Reject Leave Request',
      html: `Reject <strong>${req.days} day(s)</strong> of <strong>${req.leaveTypeName}</strong> for <strong>${req.employeeName}</strong>? This cannot be undone by the employee.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, reject',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.processingIds.add(req.id!);
      req.status = 'rejected';
      req.approvedBy = this.auth.getUserFullName(); // audit: who made the rejection decision
      this.leaveRequestService.updateLeaveRequest(req.id!, req).subscribe({
        next: () => {
          this.processingIds.delete(req.id!);
          Swal.fire('Rejected', 'Leave request rejected', 'success');
          this.loadPending();
        },
        error: () => {
          this.processingIds.delete(req.id!);
          Swal.fire('Error', 'Failed to reject', 'error');
        },
      });
    });
  }
}

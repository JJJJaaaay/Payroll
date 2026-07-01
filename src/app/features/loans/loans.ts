import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { InputTextModule } from 'primeng/inputtext';
import { HttpClient } from '@angular/common/http';
import { EmployeeService } from '../../core/services/employee.service';
import { Employee } from '../../core/interfaces/employee.model';
import { Loan } from '../../core/interfaces/loan.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-loans',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, InputTextModule, TooltipModule],
  template: `
    <div class="loans-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">💳 Loan Management</h2>
          <p class="page-subtitle">Employee loans — auto-deducted from payroll</p>
        </div>
        <button pButton label="Add Loan" icon="pi pi-plus" class="p-button-success add-btn" (click)="openAddModal()"></button>
      </div>

      <p-card class="table-card">
        <p-table [value]="loans" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th>Employee</th>
              <th>Loan Type</th>
              <th>Principal</th>
              <th>Monthly Amortization</th>
              <th>Remaining Balance</th>
              <th>Months</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-loan>
            <tr>
              <td>{{ getEmployeeName(loan.employeeId) }}</td>
              <td>{{ loan.loanType }}</td>
              <td>{{ loan.principal | currency:'PHP':'symbol':'1.2-2' }}</td>
              <td>{{ loan.monthlyAmortization | currency:'PHP':'symbol':'1.2-2' }}</td>
              <td>
                <strong [class.paid-off]="loan.remainingBalance <= 0">
                  {{ loan.remainingBalance | currency:'PHP':'symbol':'1.2-2' }}
                </strong>
              </td>
              <td>{{ loan.months }}</td>
              <td><span [class]="'badge ' + loan.status">{{ loan.status }}</span></td>
              <td>
                <button pButton icon="pi pi-pencil" class="p-button-rounded p-button-warning p-button-text" (click)="editLoan(loan)" pTooltip="Edit"></button>
                <button pButton icon="pi pi-check" class="p-button-rounded p-button-success p-button-text" *ngIf="loan.status === 'active'" (click)="markPaid(loan)" pTooltip="Mark as Paid"></button>
                <button pButton icon="pi pi-trash" class="p-button-rounded p-button-danger p-button-text" (click)="deleteLoan(loan)" pTooltip="Delete"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="8" style="text-align:center;padding:2rem;">No loans found.</td></tr>
          </ng-template>
        </p-table>
      </p-card>

      <!-- Add/Edit Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <span>{{ isEditing ? '✏️ Edit Loan' : '➕ Add Loan' }}</span>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>Employee <span class="req">*</span></label>
              <select [(ngModel)]="form.employeeId" class="p-inputtext full-w" [disabled]="isEditing" (change)="validateForm()">
                <option value="">-- Select Employee --</option>
                <option *ngFor="let emp of employees" [value]="emp.id">{{ emp.fullName }}</option>
              </select>
              <div class="p-error" *ngIf="formErrors.employeeId">{{ formErrors.employeeId }}</div>
            </div>
            <div class="field">
              <label>Loan Type <span class="req">*</span></label>
              <select [(ngModel)]="form.loanType" class="p-inputtext full-w" (change)="validateForm()">
                <option value="">-- Select Type --</option>
                <option value="SSS Loan">SSS Loan</option>
                <option value="Pag-IBIG Loan">Pag-IBIG Loan</option>
                <option value="Company Loan">Company Loan</option>
                <option value="Emergency Loan">Emergency Loan</option>
              </select>
              <div class="p-error" *ngIf="formErrors.loanType">{{ formErrors.loanType }}</div>
            </div>
            <div class="form-row">
              <div class="field">
                <label>Principal Amount <span class="req">*</span></label>
                <input pInputText type="number" [(ngModel)]="form.principal" min="1" class="full-w" (ngModelChange)="computeAmortization()" />
                <div class="p-error" *ngIf="formErrors.principal">{{ formErrors.principal }}</div>
              </div>
              <div class="field">
                <label>Interest Rate (%)</label>
                <input pInputText type="number" [(ngModel)]="form.interest" min="0" max="100" class="full-w" (ngModelChange)="computeAmortization()" />
              </div>
            </div>
            <div class="form-row">
              <div class="field">
                <label>Number of Months <span class="req">*</span></label>
                <input pInputText type="number" [(ngModel)]="form.months" min="1" max="120" class="full-w" (ngModelChange)="computeAmortization()" />
                <div class="p-error" *ngIf="formErrors.months">{{ formErrors.months }}</div>
              </div>
              <div class="field">
                <label>Monthly Amortization (auto-computed)</label>
                <input pInputText type="number" [ngModel]="form.monthlyAmortization" class="full-w readonly-field" [disabled]="true" />
              </div>
            </div>
            <div class="field">
              <label>Remaining Balance</label>
              <input pInputText type="number" [(ngModel)]="form.remainingBalance" min="0" class="full-w" />
              <small style="color:#64748b">Leave as computed or adjust if partially paid.</small>
            </div>
          </div>
          <div class="modal-footer">
            <button pButton label="Cancel" class="p-button-secondary" (click)="closeModal()"></button>
            <button pButton [label]="isSaving ? 'Saving...' : 'Save'" [disabled]="isSaving" class="p-button-primary" (click)="saveLoan()"></button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .loans-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .add-btn { border-radius: 30px; }
    .table-card { border-radius: 20px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .badge { padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
    .badge.active { background: #dcfce7; color: #16a34a; }
    .badge.paid { background: #dbeafe; color: #2563eb; }
    .badge.defaulted { background: #fee2e2; color: #dc2626; }
    .paid-off { color: #2563eb; }
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-card { background: white; border-radius: 20px; width: 100%; max-width: 600px; overflow: hidden; }
    .modal-header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 1.1rem; font-weight: 600; }
    .close-btn { background: none; border: none; color: white; font-size: 1.2rem; cursor: pointer; }
    .modal-body { padding: 1.5rem; max-height: 60vh; overflow-y: auto; }
    .modal-footer { padding: 1rem 1.5rem; display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid #e2e8f0; }
    .field { margin-bottom: 1rem; }
    .field label { display: block; font-weight: 600; color: #1e293b; margin-bottom: 0.4rem; }
    .req { color: #ef4444; }
    .full-w { width: 100%; padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; }
    .readonly-field { background: #f1f5f9; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .p-error { color: #ef4444; font-size: 0.85rem; margin-top: 0.25rem; }
    @media (max-width: 640px) { .form-row { grid-template-columns: 1fr; } }
  `]
})
export class LoansComponent implements OnInit {
  private http = inject(HttpClient);
  private employeeService = inject(EmployeeService);
  private baseUrl = 'http://localhost:3000';

  loans: Loan[] = [];
  employees: Employee[] = [];
  showModal = false;
  isEditing = false;
  isSaving = false;
  editId: string | null = null;

  form: Loan = this.emptyForm();
  formErrors: any = {};

  ngOnInit() {
    this.loadEmployees();
    this.loadLoans();
  }

  emptyForm(): Loan {
    return { employeeId: '', loanType: '', principal: 0, interest: 0, months: 12, monthlyAmortization: 0, remainingBalance: 0, status: 'active' };
  }

  loadLoans() {
    this.http.get<Loan[]>(`${this.baseUrl}/loans`).subscribe({
      next: (data) => this.loans = data,
      error: () => Swal.fire('Error', 'Failed to load loans', 'error')
    });
  }

  loadEmployees() {
    this.employeeService.getEmployees().subscribe({
      next: (emps) => this.employees = emps.filter(e => e.employmentStatus === 'active'),
      error: () => Swal.fire('Error', 'Failed to load employees', 'error')
    });
  }

  getEmployeeName(id: string): string {
    return this.employees.find(e => e.id === id)?.fullName || id;
  }

  computeAmortization() {
    const p = this.form.principal || 0;
    const r = (this.form.interest || 0) / 100;
    const n = this.form.months || 1;
    if (p <= 0 || n <= 0) { this.form.monthlyAmortization = 0; return; }
    if (r === 0) {
      this.form.monthlyAmortization = +(p / n).toFixed(2);
    } else {
      // Standard reducing-balance amortization formula
      const monthly = r / 12;
      this.form.monthlyAmortization = +(p * monthly / (1 - Math.pow(1 + monthly, -n))).toFixed(2);
    }
    this.form.remainingBalance = +(this.form.monthlyAmortization * n).toFixed(2);
  }

  validateForm(): boolean {
    this.formErrors = {};
    if (!this.form.employeeId) this.formErrors.employeeId = 'Employee is required.';
    if (!this.form.loanType) this.formErrors.loanType = 'Loan type is required.';
    if (!this.form.principal || this.form.principal <= 0) this.formErrors.principal = 'Principal must be greater than 0.';
    if (!this.form.months || this.form.months <= 0) this.formErrors.months = 'Months must be at least 1.';
    if (this.form.months > 120) this.formErrors.months = 'Maximum 120 months (10 years).';
    return Object.keys(this.formErrors).length === 0;
  }

  openAddModal() {
    this.form = this.emptyForm();
    this.formErrors = {};
    this.isEditing = false;
    this.editId = null;
    this.showModal = true;
  }

  editLoan(loan: Loan) {
    this.form = { ...loan };
    this.formErrors = {};
    this.isEditing = true;
    this.editId = loan.id!;
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
  }

  saveLoan() {
    if (!this.validateForm() || this.isSaving) return;

    // Prevent employee from having two active loans of the same type
    const duplicate = this.loans.find(l =>
      l.employeeId === this.form.employeeId &&
      l.loanType === this.form.loanType &&
      l.status === 'active' &&
      l.id !== this.editId
    );
    if (duplicate) {
      Swal.fire('Duplicate Loan', `This employee already has an active ${this.form.loanType}. Settle the existing loan first.`, 'warning');
      return;
    }

    this.isSaving = true;
    const call = this.isEditing
      ? this.http.put<Loan>(`${this.baseUrl}/loans/${this.editId}`, this.form)
      : this.http.post<Loan>(`${this.baseUrl}/loans`, this.form);

    call.subscribe({
      next: () => {
        this.isSaving = false;
        Swal.fire(this.isEditing ? 'Updated' : 'Added', 'Loan saved successfully.', 'success');
        this.closeModal();
        this.loadLoans();
      },
      error: () => {
        this.isSaving = false;
        Swal.fire('Error', 'Failed to save loan', 'error');
      }
    });
  }

  markPaid(loan: Loan) {
    Swal.fire({
      title: 'Mark as Paid',
      text: `Mark ${this.getEmployeeName(loan.employeeId)}'s ${loan.loanType} as fully paid?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Yes, mark paid'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.http.patch(`${this.baseUrl}/loans/${loan.id}`, { status: 'paid', remainingBalance: 0 }).subscribe({
        next: () => { Swal.fire('Done', 'Loan marked as paid.', 'success'); this.loadLoans(); },
        error: () => Swal.fire('Error', 'Failed to update', 'error')
      });
    });
  }

  deleteLoan(loan: Loan) {
    Swal.fire({
      title: 'Delete Loan',
      text: `Delete ${loan.loanType} for ${this.getEmployeeName(loan.employeeId)}? This cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Delete'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.http.delete(`${this.baseUrl}/loans/${loan.id}`).subscribe({
        next: () => { Swal.fire('Deleted', 'Loan deleted.', 'success'); this.loadLoans(); },
        error: () => Swal.fire('Error', 'Failed to delete', 'error')
      });
    });
  }
}

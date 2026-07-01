import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { LeaveTypeService } from '../../core/services/leave-type.service';
import { LeaveBalanceService } from '../../core/services/leave-balance.service';
import { EmployeeService } from '../../core/services/employee.service';
import { LeaveType } from '../../core/interfaces/leave-type.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-leave-type-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    InputNumberModule,
    ButtonModule,
    CardModule,
  ],
  template: `
    <div class="form-wrapper">
      <div class="form-container">
        <p-card class="modern-card">
          <ng-template pTemplate="header">
            <div class="card-header">
              <span class="header-icon">{{ isEditMode ? '✏️' : '➕' }}</span>
              <span class="header-title">{{
                isEditMode ? 'Edit Leave Type' : 'Add Leave Type'
              }}</span>
            </div>
          </ng-template>

          <form #form="ngForm" (ngSubmit)="saveLeaveType()">
            <div class="form-row">
              <div class="field">
                <label>Code <span class="required">*</span></label>
                <input
                  pInputText
                  [(ngModel)]="leaveType.code"
                  name="code"
                  required
                  pattern="^[A-Z]{2,10}$"
                  #code="ngModel"
                />
                <div *ngIf="code.invalid && code.touched" class="p-error">
                  Uppercase letters, 2-10 characters
                </div>
                <div *ngIf="codeDuplicateError" class="p-error">Code already exists</div>
              </div>
              <div class="field">
                <label>Name <span class="required">*</span></label>
                <input
                  pInputText
                  [(ngModel)]="leaveType.name"
                  name="name"
                  required
                  minlength="3"
                  maxlength="50"
                  #name="ngModel"
                />
                <div *ngIf="name.invalid && name.touched" class="p-error">
                  Name is required (3-50 characters)
                </div>
                <div *ngIf="nameDuplicateError" class="p-error">Name already exists</div>
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Default Days per Year</label>
                <input
                  pInputNumber
                  [(ngModel)]="leaveType.defaultDays"
                  name="defaultDays"
                  mode="decimal"
                  min="1"
                />
                <div *ngIf="leaveType.defaultDays < 1" class="p-error">Must be at least 1 day</div>
              </div>
              <div class="field">
                <label>Carry Over</label>
                <select
                  [(ngModel)]="leaveType.carryOver"
                  class="p-inputtext custom-select"
                  (change)="onCarryOverChange()"
                >
                  <option [value]="true">Yes</option>
                  <option [value]="false">No</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Max Carry Over (days)</label>
                <input
                  pInputNumber
                  [(ngModel)]="leaveType.maxCarryOver"
                  name="maxCarryOver"
                  mode="decimal"
                  min="0"
                />
                <div *ngIf="leaveType.maxCarryOver < 0" class="p-error">Cannot be negative</div>
              </div>
              <div class="field">
                <label>Requires Document</label>
                <select [(ngModel)]="leaveType.requiresDocument" class="p-inputtext custom-select">
                  <option [value]="true">Yes</option>
                  <option [value]="false">No</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label>Status</label>
              <select [(ngModel)]="leaveType.status" class="p-inputtext custom-select">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div class="form-buttons">
              <button
                pButton
                label="Cancel"
                type="button"
                class="p-button-secondary"
                (click)="cancel()"
              ></button>
              <button pButton label="Save" type="submit" class="p-button-primary"></button>
            </div>
          </form>
        </p-card>
      </div>
    </div>
  `,
  styles: [
    `
      .form-wrapper {
        background: linear-gradient(135deg, #f0f2f5 0%, #e0e5ec 100%);
        min-height: calc(100vh - 120px);
        padding: 2rem;
      }
      .form-container {
        max-width: 700px;
        margin: 0 auto;
      }
      .modern-card {
        border-radius: 24px;
        box-shadow: 0 20px 35px -12px rgba(0, 0, 0, 0.15);
        overflow: hidden;
      }
      .card-header {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 1.2rem 1.8rem;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .header-icon {
        font-size: 1.6rem;
      }
      .header-title {
        font-size: 1.4rem;
        font-weight: 600;
        color: white;
      }
      .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1.5rem;
      }
      @media (max-width: 768px) {
        .form-row { grid-template-columns: 1fr; gap: 0; }
        .form-wrapper { padding: 1rem; }
        .form-container { max-width: 100%; }
        .form-buttons { flex-direction: column-reverse; }
        .form-buttons button { width: 100%; }
        margin-bottom: 0;
      }
      .field {
        margin-bottom: 1.5rem;
      }
      label {
        font-weight: 600;
        color: #1e293b;
        display: block;
        margin-bottom: 0.5rem;
      }
      .required {
        color: #ef4444;
      }
      .custom-select {
        width: 100%;
        padding: 0.75rem;
        border-radius: 12px;
        border: 1px solid #cbd5e1;
        background: white;
      }
      .p-error {
        color: #ef4444;
        font-size: 0.75rem;
        margin-top: 0.25rem;
      }
      .form-buttons {
        display: flex;
        justify-content: flex-end;
        gap: 1rem;
        margin-top: 2rem;
      }
    `,
  ],
})
export class LeaveTypeFormComponent implements OnInit {
  private leaveTypeService = inject(LeaveTypeService);
  private leaveBalanceService = inject(LeaveBalanceService);
  private employeeService = inject(EmployeeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  leaveType: LeaveType = {
    code: '',
    name: '',
    defaultDays: 15,
    carryOver: false,
    maxCarryOver: 0,
    requiresDocument: false,
    status: 'active',
  };
  isEditMode = false;
  typeId: string | null = null;
  codeDuplicateError = false;
  nameDuplicateError = false;

  ngOnInit() {
    this.typeId = this.route.snapshot.paramMap.get('id');
    if (this.typeId) {
      this.isEditMode = true;
      this.leaveTypeService.getLeaveTypeById(this.typeId).subscribe({
        next: (data) => (this.leaveType = data),
        error: () => Swal.fire('Error', 'Leave type not found', 'error'),
      });
    }
  }

  onCarryOverChange() {
    if (!this.leaveType.carryOver) {
      this.leaveType.maxCarryOver = 0;
    }
  }

  async saveLeaveType() {
    this.codeDuplicateError = false;
    this.nameDuplicateError = false;

    if (this.leaveType.defaultDays < 1) {
      Swal.fire('Invalid', 'Default days must be at least 1', 'error');
      return;
    }
    if (this.leaveType.maxCarryOver < 0) {
      Swal.fire('Invalid', 'Max carry over cannot be negative', 'error');
      return;
    }
    if (!this.leaveType.carryOver && this.leaveType.maxCarryOver > 0) {
      Swal.fire('Warning', 'Carry Over is disabled. Max carry over will be set to 0.', 'warning');
      this.leaveType.maxCarryOver = 0;
    }

    const allTypes = await this.leaveTypeService.getLeaveTypes().toPromise();
    const duplicateCode = allTypes?.find(
      (t) => t.code === this.leaveType.code && t.id !== this.typeId,
    );
    const duplicateName = allTypes?.find(
      (t) => t.name === this.leaveType.name && t.id !== this.typeId,
    );

    if (duplicateCode) {
      this.codeDuplicateError = true;
      Swal.fire('Duplicate Code', `Code "${this.leaveType.code}" already exists.`, 'error');
      return;
    }
    if (duplicateName) {
      this.nameDuplicateError = true;
      Swal.fire('Duplicate Name', `Name "${this.leaveType.name}" already exists.`, 'error');
      return;
    }

    if (this.isEditMode) {
      this.leaveTypeService.updateLeaveType(this.typeId!, this.leaveType).subscribe({
        next: () => {
          Swal.fire('Updated', 'Leave type updated', 'success');
          this.router.navigate(['/leave-types']);
        },
        error: () => Swal.fire('Error', 'Update failed', 'error'),
      });
    } else {
      this.leaveTypeService.addLeaveType(this.leaveType).subscribe({
        next: async (newType) => {
          if (newType.id) {
            await this.createBalancesForAllEmployees(newType.id);
          }
          Swal.fire('Added', 'Leave type added and balances synced for all employees', 'success');
          this.router.navigate(['/leave-types']);
        },
        error: () => Swal.fire('Error', 'Add failed', 'error'),
      });
    }
  }

  async createBalancesForAllEmployees(leaveTypeId: string) {
    const employees = await this.employeeService.getEmployees().toPromise();
    if (!employees) return;
    const currentYear = new Date().getFullYear();
    for (const emp of employees) {
      if (emp.employmentStatus === 'active') {
        const balance = {
          employeeId: emp.id!,
          leaveTypeId: leaveTypeId,
          leaveTypeName: this.leaveType.name,
          totalEntitled: this.leaveType.defaultDays,
          used: 0,
          remaining: this.leaveType.defaultDays,
          carryOverFromPrevious: 0,
          year: currentYear,
        };
        await this.leaveBalanceService.addLeaveBalance(balance).toPromise();
      }
    }
  }

  cancel() {
    this.router.navigate(['/leave-types']);
  }
}

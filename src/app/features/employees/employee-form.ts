import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { EmployeeService } from '../../core/services/employee.service';
import { DepartmentService } from '../../core/services/department.service';
import { ScheduleService } from '../../core/services/schedule.service';
import { Employee } from '../../core/interfaces/employee.model';
import { Department } from '../../core/interfaces/department.model';
import { Schedule } from '../../core/interfaces/schedule.model';
import { AutoCapitalizeDirective } from '../../shared/auto-capitalize.directive';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    ButtonModule,
    CardModule,
    AutoCapitalizeDirective,
  ],
  template: `
    <div class="form-wrapper">
      <div class="form-container">
        <p-card class="modern-card">
          <ng-template pTemplate="header">
            <div class="card-header">
              <span class="header-icon">{{ isEditMode ? '✏️' : '➕' }}</span>
              <span class="header-title">{{
                isEditMode ? 'Edit Employee' : 'Add New Employee'
              }}</span>
            </div>
          </ng-template>

          <form #employeeForm="ngForm" (ngSubmit)="saveEmployee()">
            <div class="field">
              <label>Employee ID</label>
              <input
                pInputText
                [(ngModel)]="employee.employeeId"
                name="employeeId"
                disabled
                class="disabled-input"
              />
              <small class="helper-text">Auto-generated, no need to type</small>
            </div>

            <div class="form-row">
              <div class="field">
                <label>First Name <span class="required">*</span></label>
                <input
                  pInputText
                  [(ngModel)]="employee.firstName"
                  name="firstName"
                  required
                  pattern="^[A-Za-z]{2,50}$"
                  #firstName="ngModel"
                  autoCapitalize
                />
                <div *ngIf="firstName.invalid && firstName.touched" class="p-error">
                  Only letters (2-50)
                </div>
              </div>
              <div class="field">
                <label>Last Name <span class="required">*</span></label>
                <input
                  pInputText
                  [(ngModel)]="employee.lastName"
                  name="lastName"
                  required
                  pattern="^[A-Za-z]{2,50}$"
                  #lastName="ngModel"
                  autoCapitalize
                />
                <div *ngIf="lastName.invalid && lastName.touched" class="p-error">
                  Only letters (2-50)
                </div>
              </div>
            </div>

            <div class="field">
              <label>Email <span class="required">*</span></label>
              <input
                pInputText
                type="email"
                [(ngModel)]="employee.email"
                name="email"
                required
                pattern="^[a-zA-Z0-9._%+-]+@payroll\\.com$"
                #email="ngModel"
                placeholder="name@payroll.com"
                (blur)="checkEmailDuplicate()"
              />
              <div *ngIf="email.invalid && email.touched" class="p-error">Must be @payroll.com</div>
              <div *ngIf="emailDuplicateError" class="p-error">
                This email is already used by another employee.
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Department <span class="required">*</span></label>
                <select
                  [(ngModel)]="employee.department"
                  name="department"
                  class="p-inputtext custom-select"
                  required
                >
                  <option value="" disabled>Select department</option>
                  <option *ngFor="let dept of departmentsList" [value]="dept.name">
                    {{ dept.name }}
                  </option>
                </select>
                <div *ngIf="!employee.department && employeeForm.submitted" class="p-error">
                  Department is required.
                </div>
              </div>
              <div class="field">
                <label>Position <span class="required">*</span></label>
                <select
                  [(ngModel)]="employee.position"
                  name="position"
                  class="p-inputtext custom-select"
                  required
                >
                  <option value="" disabled>Select position</option>
                  <option *ngFor="let pos of positions" [value]="pos">{{ pos }}</option>
                </select>
                <div *ngIf="!employee.position && employeeForm.submitted" class="p-error">
                  Position is required.
                </div>
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Work Schedule <span class="required">*</span></label>
                <select
                  [(ngModel)]="employee.scheduleId"
                  name="scheduleId"
                  class="p-inputtext custom-select"
                  required
                >
                  <option value="" disabled>Select schedule</option>
                  <option *ngFor="let sched of schedulesList" [value]="sched.id">
                    {{ sched.name }} ({{ sched.timeIn }} - {{ sched.timeOut }})
                  </option>
                </select>
                <div *ngIf="!employee.scheduleId && employeeForm.submitted" class="p-error">
                  Schedule is required.
                </div>
              </div>
              <div class="field">
                <label>Hire Date <span class="required">*</span></label>
                <input
                  pInputText
                  type="date"
                  [(ngModel)]="employee.hireDate"
                  name="hireDate"
                  required
                />
                <div *ngIf="hireDateError" class="p-error">
                  <small *ngIf="hireDateError === 'future'"
                    >Hire date cannot be in the future.</small
                  >
                  <small *ngIf="hireDateError === 'tooOld'"
                    >Hire date cannot be more than 80 years ago.</small
                  >
                </div>
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Employment Status</label>
                <select
                  [(ngModel)]="employee.employmentStatus"
                  name="employmentStatus"
                  class="p-inputtext custom-select"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>
              <div class="field">
                <label>Basic Salary (₱) <span class="required">*</span></label>
                <input
                  pInputText
                  type="number"
                  [(ngModel)]="employee.basicSalary"
                  name="basicSalary"
                  min="1"
                  max="500000"
                  required
                  #basicSalary="ngModel"
                />
                <div *ngIf="employee.basicSalary !== null && employee.basicSalary <= 0" class="p-error">
                  Salary must be a positive number.
                </div>
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Phone Number</label>
                <input
                  pInputText
                  [(ngModel)]="employee.phoneNumber"
                  name="phoneNumber"
                  pattern="^[0-9]{11}$"
                  maxlength="11"
                  placeholder="09123456789"
                />
              </div>
              <div class="field">
                <label>Address</label>
                <input pInputText [(ngModel)]="employee.address" name="address" />
              </div>
            </div>

            <div class="form-buttons">
              <button
                pButton
                label="Cancel"
                type="button"
                class="p-button-secondary"
                [disabled]="isSaving"
                (click)="cancel()"
              ></button>
              <button
                pButton
                [label]="isSaving ? 'Saving...' : 'Save Employee'"
                [icon]="isSaving ? 'pi pi-spin pi-spinner' : ''"
                type="submit"
                class="p-button-primary"
                [disabled]="isSaving"
              ></button>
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
        padding: 2rem;
        min-height: calc(100vh - 120px);
      }
      .form-container {
        max-width: 900px;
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
        margin-bottom: 0;
      }
      @media (max-width: 768px) {
        .form-row { grid-template-columns: 1fr; gap: 0; }
        .form-wrapper { padding: 1rem; }
        .form-container { max-width: 100%; }
        .form-buttons { flex-direction: column-reverse; }
        .form-buttons button { width: 100%; }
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
      .disabled-input {
        background: #f1f5f9;
        color: #334155;
      }
      .helper-text {
        font-size: 0.7rem;
        color: #64748b;
      }
      .custom-select {
        width: 100%;
        padding: 0.75rem;
        border-radius: 12px;
        border: 1px solid #cbd5e1;
        background: white;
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
export class EmployeeFormComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private departmentService = inject(DepartmentService);
  private scheduleService = inject(ScheduleService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  employee: Employee = {
    employeeId: '',
    firstName: '',
    lastName: '',
    fullName: '',
    email: '',
    department: '',
    position: '',
    hireDate: '',
    employmentStatus: 'active',
    basicSalary: 0,
    phoneNumber: '',
    address: '',
    role: 'employee',
    scheduleId: '',
  };
  isEditMode = false;
  employeeId: string | null = null;
  departmentsList: Department[] = [];
  schedulesList: Schedule[] = [];
  positions: string[] = [
    'Manager',
    'Supervisor',
    'Staff',
    'Associate',
    'Developer',
    'Analyst',
    'Coordinator',
    'Director',
    'VP',
  ];
  hireDateError: string | null = null;
  emailDuplicateError = false;
  isSaving = false;

  ngOnInit() {
    this.loadDepartments();
    this.loadSchedules();
    this.employeeId = this.route.snapshot.paramMap.get('id');
    if (this.employeeId) {
      this.isEditMode = true;
      this.loadEmployee();
    } else {
      this.employeeService.generateEmployeeId().subscribe({
        next: (newId) => (this.employee.employeeId = newId),
        error: () => (this.employee.employeeId = 'E001'),
      });
    }
  }

  loadDepartments() {
    this.departmentService.getDepartments().subscribe({
      next: (data) => (this.departmentsList = data.filter((d) => d.status === 'active')),
      error: () => console.error('Failed to load departments'),
    });
  }

  loadSchedules() {
    this.scheduleService.getSchedules().subscribe({
      next: (data) => (this.schedulesList = data.filter((s) => s.status === 'active')),
      error: () => console.error('Failed to load schedules'),
    });
  }

  loadEmployee() {
    this.employeeService.getEmployeeById(this.employeeId!).subscribe({
      next: (data) => {
        this.employee = data;
        this.validateHireDate();
      },
      error: () => Swal.fire('Error', 'Failed to load employee', 'error'),
    });
  }

  validateHireDate() {
    if (!this.employee.hireDate) {
      this.hireDateError = null;
      return;
    }
    const selectedDate = new Date(this.employee.hireDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const minDate = new Date();
    minDate.setFullYear(today.getFullYear() - 80);
    if (selectedDate > today) {
      this.hireDateError = 'future';
    } else if (selectedDate < minDate) {
      this.hireDateError = 'tooOld';
    } else {
      this.hireDateError = null;
    }
  }

  checkEmailDuplicate() {
    if (!this.employee.email) {
      this.emailDuplicateError = false;
      return;
    }
    this.employeeService
      .checkEmailExists(this.employee.email, this.employeeId || undefined)
      .subscribe({
        next: (exists) => (this.emailDuplicateError = exists),
        error: () => (this.emailDuplicateError = false), // fail open on check error, server will still catch it on submit
      });
  }

  saveEmployee() {
    if (this.isSaving) return; // duplicate-submission guard (rapid double-click)

    this.validateHireDate();

    if (
      !this.employee.firstName ||
      !this.employee.lastName ||
      !this.employee.email ||
      !this.employee.department ||
      !this.employee.position ||
      !this.employee.hireDate ||
      !this.employee.scheduleId ||
      this.hireDateError
    ) {
      Swal.fire(
        'Incomplete',
        'Please fill all required fields correctly. Hire date must be valid.',
        'warning',
      );
      return;
    }

    if (!this.employee.basicSalary || this.employee.basicSalary <= 0) {
      Swal.fire('Invalid Salary', 'Basic salary must be a positive number.', 'warning');
      return;
    }

    this.isSaving = true;

    // Final server-style duplicate check right before submit. The on-blur
    // check can go stale (e.g. someone else added the same email in another
    // tab while this form was open), so we re-verify here as the source of truth.
    this.employeeService
      .checkEmailExists(this.employee.email, this.employeeId || undefined)
      .subscribe({
        next: (exists) => {
          if (exists) {
            this.emailDuplicateError = true;
            this.isSaving = false;
            Swal.fire('Duplicate Email', 'This email is already used by another employee.', 'error');
            return;
          }
          this.persistEmployee();
        },
        error: () => {
          // If the check itself fails, proceed and let the save call surface any error.
          this.persistEmployee();
        },
      });
  }

  private persistEmployee() {
    this.employee.fullName = `${this.employee.firstName} ${this.employee.lastName}`;
    if (this.isEditMode) {
      this.employeeService.updateEmployee(this.employeeId!, this.employee).subscribe({
        next: () => {
          Swal.fire('Updated', 'Employee updated', 'success');
          this.router.navigate(['/employees']);
        },
        error: () => {
          this.isSaving = false;
          Swal.fire('Error', 'Update failed', 'error');
        },
      });
    } else {
      this.employeeService.addEmployee(this.employee).subscribe({
        next: () => {
          Swal.fire('Added', 'Employee added', 'success');
          this.router.navigate(['/employees']);
        },
        error: () => {
          this.isSaving = false;
          Swal.fire('Error', 'Add failed', 'error');
        },
      });
    }
  }

  cancel() {
    this.router.navigate(['/employees']);
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DepartmentService } from '../../core/services/department.service';
import { Department } from '../../core/interfaces/department.model';
import { AutoCapitalizeDirective } from '../../shared/auto-capitalize.directive';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-department-form',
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
                isEditMode ? 'Edit Department' : 'Add Department'
              }}</span>
            </div>
          </ng-template>

          <form #deptForm="ngForm" (ngSubmit)="saveDepartment()">
            <div class="field">
              <label>Department Code <span class="required">*</span></label>
              <input
                pInputText
                [(ngModel)]="department.code"
                name="code"
                required
                pattern="^[A-Z0-9]{2,10}$"
                #code="ngModel"
                placeholder="e.g., HR, FIN, OPS"
                style="text-transform: uppercase"
              />
              <div
                *ngIf="code.invalid && (code.dirty || code.touched || deptForm.submitted)"
                class="p-error"
              >
                <small *ngIf="code.errors?.['required']">Department code is required.</small>
                <small *ngIf="code.errors?.['pattern']"
                  >Code must be 2-10 uppercase letters/numbers.</small
                >
              </div>
            </div>

            <div class="field">
              <label>Department Name <span class="required">*</span></label>
              <input
                pInputText
                [(ngModel)]="department.name"
                name="name"
                required
                pattern="^[A-Za-z\\s]{3,100}$"
                minlength="3"
                maxlength="100"
                #name="ngModel"
                autoCapitalize
                placeholder="e.g., Human Resources"
              />
              <div
                *ngIf="name.invalid && (name.dirty || name.touched || deptForm.submitted)"
                class="p-error"
              >
                <small *ngIf="name.errors?.['required']">Department name is required.</small>
                <small *ngIf="name.errors?.['pattern']"
                  >Only letters and spaces (3-100 characters).</small
                >
              </div>
            </div>

            <div class="field">
              <label>Department Head <span class="required">*</span></label>
              <input
                pInputText
                [(ngModel)]="department.head"
                name="head"
                required
                pattern="^[A-Za-z\\s]{3,100}$"
                minlength="3"
                maxlength="100"
                #head="ngModel"
                autoCapitalize
                placeholder="Full name of department head"
              />
              <div
                *ngIf="head.invalid && (head.dirty || head.touched || deptForm.submitted)"
                class="p-error"
              >
                <small *ngIf="head.errors?.['required']">Department head is required.</small>
                <small *ngIf="head.errors?.['pattern']"
                  >Only letters and spaces (3-100 characters).</small
                >
              </div>
            </div>

            <div class="field">
              <label>Status</label>
              <select
                [(ngModel)]="department.status"
                name="status"
                class="p-inputtext custom-select"
              >
                <option value="active">✅ Active</option>
                <option value="inactive">⛔ Inactive</option>
              </select>
            </div>

            <div class="form-buttons">
              <button
                pButton
                label="Cancel"
                type="button"
                class="p-button-secondary"
                icon="pi pi-times"
                (click)="cancel()"
              ></button>
              <button
                pButton
                label="Save Department"
                type="submit"
                class="p-button-primary"
                icon="pi pi-save"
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
        min-height: calc(100vh - 120px);
        padding: 2rem;
      }
      .form-container {
        max-width: 600px;
        margin: 0 auto;
      }
      .modern-card {
        border-radius: 24px;
        box-shadow: 0 20px 35px -12px rgba(0, 0, 0, 0.15);
        overflow: hidden;
        border: none;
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
      :host ::ng-deep .p-card .p-card-content {
        padding: 2rem;
      }
      .field {
        margin-bottom: 1.5rem;
      }
      label {
        font-weight: 600;
        color: #1e293b;
        margin-bottom: 0.5rem;
        display: block;
        font-size: 0.9rem;
      }
      .required {
        color: #ef4444;
        margin-left: 2px;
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
        display: block;
      }
      .form-buttons {
        display: flex;
        justify-content: flex-end;
        gap: 1rem;
        margin-top: 2rem;
        padding-top: 1rem;
        border-top: 1px solid #e2e8f0;
      }
      button {
        border-radius: 30px;
        padding: 0.6rem 1.5rem;
        font-weight: 500;
      }
    `,
  ],
})
export class DepartmentFormComponent implements OnInit {
  private deptService = inject(DepartmentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  department: Department = { code: '', name: '', head: '', status: 'active' };
  isEditMode = false;
  deptId: string | null = null;
  existingDepartments: Department[] = [];

  ngOnInit() {
    this.deptService.getDepartments().subscribe((data) => (this.existingDepartments = data));
    this.deptId = this.route.snapshot.paramMap.get('id');
    if (this.deptId) {
      this.isEditMode = true;
      this.deptService.getDepartmentById(this.deptId).subscribe({
        next: (data) => (this.department = data),
        error: () => Swal.fire('Error', 'Department not found', 'error'),
      });
    }
  }

  saveDepartment() {
    this.department.code = this.department.code?.trim().toUpperCase();
    this.department.name = this.department.name?.trim();
    this.department.head = this.department.head?.trim();

    const duplicate = this.existingDepartments.find(
      (d) =>
        (d.code.toLowerCase() === this.department.code.toLowerCase() ||
          d.name.toLowerCase() === this.department.name.toLowerCase()) &&
        d.id !== this.deptId,
    );
    if (duplicate) {
      Swal.fire('Duplicate', 'Department code or name already exists.', 'error');
      return;
    }

    if (this.isEditMode) {
      this.deptService.updateDepartment(this.deptId!, this.department).subscribe({
        next: () => {
          Swal.fire('Updated', 'Department updated', 'success');
          this.router.navigate(['/departments']);
        },
        error: () => Swal.fire('Error', 'Update failed', 'error'),
      });
    } else {
      this.deptService.addDepartment(this.department).subscribe({
        next: () => {
          Swal.fire('Added', 'Department added', 'success');
          this.router.navigate(['/departments']);
        },
        error: () => Swal.fire('Error', 'Add failed', 'error'),
      });
    }
  }

  cancel() {
    this.router.navigate(['/departments']);
  }
}

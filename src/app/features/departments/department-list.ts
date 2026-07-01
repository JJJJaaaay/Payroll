import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DepartmentService } from '../../core/services/department.service';
import { Department } from '../../core/interfaces/department.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="list-wrapper">
      <div class="list-container">
        <div class="header-actions">
          <div>
            <h2 class="page-title">🏢 Department Management</h2>
            <p class="page-subtitle">Manage your company departments</p>
          </div>
          <button
            pButton
            label="Add Department"
            icon="pi pi-plus"
            class="p-button-success add-btn"
            (click)="goToAdd()"
          ></button>
        </div>

        <p-card class="table-card">
          <p-table
            [value]="departments"
            [paginator]="true"
            [rows]="10"
            [showCurrentPageReport]="true"
            currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries"
            [rowsPerPageOptions]="[5, 10, 20]"
          >
            <ng-template pTemplate="header">
              <tr>
                <th>Code</th>
                <th>Department Name</th>
                <th>Head</th>
                <th>Status</th>
                <th style="width: 100px">Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-dept>
              <tr>
                <td>
                  <strong>{{ dept.code }}</strong>
                </td>
                <td>{{ dept.name }}</td>
                <td>{{ dept.head }}</td>
                <td>
                  <span [class]="'status-badge ' + dept.status">
                    {{ dept.status === 'active' ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td>
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-button-text"
                    (click)="editDepartment(dept)"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger p-button-text"
                    (click)="deleteDepartment(dept)"
                  ></button>
                </td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr>
                <td colspan="5" class="text-center">
                  No departments found. Click "Add Department" to create one.
                </td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>
    </div>
  `,
  styles: [
    `
      .list-wrapper {
        background: linear-gradient(135deg, #f0f2f5 0%, #e0e5ec 100%);
        min-height: calc(100vh - 120px);
        padding: 2rem;
      }
      .list-container {
        max-width: 1000px;
        margin: 0 auto;
      }
      .header-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        flex-wrap: wrap;
      }
      .page-title {
        margin: 0 0 0.2rem 0;
        font-size: 1.8rem;
        font-weight: 700;
        background: linear-gradient(135deg, #1e293b, #2d3a4e);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .page-subtitle {
        color: #5b6e8c;
        margin: 0;
        font-size: 0.9rem;
      }
      .add-btn {
        border-radius: 30px;
        padding: 0.5rem 1.2rem;
        font-weight: 600;
        box-shadow: 0 4px 10px rgba(34, 197, 94, 0.3);
        transition: transform 0.2s;
      }
      .add-btn:hover {
        transform: translateY(-2px);
      }
      .table-card {
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 15px 35px rgba(0, 0, 0, 0.1);
      }
      :host ::ng-deep .p-datatable .p-datatable-thead > tr > th {
        background: #f1f5f9;
        color: #1e293b;
        font-weight: 600;
        padding: 1rem;
      }
      :host ::ng-deep .p-datatable .p-datatable-tbody > tr > td {
        padding: 0.8rem 1rem;
        vertical-align: middle;
      }
      .status-badge {
        padding: 0.3rem 0.8rem;
        border-radius: 30px;
        font-size: 0.75rem;
        font-weight: 600;
        display: inline-block;
        min-width: 80px;
        text-align: center;
      }
      .status-badge.active {
        background: #dcfce7;
        color: #15803d;
      }
      .status-badge.inactive {
        background: #fee2e2;
        color: #b91c1c;
      }
      .text-center {
        text-align: center;
      }
    `,
  ],
})
export class DepartmentListComponent implements OnInit {
  private deptService = inject(DepartmentService);
  private router = inject(Router);
  departments: Department[] = [];

  ngOnInit() {
    this.loadDepartments();
  }

  loadDepartments() {
    this.deptService.getDepartments().subscribe({
      next: (data) => (this.departments = data),
      error: (err) => console.error(err),
    });
  }

  editDepartment(dept: Department) {
    this.router.navigate([`/departments/edit/${dept.id}`]);
  }

  deleteDepartment(dept: Department) {
    Swal.fire({
      title: 'Confirm Delete',
      text: `Delete department ${dept.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete',
    }).then((result) => {
      if (result.isConfirmed) {
        this.deptService.deleteDepartment(dept.id!).subscribe({
          next: () => {
            Swal.fire('Deleted', 'Department removed', 'success');
            this.loadDepartments();
          },
          error: () => Swal.fire('Error', 'Cannot delete', 'error'),
        });
      }
    });
  }

  goToAdd() {
    this.router.navigate(['/departments/add']);
  }
}

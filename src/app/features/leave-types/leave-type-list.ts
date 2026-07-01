import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { LeaveTypeService } from '../../core/services/leave-type.service';
import { LeaveBalanceService } from '../../core/services/leave-balance.service';
import { EmployeeService } from '../../core/services/employee.service';
import { LeaveType } from '../../core/interfaces/leave-type.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-leave-type-list',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="list-wrapper">
      <div class="list-container">
        <div class="header-actions">
          <div>
            <h2 class="page-title">📋 Leave Types Maintenance</h2>
            <p class="page-subtitle">Configure leave types (VL, SL, EL, etc.)</p>
          </div>
          <div class="action-buttons">
            <button
              pButton
              label="Sync Balances"
              icon="pi pi-refresh"
              class="p-button-info"
              (click)="syncBalances()"
            ></button>
            <button
              pButton
              label="Add Leave Type"
              icon="pi pi-plus"
              class="p-button-success add-btn"
              (click)="goToAdd()"
            ></button>
          </div>
        </div>

        <p-card class="table-card">
          <p-table [value]="leaveTypes" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Default Days</th>
                <th>Carry Over</th>
                <th>Max Carry Over</th>
                <th>Requires Document</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-type>
              <tr>
                <td>{{ type.code }}</td>
                <td>{{ type.name }}</td>
                <td>{{ type.defaultDays }}</td>
                <td>{{ type.carryOver ? 'Yes' : 'No' }}</td>
                <td>{{ type.maxCarryOver }}</td>
                <td>{{ type.requiresDocument ? 'Yes' : 'No' }}</td>
                <td>
                  <span [class]="'status-badge ' + type.status">{{
                    type.status === 'active' ? 'Active' : 'Inactive'
                  }}</span>
                </td>
                <td>
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-button-text"
                    (click)="editLeaveType(type)"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger p-button-text"
                    (click)="deleteLeaveType(type)"
                  ></button>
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
        max-width: 1200px;
        margin: 0 auto;
      }
      .header-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
      }
      .action-buttons {
        display: flex;
        gap: 1rem;
      }
      .page-title {
        margin: 0;
        font-size: 1.8rem;
        font-weight: 700;
        background: linear-gradient(135deg, #1e293b, #2d3a4e);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .page-subtitle {
        color: #5b6e8c;
        margin: 0;
      }
      .add-btn {
        border-radius: 30px;
        padding: 0.5rem 1.2rem;
      }
      .table-card {
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 15px 35px rgba(0, 0, 0, 0.1);
      }
      .status-badge {
        padding: 0.3rem 0.8rem;
        border-radius: 30px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .status-badge.active {
        background: #dcfce7;
        color: #15803d;
      }
      .status-badge.inactive {
        background: #fee2e2;
        color: #b91c1c;
      }
    `,
  ],
})
export class LeaveTypeListComponent implements OnInit {
  private leaveTypeService = inject(LeaveTypeService);
  private leaveBalanceService = inject(LeaveBalanceService);
  private employeeService = inject(EmployeeService);
  private router = inject(Router);
  leaveTypes: LeaveType[] = [];

  ngOnInit() {
    this.loadLeaveTypes();
  }

  loadLeaveTypes() {
    this.leaveTypeService.getLeaveTypes().subscribe({
      next: (data) => (this.leaveTypes = data),
      error: () => Swal.fire('Error', 'Failed to load leave types', 'error'),
    });
  }

  async syncBalances() {
    Swal.fire({
      title: 'Syncing Balances',
      text: 'This will create missing leave balances for all employees. Please wait...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });
    try {
      const employees = await this.employeeService.getEmployees().toPromise();
      if (!employees) {
        Swal.fire('Error', 'No employees found', 'error');
        return;
      }
      const activeTypes = this.leaveTypes.filter((t) => t.status === 'active');
      const currentYear = new Date().getFullYear();
      let created = 0;
      for (const emp of employees) {
        if (emp.employmentStatus === 'active') {
          const existingBalances = await this.leaveBalanceService
            .getLeaveBalancesByEmployee(emp.id!)
            .toPromise();
          for (const type of activeTypes) {
            const exists = existingBalances?.some((b) => b.leaveTypeId === type.id) || false;
            if (!exists && type.id) {
              const balance = {
                employeeId: emp.id!,
                leaveTypeId: type.id,
                leaveTypeName: type.name,
                totalEntitled: type.defaultDays,
                used: 0,
                remaining: type.defaultDays,
                carryOverFromPrevious: 0,
                year: currentYear,
              };
              await this.leaveBalanceService.addLeaveBalance(balance).toPromise();
              created++;
            }
          }
        }
      }
      Swal.fire('Sync Complete', `Created ${created} new leave balances.`, 'success');
    } catch (error) {
      Swal.fire('Error', 'Failed to sync balances', 'error');
    }
  }

  editLeaveType(type: LeaveType) {
    this.router.navigate([`/leave-types/edit/${type.id}`]);
  }

  deleteLeaveType(type: LeaveType) {
    Swal.fire({
      title: 'Delete Leave Type',
      text: `Delete ${type.name}? This will affect existing leave balances.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Delete',
    }).then((result) => {
      if (result.isConfirmed) {
        this.leaveTypeService.deleteLeaveType(type.id!).subscribe({
          next: () => {
            Swal.fire('Deleted', 'Leave type removed', 'success');
            this.loadLeaveTypes();
          },
          error: () => Swal.fire('Error', 'Cannot delete', 'error'),
        });
      }
    });
  }

  goToAdd() {
    this.router.navigate(['/leave-types/add']);
  }
}

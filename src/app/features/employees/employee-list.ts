import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { EmployeeService } from '../../core/services/employee.service';
import { Auth } from '../../core/services/auth';
import { LeaveTypeService } from '../../core/services/leave-type.service';
import { LeaveBalanceService } from '../../core/services/leave-balance.service';
import { Employee } from '../../core/interfaces/employee.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="list-wrapper">
      <div class="list-container">
        <div class="header-actions">
          <div>
            <h2 class="page-title">👥 Employee Management</h2>
            <p class="page-subtitle">Manage active employees and pending registrations</p>
          </div>
          <button
            pButton
            label="Add Employee"
            icon="pi pi-plus"
            class="p-button-success add-btn"
            (click)="goToAdd()"
          ></button>
        </div>

        <div class="toggle-buttons">
          <button
            pButton
            label="Active Employees"
            [class]="activeTab === 'active' ? 'p-button-primary' : 'p-button-outlined'"
            (click)="activeTab = 'active'"
          ></button>
          <button
            pButton
            label="Pending Approvals"
            [class]="activeTab === 'pending' ? 'p-button-primary' : 'p-button-outlined'"
            (click)="activeTab = 'pending'"
          ></button>
        </div>

        <p-card class="table-card" *ngIf="activeTab === 'active'">
          <p-table [value]="employees" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Position</th>
                <th>Status</th>
                <th>Salary</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-emp>
              <tr>
                <td>{{ emp.employeeId }}</td>
                <td>{{ emp.fullName }}</td>
                <td>{{ emp.email }}</td>
                <td>{{ emp.department || 'N/A' }}</td>
                <td>{{ emp.position }}</td>
                <td><span class="status-badge active">Active</span></td>
                <td>{{ emp.basicSalary | currency: 'PHP' }}</td>
                <td>
                  <button
                    pButton
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info p-button-text"
                    (click)="viewEmployee(emp)"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-button-text"
                    (click)="editEmployee(emp)"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger p-button-text"
                    (click)="deleteEmployee(emp)"
                  ></button>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>

        <p-card class="table-card" *ngIf="activeTab === 'pending'">
          <p-table [value]="pendingUsers" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>First Name</th>
                <th>Last Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Position</th>
                <th>Hire Date</th>
                <th>Salary</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-pending>
              <tr>
                <td>
                  {{
                    pending.firstName || (pending.fullName ? pending.fullName.split(' ')[0] : '')
                  }}
                </td>
                <td>
                  {{
                    pending.lastName ||
                      (pending.fullName ? pending.fullName.split(' ').slice(1).join(' ') : '')
                  }}
                </td>
                <td>{{ pending.username }}</td>
                <td>{{ pending.employeeDetails?.department }}</td>
                <td>{{ pending.employeeDetails?.position }}</td>
                <td>{{ pending.employeeDetails?.hireDate }}</td>
                <td>{{ pending.employeeDetails?.basicSalary | currency: 'PHP' }}</td>
                <td>
                  <button
                    pButton
                    label="Approve"
                    icon="pi pi-check"
                    class="p-button-success p-button-text"
                    [disabled]="processingIds.has(pending.id)"
                    (click)="approve(pending)"
                  ></button>
                  <button
                    pButton
                    label="Reject"
                    icon="pi pi-times"
                    class="p-button-danger p-button-text"
                    [disabled]="processingIds.has(pending.id)"
                    (click)="reject(pending)"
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
        max-width: 1400px;
        margin: 0 auto;
      }
      .header-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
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
        font-size: 0.9rem;
      }
      .add-btn {
        border-radius: 30px;
        padding: 0.5rem 1.2rem;
      }
      .toggle-buttons {
        display: flex;
        gap: 1rem;
        margin-bottom: 1.5rem;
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
        display: inline-block;
        min-width: 80px;
        text-align: center;
      }
      .status-badge.active {
        background: #dcfce7;
        color: #15803d;
      }
    `,
  ],
})
export class EmployeeListComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private auth = inject(Auth);
  private router = inject(Router);
  private leaveTypeService = inject(LeaveTypeService);
  private leaveBalanceService = inject(LeaveBalanceService);

  employees: Employee[] = [];
  pendingUsers: any[] = [];
  activeTab: 'active' | 'pending' = 'active';
  processingIds = new Set<string>(); // tracks pending-user ids currently being approved/rejected, prevents double-click duplicate processing

  ngOnInit() {
    this.loadEmployees();
    this.loadPending();
  }

  loadEmployees() {
    this.employeeService.getEmployees().subscribe({
      next: (data) => (this.employees = data),
      error: () => Swal.fire('Error', 'Failed to load employees', 'error'),
    });
  }

  loadPending() {
    this.auth.getPendingUsers().subscribe({
      next: (data) => (this.pendingUsers = data),
      error: () => Swal.fire('Error', 'Failed to load pending users', 'error'),
    });
  }

  approve(pending: any) {
    if (this.processingIds.has(pending.id)) return; // duplicate-click guard
    this.processingIds.add(pending.id);

    // A pending registration's email could already belong to an active employee
    // (e.g. duplicate registration, or already approved in another tab).
    this.employeeService.checkEmailExists(pending.username).subscribe({
      next: (exists) => {
        if (exists) {
          this.processingIds.delete(pending.id);
          Swal.fire(
            'Duplicate Email',
            `${pending.username} is already used by an active employee. Reject this registration or correct the email first.`,
            'error',
          );
          return;
        }
        this.proceedWithApproval(pending);
      },
      error: () => this.proceedWithApproval(pending), // fail open, addEmployee will still be attempted
    });
  }

  private proceedWithApproval(pending: any) {
    this.employeeService.generateEmployeeId().subscribe({
      next: (newId) => {
        const firstName =
          pending.firstName || (pending.fullName ? pending.fullName.split(' ')[0] : '');
        const lastName =
          pending.lastName ||
          (pending.fullName ? pending.fullName.split(' ').slice(1).join(' ') : '');
        const fullName = `${firstName} ${lastName}`.trim();
        const empData = {
          employeeId: newId,
          firstName: firstName,
          lastName: lastName,
          fullName: fullName,
          email: pending.username,
          department: pending.employeeDetails?.department,
          position: pending.employeeDetails?.position,
          hireDate: pending.employeeDetails?.hireDate,
          employmentStatus: 'active' as const,
          basicSalary: pending.employeeDetails?.basicSalary,
          phoneNumber: pending.employeeDetails?.phoneNumber,
          address: pending.employeeDetails?.address,
          role: 'employee',
          scheduleId: '',
        };
        this.employeeService.addEmployee(empData).subscribe({
          next: (newEmployee) => {
            this.auth.updateUserRole(pending.id, 'employee').subscribe({
              next: () => {
                if (newEmployee.id) {
                  this.createLeaveBalances(newEmployee.id, fullName);
                }
                Swal.fire(
                  'Approved',
                  `${fullName} is now an active employee. ID: ${newId}`,
                  'success',
                );
                this.processingIds.delete(pending.id);
                this.loadEmployees();
                this.loadPending();
              },
              error: () => {
                this.processingIds.delete(pending.id);
                Swal.fire('Error', 'Failed to update user role', 'error');
              },
            });
          },
          error: () => {
            this.processingIds.delete(pending.id);
            Swal.fire('Error', 'Failed to create employee record', 'error');
          },
        });
      },
      error: () => {
        this.processingIds.delete(pending.id);
        Swal.fire('Error', 'Failed to generate employee ID', 'error');
      },
    });
  }

  createLeaveBalances(employeeId: string, employeeName: string) {
    this.leaveTypeService.getActiveLeaveTypes().subscribe({
      next: (types) => {
        const currentYear = new Date().getFullYear();
        types.forEach((type) => {
          if (type.id) {
            const balance = {
              employeeId: employeeId,
              leaveTypeId: type.id,
              leaveTypeName: type.name,
              totalEntitled: type.defaultDays,
              used: 0,
              remaining: type.defaultDays,
              carryOverFromPrevious: 0,
              year: currentYear,
            };
            this.leaveBalanceService.addLeaveBalance(balance).subscribe();
          }
        });
      },
      error: () => console.error('Failed to create leave balances'),
    });
  }

  reject(pending: any) {
    if (this.processingIds.has(pending.id)) return;
    Swal.fire({
      title: 'Reject Registration',
      text: `Reject ${pending.fullName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, reject',
    }).then((result) => {
      if (result.isConfirmed) {
        this.processingIds.add(pending.id);
        this.auth.deleteUser(pending.id).subscribe({
          next: () => {
            this.processingIds.delete(pending.id);
            Swal.fire('Rejected', 'Registration has been rejected.', 'success');
            this.loadPending();
          },
          error: () => {
            this.processingIds.delete(pending.id);
            Swal.fire('Error', 'Failed to reject', 'error');
          },
        });
      }
    });
  }

  viewEmployee(employee: Employee) {
    Swal.fire({
      title: '👤 Employee Details',
      html: `<div style="text-align:left"><p><strong>ID:</strong> ${employee.employeeId}</p>
             <p><strong>Name:</strong> ${employee.fullName}</p>
             <p><strong>Email:</strong> ${employee.email}</p>
             <p><strong>Department:</strong> ${employee.department || 'N/A'}</p>
             <p><strong>Position:</strong> ${employee.position}</p>
             <p><strong>Hire Date:</strong> ${employee.hireDate}</p>
             <p><strong>Status:</strong> ${employee.employmentStatus}</p>
             <p><strong>Salary:</strong> ₱${employee.basicSalary.toLocaleString()}</p>
             <p><strong>Phone:</strong> ${employee.phoneNumber}</p>
             <p><strong>Address:</strong> ${employee.address}</p></div>`,
      icon: 'info',
      confirmButtonColor: '#3085d6',
      width: '500px',
    });
  }

  editEmployee(employee: Employee) {
    this.router.navigate([`/employees/edit/${employee.id}`]);
  }

  deleteEmployee(employee: Employee) {
    Swal.fire({
      title: 'Confirm Delete',
      text: `Delete ${employee.fullName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete',
    }).then((result) => {
      if (result.isConfirmed) {
        this.employeeService.deleteEmployee(employee.id!).subscribe({
          next: () => {
            Swal.fire('Deleted!', 'Employee removed.', 'success');
            this.loadEmployees();
          },
          error: () => Swal.fire('Error', 'Failed to delete', 'error'),
        });
      }
    });
  }

  goToAdd() {
    this.router.navigate(['/employees/add']);
  }
}

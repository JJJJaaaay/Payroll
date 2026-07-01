import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { AttendanceService } from '../../core/services/attendance.service';
import { EmployeeService } from '../../core/services/employee.service';
import { ScheduleService } from '../../core/services/schedule.service';
import { Auth } from '../../core/services/auth';
import { Attendance } from '../../core/interfaces/attendance.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule, InputTextModule, FormsModule],
  template: `
    <div class="attendance-container">
      <div class="header-actions">
        <h2>📅 Attendance Log</h2>
        <div class="action-buttons">
          <button
            pButton
            label="Time In"
            icon="pi pi-sign-in"
            class="p-button-success"
            [disabled]="isProcessing"
            (click)="timeIn()"
          ></button>
          <button
            pButton
            label="Time Out"
            icon="pi pi-sign-out"
            class="p-button-warning"
            [disabled]="isProcessing"
            (click)="timeOut()"
          ></button>
        </div>
      </div>

      <p-card>
        <div class="filter-bar" *ngIf="userRole !== 'employee'">
          <input
            pInputText
            placeholder="Search employee..."
            [(ngModel)]="searchTerm"
            (input)="filterAttendance()"
          />
          <input
            type="date"
            [(ngModel)]="selectedDateStr"
            (change)="filterAttendance()"
            class="p-inputtext date-filter"
          />
        </div>

        <p-table
          [value]="filteredRecords"
          [paginator]="true"
          [rows]="10"
          [rowsPerPageOptions]="[5, 10, 20]"
        >
          <ng-template pTemplate="header">
            <tr>
              <th>Date</th>
              <th>Employee</th>
              <th>Time In</th>
              <th>Time Out</th>
              <th>Total Hours</th>
              <th>Status</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-record>
            <tr>
              <td>{{ record.date }}</td>
              <td>{{ record.employeeName }}</td>
              <td>{{ record.timeIn || '--' }}</td>
              <td>{{ record.timeOut || '--' }}</td>
              <td>{{ record.totalHours }} hrs</td>
              <td>
                <span [class]="'status-badge ' + record.status">{{
                  record.status | titlecase
                }}</span>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </p-card>
    </div>
  `,
  styles: [
    `
      .attendance-container {
        padding: 2rem;
        background: #f0f2f5;
        min-height: calc(100vh - 120px);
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
      .filter-bar {
        display: flex;
        gap: 1rem;
        margin-bottom: 1.5rem;
      }
      .date-filter {
        padding: 0.5rem;
        border-radius: 8px;
        border: 1px solid #ced4da;
      }
      .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 30px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .status-badge.present {
        background: #dcfce7;
        color: #15803d;
      }
      .status-badge.late {
        background: #fee2e2;
        color: #b91c1c;
      }
      .status-badge.absent {
        background: #f1f5f9;
        color: #475569;
      }
      .status-badge.half-day {
        background: #fef9c3;
        color: #854d0e;
      }
    `,
  ],
})
export class AttendanceComponent implements OnInit {
  private attendanceService = inject(AttendanceService);
  private employeeService = inject(EmployeeService);
  private scheduleService = inject(ScheduleService);
  private auth = inject(Auth);

  allRecords: Attendance[] = [];
  filteredRecords: Attendance[] = [];
  searchTerm = '';
  selectedDateStr = '';
  currentUser: any;
  userRole = '';
  currentEmployee: any = null;
  isProcessing = false; // guards Time In / Time Out against rapid double-click duplicate records

  ngOnInit() {
    this.currentUser = this.auth.getUser();
    this.userRole = this.auth.getUserRole();
    this.loadEmployeeRecord();
  }

  loadEmployeeRecord() {
    // Resolve the employees-table record by email for EVERY role, not just
    // 'employee'. Previously, HR staff / dept heads timing in for themselves
    // used this.currentUser.id (the users-table id) directly as employeeId,
    // which is a different id space from the employees collection and broke
    // the "already timed in" lookup, payroll attendance matching, and reports.
    this.employeeService.getEmployees().subscribe({
      next: (employees) => {
        this.currentEmployee = employees.find((emp) => emp.email === this.currentUser.username);
        if (!this.currentEmployee && this.userRole !== 'hr_manager') {
          // hr_manager may legitimately have no employees-table record yet
          // (e.g. seeded admin account) - don't block them from VIEWING the log,
          // just from timing in/out (handled in timeIn/timeOut guards below).
          Swal.fire(
            'No Employee Record',
            'Your account has no linked employee record, so you cannot time in/out. Contact HR to link your account.',
            'warning',
          );
        }
        this.loadAttendance();
      },
      error: () => Swal.fire('Error', 'Failed to load employees', 'error'),
    });
  }

  loadAttendance() {
    this.attendanceService.getAttendance().subscribe({
      next: (data) => {
        let userRecords = data;
        if (this.userRole === 'employee' && this.currentEmployee) {
          userRecords = data.filter((record) => record.employeeId === this.currentEmployee.id);
        }
        this.allRecords = userRecords.sort((a, b) => b.date.localeCompare(a.date));
        this.filterAttendance();
      },
      error: () => Swal.fire('Error', 'Failed to load attendance', 'error'),
    });
  }

  filterAttendance() {
    let filtered = [...this.allRecords];
    if (this.searchTerm && this.userRole !== 'employee') {
      filtered = filtered.filter((r) =>
        r.employeeName.toLowerCase().includes(this.searchTerm.toLowerCase()),
      );
    }
    if (this.selectedDateStr) {
      filtered = filtered.filter((r) => r.date === this.selectedDateStr);
    }
    this.filteredRecords = filtered;
  }

  private timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }

  timeIn() {
    if (this.isProcessing) return; // duplicate-click guard

    if (!this.currentEmployee) {
      Swal.fire(
        'No Employee Record',
        'Your account has no linked employee record. Contact HR.',
        'error',
      );
      return;
    }

    this.isProcessing = true;

    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const currentMinutes = this.timeToMinutes(timeStr);

    // employeeId is now ALWAYS currentEmployee.id (the employees-table id),
    // for every role. Previously, non-'employee' roles used this.currentUser.id
    // (the users-table id) here instead - a different id space entirely, which
    // broke "already timed in" lookups, payroll attendance matching, and reports
    // for any HR staff / dept head clocking their own attendance.
    const employeeId = this.currentEmployee.id;
    const emp = this.currentEmployee;

    if (!emp.scheduleId) {
      this.isProcessing = false;
      Swal.fire('No Schedule', 'No work schedule assigned. Contact HR.', 'error');
      return;
    }

    this.scheduleService.getScheduleById(emp.scheduleId).subscribe({
      next: (sched) => {
        const scheduleStart = this.timeToMinutes(sched.timeIn);
        const minAllowed = scheduleStart - 60;
        if (currentMinutes < minAllowed) {
          this.isProcessing = false;
          Swal.fire(
            'Too Early',
            `Time-in is allowed only from ${this.minutesToTime(minAllowed)} onwards (1 hour before shift start).`,
            'error',
          );
          return;
        }
        let lateMinutes = 0;
        let status: 'present' | 'late' | 'absent' | 'half-day' = 'present';
        const diff = currentMinutes - scheduleStart;
        if (diff > sched.gracePeriod) {
          lateMinutes = diff - sched.gracePeriod;
          status = 'late';
        }
        this.attendanceService.getAttendanceByDate(employeeId, today).subscribe({
          next: (existing) => {
            if (existing.length > 0 && existing[0].timeIn) {
              this.isProcessing = false;
              Swal.fire('Already Timed In', 'You have already timed in today.', 'warning');
              return;
            }
            const newRecord: Attendance = {
              employeeId: employeeId,
              employeeName: emp.fullName,
              date: today,
              timeIn: timeStr,
              timeOut: null,
              totalHours: 0,
              status: status,
              lateMinutes: lateMinutes,
              undertimeMinutes: 0,
            };
            this.attendanceService.addAttendance(newRecord).subscribe({
              next: () => {
                this.isProcessing = false;
                Swal.fire('Timed In', `Time in: ${timeStr}`, 'success');
                this.loadAttendance();
              },
              error: () => {
                this.isProcessing = false;
                Swal.fire('Error', 'Failed to time in', 'error');
              },
            });
          },
          error: () => {
            this.isProcessing = false;
            Swal.fire('Error', 'Failed to check attendance', 'error');
          },
        });
      },
      error: () => {
        this.isProcessing = false;
        Swal.fire('Error', 'Schedule not found', 'error');
      },
    });
  }

  private minutesToTime(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }

  timeOut() {
    if (this.isProcessing) return; // duplicate-click guard

    if (!this.currentEmployee) {
      Swal.fire(
        'No Employee Record',
        'Your account has no linked employee record. Contact HR.',
        'error',
      );
      return;
    }

    this.isProcessing = true;

    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const timeOutStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    // Same fix as timeIn(): always use the employees-table id, for every role.
    const employeeId = this.currentEmployee.id;
    const emp = this.currentEmployee;

    if (!emp.scheduleId) {
      this.isProcessing = false;
      Swal.fire('No Schedule', 'No work schedule assigned.', 'error');
      return;
    }

    this.scheduleService.getScheduleById(emp.scheduleId).subscribe({
      next: (sched) => {
        const scheduleStart = this.timeToMinutes(sched.timeIn);
        const scheduleEnd = this.timeToMinutes(sched.timeOut);
        const outMinutes = this.timeToMinutes(timeOutStr);

        this.attendanceService.getAttendanceByDate(employeeId, today).subscribe({
          next: (existing) => {
            if (existing.length === 0 || !existing[0].timeIn) {
              this.isProcessing = false;
              Swal.fire('Not Timed In', 'You must time in first before timing out.', 'warning');
              return;
            }
            const record = existing[0];
            if (record.timeOut) {
              this.isProcessing = false;
              Swal.fire('Already Timed Out', 'You have already timed out today.', 'warning');
              return;
            }

            const inMinutes = this.timeToMinutes(record.timeIn!);
            let totalMinutes = outMinutes - inMinutes;

            let undertime = 0;
            let status: 'present' | 'late' | 'absent' | 'half-day' = record.status;

            if (totalMinutes < 0) {
              totalMinutes = 0;
            }

            const expectedMinutes = scheduleEnd - scheduleStart;
            if (totalMinutes < expectedMinutes && totalMinutes > 0) {
              undertime = expectedMinutes - totalMinutes;
              status = 'half-day';
            } else if (totalMinutes <= 0) {
              status = 'absent';
            }

            const totalHours = +(totalMinutes / 60).toFixed(2);

            record.timeOut = timeOutStr;
            record.totalHours = totalHours;
            record.undertimeMinutes = undertime;
            record.status = status;

            this.attendanceService.updateAttendance(record.id!, record).subscribe({
              next: () => {
                this.isProcessing = false;
                Swal.fire(
                  'Timed Out',
                  `Time out: ${timeOutStr} | Total: ${totalHours} hrs`,
                  'success',
                );
                this.loadAttendance();
              },
              error: () => {
                this.isProcessing = false;
                Swal.fire('Error', 'Failed to time out', 'error');
              },
            });
          },
          error: () => {
            this.isProcessing = false;
            Swal.fire('Error', 'Failed to check attendance', 'error');
          },
        });
      },
      error: () => {
        this.isProcessing = false;
        Swal.fire('Error', 'Schedule not found', 'error');
      },
    });
  }
}

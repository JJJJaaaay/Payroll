import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ScheduleService } from '../../core/services/schedule.service';
import { Schedule } from '../../core/interfaces/schedule.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-schedule-list',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="list-wrapper">
      <div class="list-container">
        <div class="header-actions">
          <div>
            <h2 class="page-title">⏰ Work Schedule Management</h2>
            <p class="page-subtitle">Define shift schedules for employees</p>
          </div>
          <button
            pButton
            label="Add Schedule"
            icon="pi pi-plus"
            class="p-button-success add-btn"
            (click)="goToAdd()"
          ></button>
        </div>

        <p-card class="table-card">
          <p-table [value]="schedules" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>Name</th>
                <th>Time In</th>
                <th>Time Out</th>
                <th>Break</th>
                <th>Grace Period</th>
                <th>OT Threshold</th>
                <th>Offset</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-sched>
              <tr>
                <td>{{ sched.name }}</td>
                <td>{{ sched.timeIn }}</td>
                <td>{{ sched.timeOut }}</td>
                <td>{{ sched.breakStart }} - {{ sched.breakEnd }}</td>
                <td>{{ sched.gracePeriod }} min</td>
                <td>{{ sched.otThreshold }} min</td>
                <td>{{ sched.offsetPolicy ? 'ON' : 'OFF' }}</td>
                <td>
                  <span [class]="'status-badge ' + sched.status">
                    {{ sched.status === 'active' ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td>
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-button-text"
                    (click)="editSchedule(sched)"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger p-button-text"
                    (click)="deleteSchedule(sched)"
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
export class ScheduleListComponent implements OnInit {
  private scheduleService = inject(ScheduleService);
  private router = inject(Router);
  schedules: Schedule[] = [];

  ngOnInit() {
    this.loadSchedules();
  }

  loadSchedules() {
    this.scheduleService.getSchedules().subscribe({
      next: (data) => (this.schedules = data),
      error: () => Swal.fire('Error', 'Failed to load schedules', 'error'),
    });
  }

  editSchedule(sched: Schedule) {
    this.router.navigate([`/schedules/edit/${sched.id}`]);
  }

  deleteSchedule(sched: Schedule) {
    Swal.fire({
      title: 'Delete Schedule',
      text: `Delete ${sched.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Delete',
    }).then((result) => {
      if (result.isConfirmed) {
        this.scheduleService.deleteSchedule(sched.id!).subscribe({
          next: () => {
            Swal.fire('Deleted', 'Schedule removed', 'success');
            this.loadSchedules();
          },
          error: () => Swal.fire('Error', 'Cannot delete', 'error'),
        });
      }
    });
  }

  goToAdd() {
    this.router.navigate(['/schedules/add']);
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ScheduleService } from '../../core/services/schedule.service';
import { Schedule } from '../../core/interfaces/schedule.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-schedule-form',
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
              <span class="header-title">{{ isEditMode ? 'Edit Schedule' : 'Add Schedule' }}</span>
            </div>
          </ng-template>

          <form #form="ngForm" (ngSubmit)="saveSchedule()">
            <div class="field">
              <label>Shift Name <span class="required">*</span></label>
              <input pInputText [(ngModel)]="schedule.name" name="name" required />
            </div>

            <div class="form-row">
              <div class="field">
                <label>Time In <span class="required">*</span></label>
                <input
                  pInputText
                  type="time"
                  [(ngModel)]="schedule.timeIn"
                  name="timeIn"
                  required
                />
              </div>
              <div class="field">
                <label>Time Out <span class="required">*</span></label>
                <input
                  pInputText
                  type="time"
                  [(ngModel)]="schedule.timeOut"
                  name="timeOut"
                  required
                />
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Break Start</label>
                <input pInputText type="time" [(ngModel)]="schedule.breakStart" name="breakStart" />
              </div>
              <div class="field">
                <label>Break End</label>
                <input pInputText type="time" [(ngModel)]="schedule.breakEnd" name="breakEnd" />
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Grace Period (minutes)</label>
                <input
                  pInputNumber
                  [(ngModel)]="schedule.gracePeriod"
                  name="gracePeriod"
                  mode="decimal"
                  min="0"
                />
              </div>
              <div class="field">
                <label>OT Threshold (minutes)</label>
                <input
                  pInputNumber
                  [(ngModel)]="schedule.otThreshold"
                  name="otThreshold"
                  mode="decimal"
                  min="0"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Offset Policy</label>
                <select
                  [(ngModel)]="schedule.offsetPolicy"
                  name="offsetPolicy"
                  class="p-inputtext custom-select"
                >
                  <option [value]="true">ON</option>
                  <option [value]="false">OFF</option>
                </select>
              </div>
              <div class="field">
                <label>Status</label>
                <select
                  [(ngModel)]="schedule.status"
                  name="status"
                  class="p-inputtext custom-select"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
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
                label="Save Schedule"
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
      .form-buttons {
        display: flex;
        justify-content: flex-end;
        gap: 1rem;
        margin-top: 2rem;
      }
    `,
  ],
})
export class ScheduleFormComponent implements OnInit {
  private scheduleService = inject(ScheduleService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  schedule: Schedule = {
    name: '',
    timeIn: '08:00',
    timeOut: '17:00',
    breakStart: '12:00',
    breakEnd: '13:00',
    gracePeriod: 15,
    otThreshold: 30,
    offsetPolicy: false,
    status: 'active',
  };
  isEditMode = false;
  scheduleId: string | null = null;

  ngOnInit() {
    this.scheduleId = this.route.snapshot.paramMap.get('id');
    if (this.scheduleId) {
      this.isEditMode = true;
      this.scheduleService.getScheduleById(this.scheduleId).subscribe({
        next: (data) => (this.schedule = data),
        error: () => Swal.fire('Error', 'Schedule not found', 'error'),
      });
    }
  }

  saveSchedule() {
    if (this.isEditMode) {
      this.scheduleService.updateSchedule(this.scheduleId!, this.schedule).subscribe({
        next: () => {
          Swal.fire('Updated', 'Schedule updated', 'success');
          this.router.navigate(['/schedules']);
        },
        error: () => Swal.fire('Error', 'Update failed', 'error'),
      });
    } else {
      this.scheduleService.addSchedule(this.schedule).subscribe({
        next: () => {
          Swal.fire('Added', 'Schedule added', 'success');
          this.router.navigate(['/schedules']);
        },
        error: () => Swal.fire('Error', 'Add failed', 'error'),
      });
    }
  }

  cancel() {
    this.router.navigate(['/schedules']);
  }
}

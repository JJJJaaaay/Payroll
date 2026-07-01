import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

interface Holiday {
  id?: string;
  name: string;
  date: string;
  type: 'regular_holiday' | 'special_holiday';
}

@Component({
  selector: 'app-holidays',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, TooltipModule],
  template: `
    <div class="holidays-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">📅 Holiday Calendar</h2>
          <p class="page-subtitle">Manage Philippine holidays per year</p>
        </div>
        <button pButton label="Add Holiday" icon="pi pi-plus" class="p-button-success add-btn" (click)="openModal()"></button>
      </div>

      <!-- Year filter -->
      <div class="year-filter">
        <label>Year:</label>
        <select [(ngModel)]="selectedYear" (change)="filterByYear()" class="p-inputtext">
          <option *ngFor="let y of years" [value]="y">{{ y }}</option>
        </select>
      </div>

      <p-card class="table-card">
        <p-table [value]="filteredHolidays" [paginator]="true" [rows]="15" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th>Holiday Name</th>
              <th>Date</th>
              <th>Day</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-h>
            <tr>
              <td><strong>{{ h.name }}</strong></td>
              <td>{{ h.date }}</td>
              <td>{{ getDayName(h.date) }}</td>
              <td>
                <span [class]="'badge ' + h.type">
                  {{ h.type === 'regular_holiday' ? 'Regular Holiday' : 'Special Holiday' }}
                </span>
              </td>
              <td>
                <button pButton icon="pi pi-pencil" class="p-button-rounded p-button-warning p-button-text" (click)="editHoliday(h)" pTooltip="Edit"></button>
                <button pButton icon="pi pi-trash" class="p-button-rounded p-button-danger p-button-text" (click)="deleteHoliday(h)" pTooltip="Delete"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="5" style="text-align:center;padding:2rem;">No holidays found for {{ selectedYear }}.</td></tr>
          </ng-template>
        </p-table>
      </p-card>

      <!-- Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <span>{{ isEditing ? '✏️ Edit Holiday' : '➕ Add Holiday' }}</span>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>Holiday Name <span class="req">*</span></label>
              <input type="text" [(ngModel)]="form.name" class="p-inputtext full-w" placeholder="e.g. Independence Day" />
              <div class="p-error" *ngIf="formErrors.name">{{ formErrors.name }}</div>
            </div>
            <div class="field">
              <label>Date <span class="req">*</span></label>
              <input type="date" [(ngModel)]="form.date" class="p-inputtext full-w" />
              <div class="p-error" *ngIf="formErrors.date">{{ formErrors.date }}</div>
            </div>
            <div class="field">
              <label>Type <span class="req">*</span></label>
              <select [(ngModel)]="form.type" class="p-inputtext full-w">
                <option value="regular_holiday">Regular Holiday (200% pay)</option>
                <option value="special_holiday">Special Holiday (130% pay)</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button pButton label="Cancel" class="p-button-secondary" (click)="closeModal()"></button>
            <button pButton [label]="isSaving ? 'Saving...' : 'Save'" [disabled]="isSaving" class="p-button-primary" (click)="save()"></button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .holidays-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .add-btn { border-radius: 30px; }
    .year-filter { display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; }
    .year-filter label { font-weight: 600; color: #1e293b; }
    .year-filter select { padding: 0.5rem; border-radius: 8px; border: 1px solid #cbd5e1; }
    .table-card { border-radius: 20px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .badge { padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
    .badge.regular_holiday { background: #fee2e2; color: #dc2626; }
    .badge.special_holiday { background: #fef9c3; color: #ca8a04; }
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; }
    .modal-card { background: white; border-radius: 20px; width: 100%; max-width: 480px; overflow: hidden; }
    .modal-header { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 1.1rem; font-weight: 600; }
    .close-btn { background: none; border: none; color: white; font-size: 1.2rem; cursor: pointer; }
    .modal-body { padding: 1.5rem; }
    .modal-footer { padding: 1rem 1.5rem; display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid #e2e8f0; }
    .field { margin-bottom: 1rem; }
    .field label { display: block; font-weight: 600; color: #1e293b; margin-bottom: 0.4rem; }
    .req { color: #ef4444; }
    .full-w { width: 100%; padding: 0.6rem; border-radius: 8px; border: 1px solid #cbd5e1; box-sizing: border-box; }
    .p-error { color: #ef4444; font-size: 0.85rem; margin-top: 0.25rem; }
  `]
})
export class HolidaysComponent implements OnInit {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:3000';

  holidays: Holiday[] = [];
  filteredHolidays: Holiday[] = [];
  selectedYear = new Date().getFullYear();
  years: number[] = [];
  showModal = false;
  isEditing = false;
  isSaving = false;
  editId: string | null = null;
  formErrors: any = {};

  form: Holiday = this.emptyForm();

  ngOnInit() {
    // Generate year range
    const current = new Date().getFullYear();
    for (let y = current - 1; y <= current + 2; y++) this.years.push(y);
    this.loadHolidays();
  }

  emptyForm(): Holiday {
    return { name: '', date: '', type: 'regular_holiday' };
  }

  loadHolidays() {
    this.http.get<Holiday[]>(`${this.baseUrl}/holidays`).subscribe({
      next: (data) => {
        this.holidays = data.sort((a, b) => a.date.localeCompare(b.date));
        this.filterByYear();
      },
      error: () => Swal.fire('Error', 'Failed to load holidays', 'error')
    });
  }

  filterByYear() {
    this.filteredHolidays = this.holidays.filter(h => h.date.startsWith(String(this.selectedYear)));
  }

  getDayName(date: string): string {
    return new Date(date + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long' });
  }

  openModal() {
    this.form = this.emptyForm();
    this.form.date = `${this.selectedYear}-01-01`;
    this.formErrors = {};
    this.isEditing = false;
    this.editId = null;
    this.showModal = true;
  }

  editHoliday(h: Holiday) {
    this.form = { ...h };
    this.formErrors = {};
    this.isEditing = true;
    this.editId = h.id!;
    this.showModal = true;
  }

  closeModal() { this.showModal = false; }

  validate(): boolean {
    this.formErrors = {};
    if (!this.form.name?.trim()) this.formErrors.name = 'Holiday name is required.';
    if (!this.form.date) this.formErrors.date = 'Date is required.';
    // Check duplicate date+type
    const duplicate = this.holidays.find(h =>
      h.date === this.form.date && h.id !== this.editId
    );
    if (duplicate) this.formErrors.date = `A holiday (${duplicate.name}) already exists on this date.`;
    return Object.keys(this.formErrors).length === 0;
  }

  save() {
    if (!this.validate() || this.isSaving) return;
    this.isSaving = true;
    const call = this.isEditing
      ? this.http.put<Holiday>(`${this.baseUrl}/holidays/${this.editId}`, this.form)
      : this.http.post<Holiday>(`${this.baseUrl}/holidays`, this.form);
    call.subscribe({
      next: () => {
        this.isSaving = false;
        Swal.fire(this.isEditing ? 'Updated' : 'Added', 'Holiday saved.', 'success');
        this.closeModal();
        this.loadHolidays();
      },
      error: () => { this.isSaving = false; Swal.fire('Error', 'Failed to save', 'error'); }
    });
  }

  deleteHoliday(h: Holiday) {
    Swal.fire({
      title: 'Delete Holiday',
      text: `Delete "${h.name}"? This will affect payroll computation.`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', confirmButtonText: 'Delete'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.http.delete(`${this.baseUrl}/holidays/${h.id}`).subscribe({
        next: () => { Swal.fire('Deleted', 'Holiday removed.', 'success'); this.loadHolidays(); },
        error: () => Swal.fire('Error', 'Failed to delete', 'error')
      });
    });
  }
}

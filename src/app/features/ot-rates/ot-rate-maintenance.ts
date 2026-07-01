import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { OtRateService } from '../../core/services/ot-rate.service';
import { OtRate } from '../../core/interfaces/ot-rate.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-ot-rate-maintenance',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, TooltipModule],
  template: `
    <div class="ot-rate-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">📊 OT & Pay Rate Maintenance</h2>
          <p class="page-subtitle">
            Configure OT multipliers and Night Differential rates per day type
          </p>
        </div>
      </div>

      <!-- Info banner -->
      <div class="info-banner">
        <i class="pi pi-info-circle"></i>
        <div>
          <strong>How rates work:</strong>
          OT Rate multiplier is applied to the hourly rate for overtime hours. Night Differential
          (+%) is added for hours worked between <strong>10:00 PM – 6:00 AM</strong>. All rates are
          fully configurable per company.
        </div>
      </div>

      <!-- Rate table -->
      <p-card class="table-card">
        <p-table [value]="rates" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th>Day Type</th>
              <th>Regular Hours Rate</th>
              <th>OT Multiplier</th>
              <th>Night Diff Rate (%)</th>
              <th>Formula Preview</th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-rate let-i="rowIndex">
            <tr>
              <td>
                <span [class]="'day-badge ' + rate.dayType">{{
                  getDayTypeLabel(rate.dayType)
                }}</span>
              </td>
              <td>{{ getBaseRate(rate.dayType) }}</td>
              <td>
                <div *ngIf="editingId !== rate.id">
                  <strong>×{{ rate.otMultiplier }}</strong>
                  <small class="rate-pct"
                    >({{ ((rate.otMultiplier - 1) * 100).toFixed(0) }}% premium)</small
                  >
                </div>
                <input
                  *ngIf="editingId === rate.id"
                  type="number"
                  [(ngModel)]="editForm.otMultiplier"
                  min="1"
                  max="5"
                  step="0.05"
                  class="p-inputtext inline-input"
                />
              </td>
              <td>
                <div *ngIf="editingId !== rate.id">
                  <strong>+{{ rate.nightDiffRate }}%</strong>
                </div>
                <input
                  *ngIf="editingId === rate.id"
                  type="number"
                  [(ngModel)]="editForm.nightDiffRate"
                  min="0"
                  max="100"
                  step="1"
                  class="p-inputtext inline-input"
                />
              </td>
              <td>
                <small class="formula">
                  {{ getFormulaPreview(editingId === rate.id ? editForm : rate) }}
                </small>
              </td>
              <td>
                <div *ngIf="editingId !== rate.id">
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-button-text"
                    (click)="startEdit(rate)"
                    pTooltip="Edit rates"
                  ></button>
                </div>
                <div *ngIf="editingId === rate.id" class="edit-actions">
                  <button
                    pButton
                    icon="pi pi-check"
                    class="p-button-rounded p-button-success p-button-text"
                    [disabled]="isSaving"
                    (click)="saveRate(rate)"
                    pTooltip="Save"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-times"
                    class="p-button-rounded p-button-secondary p-button-text"
                    (click)="cancelEdit()"
                    pTooltip="Cancel"
                  ></button>
                </div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </p-card>

      <p-card class="reference-card">
        <h3 class="ref-title">📋 Reference: DOLE OT Rate Table</h3>
        <p-table [value]="referenceRates" styleClass="p-datatable-sm p-datatable-striped">
          <ng-template pTemplate="header">
            <tr>
              <th>Day Type</th>
              <th>Regular Hours Rate</th>
              <th>OT Rate</th>
              <th>Night Differential (+)</th>
              <th>Formula</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-ref>
            <tr>
              <td>{{ ref.dayType }}</td>
              <td>{{ ref.regularRate }}</td>
              <td>{{ ref.otRate }}</td>
              <td>+10%</td>
              <td>
                <small>{{ ref.formula }}</small>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </p-card>
    </div>
  `,
  styles: [
    `
      .ot-rate-wrapper {
        padding: 1.5rem;
        background: #f5f6fa;
        min-height: 100vh;
      }
      .page-header {
        margin-bottom: 1.5rem;
      }
      .page-title {
        margin: 0;
        font-size: 1.8rem;
        font-weight: 700;
        color: #1e293b;
      }
      .page-subtitle {
        color: #5b6e8c;
        margin: 0;
      }
      .info-banner {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        background: #dbeafe;
        border-radius: 12px;
        padding: 1rem 1.25rem;
        margin-bottom: 1.5rem;
        color: #1e40af;
        font-size: 0.88rem;
      }
      .info-banner i {
        font-size: 1.2rem;
        margin-top: 0.1rem;
        flex-shrink: 0;
      }
      .table-card {
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
        margin-bottom: 1.5rem;
      }
      .day-badge {
        padding: 0.3rem 0.75rem;
        border-radius: 20px;
        font-size: 0.78rem;
        font-weight: 600;
      }
      .day-badge.regular {
        background: #dbeafe;
        color: #1d4ed8;
      }
      .day-badge.restDay {
        background: #fef9c3;
        color: #854d0e;
      }
      .day-badge.specialHoliday {
        background: #fce7f3;
        color: #9d174d;
      }
      .day-badge.regularHoliday {
        background: #fee2e2;
        color: #991b1b;
      }
      .day-badge.doubleHoliday {
        background: #fef3c7;
        color: #92400e;
      }
      .rate-pct {
        color: #64748b;
        margin-left: 0.4rem;
      }
      .inline-input {
        width: 80px;
        padding: 0.4rem;
        border-radius: 6px;
        border: 1px solid #667eea;
      }
      .formula {
        color: #475569;
        font-family: monospace;
      }
      .edit-actions {
        display: flex;
        gap: 0.25rem;
      }
      .reference-card {
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
      }
      .ref-title {
        margin: 0 0 1rem;
        color: #1e293b;
        font-size: 1rem;
      }
      .ref-note {
        color: #64748b;
        font-size: 0.78rem;
        display: block;
        margin-top: 0.75rem;
      }
      @media (max-width: 768px) {
        .info-banner {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class OtRateMaintenanceComponent implements OnInit {
  private otRateService = inject(OtRateService);

  rates: OtRate[] = [];
  editingId: string | null = null;
  isSaving = false;
  editForm = { otMultiplier: 1.25, nightDiffRate: 10 };

  referenceRates = [
    {
      dayType: 'Regular Day',
      regularRate: '100%',
      otRate: '+25% of hourly rate',
      formula: 'Hourly Rate × 1.25 (OT) + 10% ND',
    },
    {
      dayType: 'Rest Day',
      regularRate: '130%',
      otRate: '+30% of 130%',
      formula: 'Hourly Rate × 1.30 × 1.30 + 10% ND',
    },
    {
      dayType: 'Special Holiday',
      regularRate: '130%',
      otRate: '+30% of 130%',
      formula: 'Same as Rest Day',
    },
    {
      dayType: 'Regular Holiday',
      regularRate: '200%',
      otRate: '+30% of 200%',
      formula: 'Hourly Rate × 2.00 × 1.30 + 10% ND',
    },
    {
      dayType: 'Rest Day + Special Holiday',
      regularRate: '150%',
      otRate: '+30% of 150%',
      formula: 'Hourly Rate × 1.50 + 10% ND',
    },
    {
      dayType: 'Rest Day + Regular Holiday',
      regularRate: '260%',
      otRate: '+30% of 260%',
      formula: 'Hourly Rate × 2.60 + 10% ND',
    },
    {
      dayType: 'Double Holiday',
      regularRate: '300%',
      otRate: '+30% of 300%',
      formula: 'Hourly Rate × 3.00 + 10% ND',
    },
  ];

  ngOnInit() {
    this.load();
  }

  load() {
    this.otRateService.getOtRates().subscribe({
      next: (data) => (this.rates = data),
      error: () => Swal.fire('Error', 'Failed to load OT rates', 'error'),
    });
  }

  getDayTypeLabel(dayType: string): string {
    const labels: any = {
      regular: 'Regular Day',
      restDay: 'Rest Day',
      specialHoliday: 'Special Holiday',
      regularHoliday: 'Regular Holiday',
      doubleHoliday: 'Double Holiday',
    };
    return labels[dayType] || dayType;
  }

  getBaseRate(dayType: string): string {
    const baseRates: any = {
      regular: '100%',
      restDay: '130%',
      specialHoliday: '130%',
      regularHoliday: '200%',
      doubleHoliday: '300%',
    };
    return baseRates[dayType] || '100%';
  }

  getFormulaPreview(rate: any): string {
    const ot = rate.otMultiplier?.toFixed(2) || rate.otMultiplier;
    const nd = rate.nightDiffRate || 10;
    return `OT: Hourly × ${ot} | ND: +${nd}% of Hourly`;
  }

  startEdit(rate: OtRate) {
    this.editingId = rate.id!;
    this.editForm = {
      otMultiplier: rate.otMultiplier,
      nightDiffRate: rate.nightDiffRate,
    };
  }

  cancelEdit() {
    this.editingId = null;
  }

  saveRate(rate: OtRate) {
    if (this.isSaving) return;
    if (this.editForm.otMultiplier < 1) {
      Swal.fire('Invalid', 'OT Multiplier must be at least 1.0 (100%).', 'warning');
      return;
    }
    if (this.editForm.nightDiffRate < 0 || this.editForm.nightDiffRate > 100) {
      Swal.fire('Invalid', 'Night Differential rate must be between 0% and 100%.', 'warning');
      return;
    }

    this.isSaving = true;
    const updated: OtRate = {
      ...rate,
      otMultiplier: +this.editForm.otMultiplier,
      nightDiffRate: +this.editForm.nightDiffRate,
      nightDiffMultiplier: +(1 + this.editForm.nightDiffRate / 100).toFixed(4),
    };

    this.otRateService.updateOtRate(rate.id!, updated).subscribe({
      next: () => {
        this.isSaving = false;
        this.editingId = null;
        Swal.fire(
          'Saved',
          `${this.getDayTypeLabel(rate.dayType)} rates updated. Will apply to all future payroll runs.`,
          'success',
        );
        this.load();
      },
      error: () => {
        this.isSaving = false;
        Swal.fire('Error', 'Failed to save rates', 'error');
      },
    });
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ContributionService } from '../../core/services/contribution.service';
import { ContributionBracket } from '../../core/interfaces/contribution.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-contribution-form',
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
              <span class="header-title">{{ isEditMode ? 'Edit Bracket' : 'Add Bracket' }}</span>
            </div>
          </ng-template>

          <form #form="ngForm" (ngSubmit)="save()">
            <div class="field">
              <label>Type</label>
              <select
                [(ngModel)]="contribution.type"
                name="type"
                class="p-inputtext custom-select"
                required
              >
                <option value="sss">SSS</option>
                <option value="philhealth">PhilHealth</option>
                <option value="pagibig">Pag-IBIG</option>
              </select>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Salary From</label>
                <input
                  pInputNumber
                  [(ngModel)]="contribution.salaryFrom"
                  name="salaryFrom"
                  mode="decimal"
                  min="0"
                />
              </div>
              <div class="field">
                <label>Salary To</label>
                <input
                  pInputNumber
                  [(ngModel)]="contribution.salaryTo"
                  name="salaryTo"
                  mode="decimal"
                  min="0"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Employee Share</label>
                <input
                  pInputNumber
                  [(ngModel)]="contribution.employeeShare"
                  name="employeeShare"
                  mode="decimal"
                  min="0"
                />
              </div>
              <div class="field">
                <label>Employer Share</label>
                <input
                  pInputNumber
                  [(ngModel)]="contribution.employerShare"
                  name="employerShare"
                  mode="decimal"
                  min="0"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label>Monthly Contribution</label>
                <input
                  pInputNumber
                  [(ngModel)]="contribution.monthlyContribution"
                  name="monthlyContribution"
                  mode="decimal"
                  min="0"
                />
              </div>
              <div class="field">
                <label>Year</label>
                <input
                  pInputNumber
                  [(ngModel)]="contribution.year"
                  name="year"
                  mode="decimal"
                  min="2000"
                  max="2100"
                />
              </div>
            </div>

            <div *ngIf="duplicateError" class="p-error" style="color: #ef4444; margin-top: 0.5rem;">
              This bracket overlaps with an existing bracket for the same type.
            </div>

            <div class="form-buttons">
              <button
                pButton
                label="Cancel"
                type="button"
                class="p-button-secondary"
                (click)="cancel()"
              ></button>
              <button pButton label="Save" type="submit" class="p-button-primary"></button>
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
      .p-error {
        color: #ef4444;
        font-size: 0.9rem;
        margin-top: 0.5rem;
      }
    `,
  ],
})
export class ContributionFormComponent implements OnInit {
  private contributionService = inject(ContributionService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  contribution: ContributionBracket = {
    type: 'sss',
    salaryFrom: 0,
    salaryTo: 0,
    employeeShare: 0,
    employerShare: 0,
    monthlyContribution: 0,
    year: new Date().getFullYear(),
  };
  isEditMode = false;
  id: string | null = null;
  duplicateError = false;
  allContributions: ContributionBracket[] = [];

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id');
    this.contributionService.getContributions().subscribe({
      next: (data) => {
        this.allContributions = data;
        if (this.id) {
          this.isEditMode = true;
          const found = data.find((c) => c.id === this.id);
          if (found) this.contribution = found;
        }
      },
    });
  }

  checkDuplicate(): boolean {
    this.duplicateError = false;
    const existing = this.allContributions.filter((c) => c.id !== this.id);
    for (const c of existing) {
      if (c.type === this.contribution.type) {
        // Check if salary ranges overlap
        const overlap =
          this.contribution.salaryFrom <= c.salaryTo && this.contribution.salaryTo >= c.salaryFrom;
        if (overlap) {
          this.duplicateError = true;
          return true;
        }
      }
    }
    return false;
  }

  save() {
    if (this.checkDuplicate()) {
      return;
    }
    if (this.isEditMode) {
      this.contributionService.updateContribution(this.id!, this.contribution).subscribe({
        next: () => {
          Swal.fire('Updated', 'Bracket updated', 'success');
          this.router.navigate(['/contributions']);
        },
        error: () => Swal.fire('Error', 'Update failed', 'error'),
      });
    } else {
      this.contributionService.addContribution(this.contribution).subscribe({
        next: () => {
          Swal.fire('Added', 'Bracket added', 'success');
          this.router.navigate(['/contributions']);
        },
        error: () => Swal.fire('Error', 'Add failed', 'error'),
      });
    }
  }

  cancel() {
    this.router.navigate(['/contributions']);
  }
}

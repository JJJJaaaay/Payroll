import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { AllowanceService } from '../../core/services/allowance.service';
import { AllowanceType } from '../../core/interfaces/allowance-type.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-allowances',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, TooltipModule],
  template: `
    <div class="allowances-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">💵 Allowance Types</h2>
          <p class="page-subtitle">Manage allowance types — applied to all employees in payroll</p>
        </div>
        <button pButton label="Add Allowance" icon="pi pi-plus" class="p-button-success add-btn" (click)="openModal()"></button>
      </div>

      <p-card class="table-card">
        <p-table [value]="allowances" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th>Name</th>
              <th>Amount</th>
              <th>Taxable</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-a>
            <tr>
              <td><strong>{{ a.name }}</strong></td>
              <td>{{ a.amount | currency:'PHP':'symbol':'1.2-2' }}</td>
              <td>
                <span [class]="'badge ' + (a.isTaxable ? 'taxable' : 'nontaxable')">
                  {{ a.isTaxable ? 'Taxable' : 'Non-Taxable' }}
                </span>
              </td>
              <td><span [class]="'badge ' + a.status">{{ a.status }}</span></td>
              <td>
                <button pButton icon="pi pi-pencil" class="p-button-rounded p-button-warning p-button-text" (click)="edit(a)" pTooltip="Edit"></button>
                <button pButton [icon]="a.status === 'active' ? 'pi pi-eye-slash' : 'pi pi-eye'"
                  class="p-button-rounded p-button-secondary p-button-text"
                  (click)="toggleStatus(a)" [pTooltip]="a.status === 'active' ? 'Deactivate' : 'Activate'"></button>
                <button pButton icon="pi pi-trash" class="p-button-rounded p-button-danger p-button-text" (click)="deleteAllowance(a)" pTooltip="Delete"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="5" style="text-align:center;padding:2rem;">No allowance types found.</td></tr>
          </ng-template>
        </p-table>
      </p-card>

      <!-- Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <span>{{ isEditing ? '✏️ Edit Allowance' : '➕ Add Allowance' }}</span>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>Allowance Name <span class="req">*</span></label>
              <input type="text" [(ngModel)]="form.name" class="p-inputtext full-w" placeholder="e.g. Transport Allowance" />
              <div class="p-error" *ngIf="formErrors.name">{{ formErrors.name }}</div>
            </div>
            <div class="field">
              <label>Amount (₱) <span class="req">*</span></label>
              <input type="number" [(ngModel)]="form.amount" min="0" class="p-inputtext full-w" />
              <div class="p-error" *ngIf="formErrors.amount">{{ formErrors.amount }}</div>
            </div>
            <div class="field">
              <label>Taxable?</label>
              <div class="toggle-row">
                <input type="checkbox" [(ngModel)]="form.isTaxable" id="taxable" />
                <label for="taxable" class="toggle-label">
                  {{ form.isTaxable ? 'Yes — included in taxable income' : 'No — excluded from withholding tax' }}
                </label>
              </div>
            </div>
            <div class="field">
              <label>Status</label>
              <select [(ngModel)]="form.status" class="p-inputtext full-w">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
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
    .allowances-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .add-btn { border-radius: 30px; }
    .table-card { border-radius: 20px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .badge { padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
    .badge.active { background: #dcfce7; color: #16a34a; }
    .badge.inactive { background: #f1f5f9; color: #64748b; }
    .badge.taxable { background: #fee2e2; color: #dc2626; }
    .badge.nontaxable { background: #dbeafe; color: #2563eb; }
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
    .toggle-row { display: flex; align-items: center; gap: 0.75rem; }
    .toggle-label { font-weight: 400; color: #64748b; margin-bottom: 0; }
    .p-error { color: #ef4444; font-size: 0.85rem; margin-top: 0.25rem; }
  `]
})
export class AllowancesComponent implements OnInit {
  private allowanceService = inject(AllowanceService);

  allowances: AllowanceType[] = [];
  showModal = false;
  isEditing = false;
  isSaving = false;
  editId: string | null = null;
  formErrors: any = {};
  form: AllowanceType = this.emptyForm();

  ngOnInit() { this.load(); }

  emptyForm(): AllowanceType {
    return { name: '', isTaxable: false, amount: 0, status: 'active' };
  }

  load() {
    this.allowanceService.getAllowances().subscribe({
      next: (data) => this.allowances = data,
      error: () => Swal.fire('Error', 'Failed to load allowances', 'error')
    });
  }

  openModal() {
    this.form = this.emptyForm();
    this.formErrors = {};
    this.isEditing = false;
    this.editId = null;
    this.showModal = true;
  }

  edit(a: AllowanceType) {
    this.form = { ...a };
    this.formErrors = {};
    this.isEditing = true;
    this.editId = a.id!;
    this.showModal = true;
  }

  closeModal() { this.showModal = false; }

  validate(): boolean {
    this.formErrors = {};
    if (!this.form.name?.trim()) this.formErrors.name = 'Name is required.';
    if (this.form.amount < 0) this.formErrors.amount = 'Amount cannot be negative.';
    const dup = this.allowances.find(a => a.name.toLowerCase() === this.form.name.toLowerCase() && a.id !== this.editId);
    if (dup) this.formErrors.name = 'An allowance with this name already exists.';
    return Object.keys(this.formErrors).length === 0;
  }

  save() {
    if (!this.validate() || this.isSaving) return;
    this.isSaving = true;
    const call = this.isEditing
      ? this.allowanceService.updateAllowance(this.editId!, this.form)
      : this.allowanceService.addAllowance(this.form);
    call.subscribe({
      next: () => {
        this.isSaving = false;
        Swal.fire(this.isEditing ? 'Updated' : 'Added', 'Allowance saved.', 'success');
        this.closeModal();
        this.load();
      },
      error: () => { this.isSaving = false; Swal.fire('Error', 'Failed to save', 'error'); }
    });
  }

  toggleStatus(a: AllowanceType) {
    const newStatus = a.status === 'active' ? 'inactive' : 'active';
    this.allowanceService.updateAllowance(a.id!, { ...a, status: newStatus }).subscribe({
      next: () => this.load(),
      error: () => Swal.fire('Error', 'Failed to update status', 'error')
    });
  }

  deleteAllowance(a: AllowanceType) {
    Swal.fire({
      title: 'Delete Allowance',
      text: `Delete "${a.name}"? This will affect payroll computation.`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', confirmButtonText: 'Delete'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.allowanceService.deleteAllowance(a.id!).subscribe({
        next: () => { Swal.fire('Deleted', 'Allowance removed.', 'success'); this.load(); },
        error: () => Swal.fire('Error', 'Failed to delete', 'error')
      });
    });
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-leave-type-list',
  imports: [FormsModule, RouterLink, StatusBadge, ConfirmDialog],
  templateUrl: './leave-type-list.html',
  styleUrl: './leave-type-list.css'
})
export class LeaveTypeList {
  private service = inject(LeaveTypeService);

  leaveTypes = signal<LeaveType[]>([]);
  search = signal('');
  loading = signal(true);
  error = signal('');
  selected = signal<LeaveType | null>(null);
  toDelete = signal<LeaveType | null>(null);

  filtered = computed(() => {
    const term = this.search().toLowerCase().trim();
    if (!term) {
      return this.leaveTypes();
    }
    return this.leaveTypes().filter(t =>
      t.leaveCode.toLowerCase().includes(term) ||
      t.leaveName.toLowerCase().includes(term)
    );
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.service.getAll().subscribe({
      next: data => {
        this.leaveTypes.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  confirmDelete() {
    const item = this.toDelete();
    if (!item || item.leaveTypeId == null) {
      return;
    }
    this.service.delete(item.leaveTypeId).subscribe({
      next: () => {
        this.toDelete.set(null);
        this.selected.set(null);
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.toDelete.set(null);
        this.error.set(errorMessage(err));
      }
    });
  }
}
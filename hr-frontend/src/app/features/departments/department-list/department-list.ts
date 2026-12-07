import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DepartmentService } from '../../../core/services/department.service';
import { Department } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-department-list',
  imports: [FormsModule, RouterLink, StatusBadge, ConfirmDialog],
  templateUrl: './department-list.html',
  styleUrl: './department-list.css'
})
export class DepartmentList {
  private service = inject(DepartmentService);

  departments = signal<Department[]>([]);
  search = signal('');
  loading = signal(true);
  error = signal('');
  selected = signal<Department | null>(null);
  toDelete = signal<Department | null>(null);

  filtered = computed(() => {
    const term = this.search().toLowerCase().trim();
    if (!term) {
      return this.departments();
    }
    return this.departments().filter(d =>
      d.departmentCode.toLowerCase().includes(term) ||
      d.departmentName.toLowerCase().includes(term) ||
      (d.location ?? '').toLowerCase().includes(term)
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
        this.departments.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  confirmDelete() {
    const dept = this.toDelete();
    if (!dept || dept.departmentId == null) {
      return;
    }
    this.service.delete(dept.departmentId).subscribe({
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
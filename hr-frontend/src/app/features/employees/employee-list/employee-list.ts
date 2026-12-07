import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';
import { DepartmentService } from '../../../core/services/department.service';
import { Department, Employee } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-employee-list',
  imports: [FormsModule, RouterLink, StatusBadge, ConfirmDialog],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css'
})
export class EmployeeList {
  private service = inject(EmployeeService);
  private departmentService = inject(DepartmentService);

  employees = signal<Employee[]>([]);
  departments = signal<Department[]>([]);
  search = signal('');
  statusFilter = signal('');
  loading = signal(true);
  error = signal('');
  toDeactivate = signal<Employee | null>(null);

  deptNames = computed(() => {
    const map = new Map<number, string>();
    this.departments().forEach(d => {
      if (d.departmentId != null) {
        map.set(d.departmentId, d.departmentName);
      }
    });
    return map;
  });

  filtered = computed(() => {
    const term = this.search().toLowerCase().trim();
    const status = this.statusFilter();
    return this.employees().filter(e => {
      const matchesStatus = !status || e.status === status;
      const text = `${e.employeeCode} ${e.firstName} ${e.lastName} ${e.email} ${e.designation}`.toLowerCase();
      return matchesStatus && (!term || text.includes(term));
    });
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      employees: this.service.getAll(),
      departments: this.departmentService.getAll()
    }).subscribe({
      next: result => {
        this.employees.set(result.employees);
        this.departments.set(result.departments);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  confirmDeactivate() {
    const emp = this.toDeactivate();
    if (!emp || emp.employeeId == null) {
      return;
    }
    this.service.update(emp.employeeId, { ...emp, status: 'Inactive' }).subscribe({
      next: () => {
        this.toDeactivate.set(null);
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.toDeactivate.set(null);
        this.error.set(errorMessage(err));
      }
    });
  }
}
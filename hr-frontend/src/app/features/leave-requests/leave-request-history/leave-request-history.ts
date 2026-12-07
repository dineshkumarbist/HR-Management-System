import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { LeaveRequestService } from '../../../core/services/leave-request.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { Employee, LeaveRequest, LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-leave-request-history',
  imports: [FormsModule, RouterLink, StatusBadge, ConfirmDialog],
  templateUrl: './leave-request-history.html',
  styleUrl: './leave-request-history.css'
})
export class LeaveRequestHistory {
  private service = inject(LeaveRequestService);
  private employeeService = inject(EmployeeService);
  private leaveTypeService = inject(LeaveTypeService);

  requests = signal<LeaveRequest[]>([]);
  employees = signal<Employee[]>([]);
  leaveTypes = signal<LeaveType[]>([]);
  employeeFilter = signal(0);
  statusFilter = signal('');
  loading = signal(true);
  error = signal('');
  message = signal('');
  selected = signal<LeaveRequest | null>(null);
  toCancel = signal<LeaveRequest | null>(null);

  filtered = computed(() => {
    const emp = this.employeeFilter();
    const status = this.statusFilter();
    return this.requests()
      .filter(r => (!emp || r.employeeId === emp) && (!status || r.status === status))
      .sort((a, b) => b.fromDate.localeCompare(a.fromDate));
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      requests: this.service.getAll(),
      employees: this.employeeService.getAll(),
      leaveTypes: this.leaveTypeService.getAll()
    }).subscribe({
      next: r => {
        this.requests.set(r.requests);
        this.employees.set(r.employees);
        this.leaveTypes.set(r.leaveTypes);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  employeeName(id: number): string {
    const e = this.employees().find(x => x.employeeId === id);
    return e ? `${e.firstName} ${e.lastName}` : '-';
  }

  leaveTypeName(id: number): string {
    return this.leaveTypes().find(t => t.leaveTypeId === id)?.leaveName ?? '-';
  }

  confirmCancel() {
    const req = this.toCancel();
    if (!req || req.leaveRequestId == null) {
      return;
    }
    this.service.update(req.leaveRequestId, { ...req, status: 'Cancelled' }).subscribe({
      next: () => {
        this.toCancel.set(null);
        this.selected.set(null);
        this.message.set('Leave request cancelled.');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.toCancel.set(null);
        this.error.set(errorMessage(err));
      }
    });
  }
}
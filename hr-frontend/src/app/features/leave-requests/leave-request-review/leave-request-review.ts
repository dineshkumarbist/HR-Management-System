import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { LeaveRequestService } from '../../../core/services/leave-request.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { Employee, LeaveRequest, LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';

type Decision = 'Approved' | 'Rejected';

@Component({
  selector: 'app-leave-request-review',
  imports: [FormsModule],
  templateUrl: './leave-request-review.html',
  styleUrl: './leave-request-review.css'
})
export class LeaveRequestReview {
  private service = inject(LeaveRequestService);
  private employeeService = inject(EmployeeService);
  private leaveTypeService = inject(LeaveTypeService);

  requests = signal<LeaveRequest[]>([]);
  employees = signal<Employee[]>([]);
  leaveTypes = signal<LeaveType[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  message = signal('');

  reviewing = signal<{ request: LeaveRequest; decision: Decision } | null>(null);
  reviewedBy = signal('');
  remarks = signal('');
  reviewError = signal('');

  pending = computed(() =>
    this.requests()
      .filter(r => r.status === 'Pending')
      .sort((a, b) => a.fromDate.localeCompare(b.fromDate))
  );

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

  startReview(request: LeaveRequest, decision: Decision) {
    this.reviewing.set({ request, decision });
    this.remarks.set('');
    this.reviewError.set('');
    this.message.set('');
  }

  closeReview() {
    this.reviewing.set(null);
  }

  submitReview() {
    const current = this.reviewing();
    if (!current || current.request.leaveRequestId == null) {
      return;
    }
    const by = this.reviewedBy().trim();
    const remarks = this.remarks().trim();

    if (!by) {
      this.reviewError.set('Reviewer name is required.');
      return;
    }
    if (by.length > 100) {
      this.reviewError.set('Reviewer name must be at most 100 characters.');
      return;
    }
    if (current.decision === 'Rejected' && !remarks) {
      this.reviewError.set('Remarks are required when rejecting a request.');
      return;
    }
    if (remarks.length > 255) {
      this.reviewError.set('Remarks must be at most 255 characters.');
      return;
    }

    this.saving.set(true);
    this.reviewError.set('');
    this.service
      .update(current.request.leaveRequestId, {
        ...current.request,
        status: current.decision,
        reviewedBy: by,
        reviewRemarks: remarks
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.reviewing.set(null);
          this.message.set(`Request ${current.decision.toLowerCase()} successfully.`);
          this.load();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.reviewError.set(errorMessage(err));
        }
      });
  }
}

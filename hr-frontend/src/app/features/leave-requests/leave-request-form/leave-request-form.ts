import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { LeaveRequestService } from '../../../core/services/leave-request.service';
import { Employee, LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { daysBetween } from '../../../core/helpers';

function dateRange(group: AbstractControl): ValidationErrors | null {
  const from = group.get('fromDate')?.value;
  const to = group.get('toDate')?.value;
  return from && to && to < from ? { dateRange: true } : null;
}

@Component({
  selector: 'app-leave-request-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './leave-request-form.html',
  styleUrl: './leave-request-form.css'
})
export class LeaveRequestForm {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private service = inject(LeaveRequestService);
  private employeeService = inject(EmployeeService);
  private leaveTypeService = inject(LeaveTypeService);

  employees = signal<Employee[]>([]);
  leaveTypes = signal<LeaveType[]>([]);
  saving = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group(
    {
      employeeId: [0, [Validators.min(1)]],
      leaveTypeId: [0, [Validators.min(1)]],
      fromDate: ['', [Validators.required]],
      toDate: ['', [Validators.required]],
      reason: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]]
    },
    { validators: dateRange }
  );

  private values = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  requestedDays = computed(() => {
    const v = this.values();
    return daysBetween(v.fromDate ?? '', v.toDate ?? '');
  });

  constructor() {
    forkJoin({
      employees: this.employeeService.getAll(),
      leaveTypes: this.leaveTypeService.getAll()
    }).subscribe({
      next: r => {
        this.employees.set(r.employees.filter(e => e.status === 'Active'));
        this.leaveTypes.set(r.leaveTypes.filter(t => t.active));
      },
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err))
    });
  }

  fieldError(name: string): string {
    const control = this.form.get(name);
    if (!control || !control.touched) {
      return '';
    }
    if (name === 'toDate' && this.form.hasError('dateRange')) {
      return 'To date cannot be before From date.';
    }
    if (!control.errors) {
      return '';
    }
    if (control.errors['required']) return 'This field is required.';
    if (control.errors['min']) {
      return name === 'employeeId' ? 'Please select an employee.' : 'Please select a leave type.';
    }
    if (control.errors['minlength']) return `Minimum ${control.errors['minlength'].requiredLength} characters.`;
    if (control.errors['maxlength']) return `Maximum ${control.errors['maxlength'].requiredLength} characters.`;
    return 'Invalid value.';
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');

    const v = this.form.getRawValue();
    this.service
      .create({
        employeeId: v.employeeId,
        leaveTypeId: v.leaveTypeId,
        fromDate: v.fromDate,
        toDate: v.toDate,
        totalDays: this.requestedDays(),
        reason: v.reason,
        status: 'Pending'
      })
      .subscribe({
        next: () => this.router.navigate(['/leave-requests/history']),
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(errorMessage(err));
        }
      });
  }
}
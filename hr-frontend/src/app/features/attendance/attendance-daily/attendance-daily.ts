import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AttendanceService } from '../../../core/services/attendance.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { Attendance, Employee } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { ATTENDANCE_STATUSES, todayString } from '../../../core/helpers';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

function timeOrder(group: AbstractControl): ValidationErrors | null {
  const inTime = group.get('checkIn')?.value;
  const outTime = group.get('checkOut')?.value;
  return inTime && outTime && outTime <= inTime ? { timeOrder: true } : null;
}

@Component({
  selector: 'app-attendance-daily',
  imports: [FormsModule, ReactiveFormsModule, StatusBadge, ConfirmDialog],
  templateUrl: './attendance-daily.html',
  styleUrl: './attendance-daily.css'
})
export class AttendanceDaily {
  private fb = inject(FormBuilder);
  private service = inject(AttendanceService);
  private employeeService = inject(EmployeeService);

  readonly statuses = ATTENDANCE_STATUSES;
  readonly today = todayString();

  employees = signal<Employee[]>([]);
  records = signal<Attendance[]>([]);
  selectedDate = signal(todayString());
  editingId = signal<number | null>(null);
  toDelete = signal<Attendance | null>(null);
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  message = signal('');

  form = this.fb.nonNullable.group(
    {
      employeeId: [0, [Validators.min(1)]],
      attendanceStatus: ['Present', [Validators.required]],
      checkIn: [''],
      checkOut: [''],
      remarks: ['', [Validators.maxLength(255)]]
    },
    { validators: timeOrder }
  );

  activeEmployees = computed(() => this.employees().filter(e => e.status === 'Active'));

  selectableEmployees = computed(() =>
    this.editingId() ? this.employees() : this.activeEmployees()
  );

  dayRecords = computed(() =>
    this.records().filter(r => r.attendanceDate === this.selectedDate())
  );

  summary = computed(() =>
    this.statuses.map(status => ({
      status,
      count: this.dayRecords().filter(r => r.attendanceStatus === status).length
    }))
  );

  notMarked = computed(() => {
    const marked = new Set(this.dayRecords().map(r => r.employeeId));
    return this.activeEmployees().filter(e => !marked.has(e.employeeId as number)).length;
  });

  constructor() {
    forkJoin({
      employees: this.employeeService.getAll(),
      records: this.service.getAll()
    }).subscribe({
      next: r => {
        this.employees.set(r.employees);
        this.records.set(r.records);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  loadRecords() {
    this.service.getAll().subscribe({
      next: data => this.records.set(data),
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err))
    });
  }

  employeeLabel(id: number): string {
    const e = this.employees().find(x => x.employeeId === id);
    return e ? `${e.employeeCode} - ${e.firstName} ${e.lastName}` : '-';
  }

  onDateChange(value: string) {
    this.selectedDate.set(value);
    this.error.set('');
    this.message.set('');
    this.resetForm();
  }

  resetForm() {
    this.editingId.set(null);
    this.form.controls.employeeId.enable();
    this.form.reset({
      employeeId: 0,
      attendanceStatus: 'Present',
      checkIn: '',
      checkOut: '',
      remarks: ''
    });
  }

  edit(r: Attendance) {
    this.editingId.set(r.attendanceId ?? null);
    this.error.set('');
    this.message.set('');
    this.form.controls.employeeId.disable();
    this.form.patchValue({
      employeeId: r.employeeId,
      attendanceStatus: r.attendanceStatus,
      checkIn: r.checkIn ? r.checkIn.slice(0, 5) : '',
      checkOut: r.checkOut ? r.checkOut.slice(0, 5) : '',
      remarks: r.remarks ?? ''
    });
  }

  fieldError(name: string): string {
    const control = this.form.get(name);
    if (!control || !control.touched) {
      return '';
    }
    if (name === 'checkOut' && this.form.hasError('timeOrder')) {
      return 'Check-out must be after check-in.';
    }
    if (!control.errors) {
      return '';
    }
    if (control.errors['required']) return 'This field is required.';
    if (control.errors['min']) return 'Please select an employee.';
    if (control.errors['maxlength']) return `Maximum ${control.errors['maxlength'].requiredLength} characters.`;
    return 'Invalid value.';
  }

  save() {
    this.message.set('');
    const date = this.selectedDate();
    if (!date) {
      this.error.set('Select an attendance date.');
      return;
    }
    if (date > this.today) {
      this.error.set('Attendance date cannot be in the future.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const v = this.form.getRawValue();
    const body: Attendance = {
      employeeId: v.employeeId,
      attendanceDate: date,
      checkIn: v.checkIn || undefined,
      checkOut: v.checkOut || undefined,
      attendanceStatus: v.attendanceStatus,
      remarks: v.remarks || undefined
    };

    const id = this.editingId();
    const request = id ? this.service.update(id, body) : this.service.create(body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set(id ? 'Attendance updated.' : 'Attendance saved.');
        this.resetForm();
        this.loadRecords();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      }
    });
  }

  confirmDelete() {
    const r = this.toDelete();
    if (!r || r.attendanceId == null) {
      return;
    }
    this.service.delete(r.attendanceId).subscribe({
      next: () => {
        this.toDelete.set(null);
        this.message.set('Attendance record deleted.');
        this.resetForm();
        this.loadRecords();
      },
      error: (err: HttpErrorResponse) => {
        this.toDelete.set(null);
        this.error.set(errorMessage(err));
      }
    });
  }
}
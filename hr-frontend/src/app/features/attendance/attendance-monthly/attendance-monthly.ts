import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AttendanceService } from '../../../core/services/attendance.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { LeaveRequestService } from '../../../core/services/leave-request.service';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { Attendance, Employee, LeaveRequest, LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { ATTENDANCE_STATUSES, currentMonthString, monthRange } from '../../../core/helpers';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

@Component({
  selector: 'app-attendance-monthly',
  imports: [FormsModule, StatusBadge],
  templateUrl: './attendance-monthly.html',
  styleUrl: './attendance-monthly.css'
})
export class AttendanceMonthly {
  private attendanceService = inject(AttendanceService);
  private employeeService = inject(EmployeeService);
  private leaveRequestService = inject(LeaveRequestService);
  private leaveTypeService = inject(LeaveTypeService);

  readonly statuses = ATTENDANCE_STATUSES;

  employees = signal<Employee[]>([]);
  attendance = signal<Attendance[]>([]);
  leaves = signal<LeaveRequest[]>([]);
  leaveTypes = signal<LeaveType[]>([]);
  employeeId = signal(0);
  month = signal(currentMonthString());
  loading = signal(true);
  error = signal('');

  employee = computed(() => this.employees().find(e => e.employeeId === this.employeeId()) ?? null);

  monthAttendance = computed(() => {
    const id = this.employeeId();
    const month = this.month();
    if (!id || !month) {
      return [];
    }
    return this.attendance()
      .filter(a => a.employeeId === id && a.attendanceDate.startsWith(month))
      .sort((a, b) => a.attendanceDate.localeCompare(b.attendanceDate));
  });

  summary = computed(() =>
    this.statuses.map(status => ({
      status,
      count: this.monthAttendance().filter(a => a.attendanceStatus === status).length
    }))
  );

  monthLeaves = computed(() => {
    const id = this.employeeId();
    const range = monthRange(this.month());
    if (!id || !range) {
      return [];
    }
    return this.leaves()
      .filter(l => l.employeeId === id && l.fromDate <= range.end && l.toDate >= range.start)
      .sort((a, b) => a.fromDate.localeCompare(b.fromDate));
  });

  constructor() {
    forkJoin({
      employees: this.employeeService.getAll(),
      attendance: this.attendanceService.getAll(),
      leaves: this.leaveRequestService.getAll(),
      leaveTypes: this.leaveTypeService.getAll()
    }).subscribe({
      next: r => {
        this.employees.set(r.employees);
        this.attendance.set(r.attendance);
        this.leaves.set(r.leaves);
        this.leaveTypes.set(r.leaveTypes);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  leaveTypeName(id: number): string {
    return this.leaveTypes().find(t => t.leaveTypeId === id)?.leaveName ?? '-';
  }
}
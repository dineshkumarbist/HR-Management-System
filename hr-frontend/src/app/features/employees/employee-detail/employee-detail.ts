import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';
import { DepartmentService } from '../../../core/services/department.service';
import { LeaveRequestService } from '../../../core/services/leave-request.service';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { AttendanceService } from '../../../core/services/attendance.service';
import { Attendance, Employee, LeaveRequest, LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { daysBetween, todayString } from '../../../core/helpers';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

const PALETTE = ['#A855F7', '#C1F83C', '#FF4FA3', '#38BDF8', '#FF7954'];

@Component({
  selector: 'app-employee-detail',
  imports: [RouterLink, StatusBadge],
  templateUrl: './employee-detail.html',
  styleUrl: './employee-detail.css'
})
export class EmployeeDetail {
  private route = inject(ActivatedRoute);
  private employeeService = inject(EmployeeService);
  private departmentService = inject(DepartmentService);
  private leaveRequestService = inject(LeaveRequestService);
  private leaveTypeService = inject(LeaveTypeService);
  private attendanceService = inject(AttendanceService);

  readonly year = todayString().slice(0, 4);

  employee = signal<Employee | null>(null);
  departmentName = signal('-');
  leaves = signal<LeaveRequest[]>([]);
  leaveTypes = signal<LeaveType[]>([]);
  attendance = signal<Attendance[]>([]);
  loading = signal(true);
  error = signal('');

  // Approved days used per active leave type in the current year
  balances = computed(() => {
    const start = `${this.year}-01-01`;
    const end = `${this.year}-12-31`;
    return this.leaveTypes()
      .filter(t => t.active)
      .map((t, i) => {
        const used = this.leaves()
          .filter(l => l.status === 'Approved' && l.leaveTypeId === t.leaveTypeId)
          .reduce(
            (sum, l) =>
              sum +
              daysBetween(l.fromDate > start ? l.fromDate : start, l.toDate < end ? l.toDate : end),
            0
          );
        const quota = Number(t.annualQuota);
        return {
          name: t.leaveName,
          used,
          quota,
          left: Math.max(0, quota - used),
          pct: quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0,
          color: PALETTE[i % PALETTE.length]
        };
      });
  });

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    forkJoin({
      employee: this.employeeService.getById(id),
      departments: this.departmentService.getAll(),
      leaves: this.leaveRequestService.getAll(),
      leaveTypes: this.leaveTypeService.getAll(),
      attendance: this.attendanceService.getAll()
    }).subscribe({
      next: r => {
        this.employee.set(r.employee);
        this.departmentName.set(
          r.departments.find(d => d.departmentId === r.employee.departmentId)?.departmentName ?? '-'
        );
        this.leaveTypes.set(r.leaveTypes);
        this.leaves.set(
          r.leaves
            .filter(l => l.employeeId === id)
            .sort((a, b) => b.fromDate.localeCompare(a.fromDate))
        );
        this.attendance.set(
          r.attendance
            .filter(a => a.employeeId === id)
            .sort((a, b) => b.attendanceDate.localeCompare(a.attendanceDate))
            .slice(0, 10)
        );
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
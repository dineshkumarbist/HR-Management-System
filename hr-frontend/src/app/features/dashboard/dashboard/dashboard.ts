import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';
import { DepartmentService } from '../../../core/services/department.service';
import { LeaveRequestService } from '../../../core/services/leave-request.service';
import { LeaveTypeService } from '../../../core/services/leave-type.service';
import { AttendanceService } from '../../../core/services/attendance.service';
import { Attendance, Department, Employee, LeaveRequest, LeaveType } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';
import { ATTENDANCE_STATUSES, daysBetween, monthRange, todayString } from '../../../core/helpers';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { CountUp } from '../../../shared/count-up/count-up';

const PALETTE = ['#A855F7', '#C1F83C', '#FF4FA3', '#38BDF8', '#FF7954'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const OUTCOMES = ['Approved', 'Pending', 'Rejected', 'Cancelled'];
const OUTCOME_COLORS: Record<string, string> = {
  Approved: '#C1F83C',
  Pending: '#FF7954',
  Rejected: '#FF3B3B',
  Cancelled: '#6B6B6B'
};

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, StatusBadge, CountUp],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  private employeeService = inject(EmployeeService);
  private departmentService = inject(DepartmentService);
  private leaveRequestService = inject(LeaveRequestService);
  private leaveTypeService = inject(LeaveTypeService);
  private attendanceService = inject(AttendanceService);

  readonly today = todayString();
  readonly year = this.today.slice(0, 4);
  private readonly yearStart = `${this.year}-01-01`;
  private readonly yearEnd = `${this.year}-12-31`;

  employees = signal<Employee[]>([]);
  departments = signal<Department[]>([]);
  leaves = signal<LeaveRequest[]>([]);
  leaveTypes = signal<LeaveType[]>([]);
  attendance = signal<Attendance[]>([]);
  loading = signal(true);
  error = signal('');

  // 0 = whole organisation (HR view), otherwise an employee id
  viewAs = signal(0);

  activeEmployees = computed(() => this.employees().filter(e => e.status === 'Active'));
  selectedEmployee = computed(
    () => this.employees().find(e => e.employeeId === this.viewAs()) ?? null
  );

  scopeLeaves = computed(() => {
    const id = this.viewAs();
    return id ? this.leaves().filter(l => l.employeeId === id) : this.leaves();
  });

  // ---------- Leave balance (current calendar year) ----------
  private approved = computed(() => this.scopeLeaves().filter(l => l.status === 'Approved'));

  approvedDays = computed(() => this.sumDays(this.approved(), this.yearStart, this.yearEnd));
  takenDays = computed(() => this.sumDays(this.approved(), this.yearStart, this.today));
  bookedDays = computed(() => Math.max(0, this.approvedDays() - this.takenDays()));

  quotaTotal = computed(() => {
    const perPerson = this.leaveTypes()
      .filter(t => t.active)
      .reduce((sum, t) => sum + Number(t.annualQuota), 0);
    return this.viewAs() ? perPerson : perPerson * this.activeEmployees().length;
  });

  availableDays = computed(() => Math.max(0, this.quotaTotal() - this.approvedDays()));
  usedPct = computed(() => this.pct(this.approvedDays(), this.quotaTotal()));
  takenPct = computed(() => this.pct(this.takenDays(), this.quotaTotal()));

  // ---------- Requests ----------
  totalRequests = computed(() => this.scopeLeaves().length);
  pending = computed(() =>
    this.scopeLeaves()
      .filter(l => l.status === 'Pending')
      .sort((a, b) => a.fromDate.localeCompare(b.fromDate))
  );
  pendingCount = computed(() => this.pending().length);
  overdue = computed(() => this.pending().filter(l => l.fromDate <= this.today).length);
  approvedCount = computed(() => this.approved().length);
  pendingPct = computed(() => this.pct(this.pendingCount(), this.totalRequests()));
  approvedPct = computed(() => this.pct(this.approvedCount(), this.totalRequests()));

  recent = computed(() =>
    [...this.scopeLeaves()]
      .sort((a, b) => (b.leaveRequestId ?? 0) - (a.leaveRequestId ?? 0))
      .slice(0, 6)
  );

  upcoming = computed(() =>
    this.approved()
      .filter(l => l.fromDate > this.today)
      .sort((a, b) => a.fromDate.localeCompare(b.fromDate))
      .slice(0, 5)
  );

  // ---------- Charts ----------
  typeUsage = computed(() => {
    const factor = this.viewAs() ? 1 : Math.max(1, this.activeEmployees().length);
    return this.leaveTypes()
      .filter(t => t.active)
      .map((t, i) => {
        const used = this.sumDays(
          this.approved().filter(l => l.leaveTypeId === t.leaveTypeId),
          this.yearStart,
          this.yearEnd
        );
        const quota = Number(t.annualQuota) * factor;
        return {
          id: t.leaveTypeId,
          name: t.leaveName,
          used,
          quota,
          pct: this.pct(used, quota),
          color: PALETTE[i % PALETTE.length]
        };
      });
  });

  outcomes = computed(() => {
    const list = this.scopeLeaves();
    const total = list.length;
    let offset = 0;
    return OUTCOMES.map(status => {
      const count = list.filter(l => l.status === status).length;
      const share = total ? (count / total) * 100 : 0;
      const visible = share > 0 ? Math.max(share - 1.2, 0.1) : 0;
      const segment = {
        status,
        count,
        color: OUTCOME_COLORS[status],
        dash: `${visible} ${100 - visible}`,
        offset: String(-offset)
      };
      offset += share;
      return segment;
    });
  });

  months = computed(() => {
    const list = this.scopeLeaves();
    const currentKey = this.today.slice(0, 7);
    const rows = MONTHS.map((label, i) => {
      const key = `${this.year}-${String(i + 1).padStart(2, '0')}`;
      const range = monthRange(key)!;
      return {
        label,
        key,
        approved: this.sumDays(list.filter(l => l.status === 'Approved'), range.start, range.end),
        pending: this.sumDays(list.filter(l => l.status === 'Pending'), range.start, range.end),
        isCurrent: key === currentKey
      };
    });
    const max = Math.max(1, ...rows.map(r => r.approved + r.pending));
    return rows.map(r => ({
      ...r,
      approvedPct: (r.approved / max) * 100,
      pendingPct: (r.pending / max) * 100
    }));
  });

  // ---------- Workforce today (organisation wide) ----------
  headcount = computed(() => this.activeEmployees().length);
  activeDepartments = computed(() => this.departments().filter(d => d.active).length);
  todayRecords = computed(() => this.attendance().filter(a => a.attendanceDate === this.today));

  attendanceSummary = computed(() =>
    ATTENDANCE_STATUSES.map(status => ({
      status,
      count: this.todayRecords().filter(a => a.attendanceStatus === status).length
    }))
  );

  notMarked = computed(() => {
    const marked = new Set(this.todayRecords().map(a => a.employeeId));
    return this.activeEmployees().filter(e => !marked.has(e.employeeId as number)).length;
  });

  onLeaveToday = computed(
    () =>
      this.leaves().filter(
        l => l.status === 'Approved' && l.fromDate <= this.today && l.toDate >= this.today
      ).length
  );

  // ---------- Welcome ----------
  heroName = computed(() => this.selectedEmployee()?.firstName ?? 'HR team');

  heroLine = computed(() => {
    if (this.selectedEmployee()) {
      return `${plural(this.takenDays(), 'day')} taken so far in ${this.year}, and ${plural(this.availableDays(), 'day')} still available.`;
    }
    const waiting = this.pendingCount();
    const queue =
      waiting === 0
        ? 'No requests are waiting for review.'
        : `${plural(waiting, 'request')} ${waiting === 1 ? 'is' : 'are'} waiting for review.`;
    return `Your team has booked ${this.approvedDays()} of ${this.quotaTotal()} leave days in ${this.year}. ${queue}`;
  });

  constructor() {
    forkJoin({
      employees: this.employeeService.getAll(),
      departments: this.departmentService.getAll(),
      leaves: this.leaveRequestService.getAll(),
      leaveTypes: this.leaveTypeService.getAll(),
      attendance: this.attendanceService.getAll()
    }).subscribe({
      next: r => {
        this.employees.set(r.employees);
        this.departments.set(r.departments);
        this.leaves.set(r.leaves);
        this.leaveTypes.set(r.leaveTypes);
        this.attendance.set(r.attendance);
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

  initials(id: number): string {
    const e = this.employees().find(x => x.employeeId === id);
    return e ? `${e.firstName.charAt(0)}${e.lastName.charAt(0)}` : '?';
  }

  leaveTypeName(id: number): string {
    return this.leaveTypes().find(t => t.leaveTypeId === id)?.leaveName ?? '-';
  }

  day(date: string): string {
    return date.slice(8, 10);
  }

  month(date: string): string {
    return MONTHS[Number(date.slice(5, 7)) - 1] ?? '';
  }

  // Days of a leave request that fall inside [start, end]
  private daysIn(l: LeaveRequest, start: string, end: string): number {
    const from = l.fromDate > start ? l.fromDate : start;
    const to = l.toDate < end ? l.toDate : end;
    return daysBetween(from, to);
  }

  private sumDays(list: LeaveRequest[], start: string, end: string): number {
    return list.reduce((sum, l) => sum + this.daysIn(l, start, end), 0);
  }

  private pct(part: number, whole: number): number {
    return whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;
  }
}
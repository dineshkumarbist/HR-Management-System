import { Routes } from '@angular/router';
import { Dashboard } from './features/dashboard/dashboard/dashboard';
import { DepartmentList } from './features/departments/department-list/department-list';
import { DepartmentForm } from './features/departments/department-form/department-form';
import { EmployeeList } from './features/employees/employee-list/employee-list';
import { EmployeeForm } from './features/employees/employee-form/employee-form';
import { EmployeeDetail } from './features/employees/employee-detail/employee-detail';
import { LeaveTypeList } from './features/leave-types/leave-type-list/leave-type-list';
import { LeaveTypeForm } from './features/leave-types/leave-type-form/leave-type-form';
import { LeaveRequestForm } from './features/leave-requests/leave-request-form/leave-request-form';
import { LeaveRequestReview } from './features/leave-requests/leave-request-review/leave-request-review';
import { LeaveRequestHistory } from './features/leave-requests/leave-request-history/leave-request-history';
import { AttendanceDaily } from './features/attendance/attendance-daily/attendance-daily';
import { AttendanceMonthly } from './features/attendance/attendance-monthly/attendance-monthly';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard, title: 'Dashboard' },
  { path: 'departments', component: DepartmentList, title: 'Departments' },
  { path: 'departments/new', component: DepartmentForm, title: 'Add Department' },
  { path: 'departments/:id/edit', component: DepartmentForm, title: 'Edit Department' },
  { path: 'employees', component: EmployeeList, title: 'Employees' },
  { path: 'employees/new', component: EmployeeForm, title: 'Add Employee' },
  { path: 'employees/:id', component: EmployeeDetail, title: 'Employee Details' },
  { path: 'employees/:id/edit', component: EmployeeForm, title: 'Edit Employee' },
  { path: 'leave-types', component: LeaveTypeList, title: 'Leave Types' },
  { path: 'leave-types/new', component: LeaveTypeForm, title: 'Add Leave Type' },
  { path: 'leave-types/:id/edit', component: LeaveTypeForm, title: 'Edit Leave Type' },
  { path: 'leave-requests/new', component: LeaveRequestForm, title: 'New Leave Request' },
  { path: 'leave-requests/review', component: LeaveRequestReview, title: 'Review Queue' },
  { path: 'leave-requests/history', component: LeaveRequestHistory, title: 'Leave History' },
  { path: 'attendance/daily', component: AttendanceDaily, title: 'Daily Attendance' },
  { path: 'attendance/monthly', component: AttendanceMonthly, title: 'Monthly Attendance' },
  { path: '**', redirectTo: 'dashboard' }
];
import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpResponse
} from '@angular/common/http';
import { Observable, delay, mergeMap, of, throwError, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import { daysBetween, todayString } from './helpers';

// TEMPORARY: simulates the Spring Boot API in the browser. Remove before submission.

type Table = { idField: string; nextId: number; rows: any[] };
type Db = Record<string, Table>;

const STORAGE_KEY = 'mock-hr-db';

function offset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function seed(): Db {
  const today = todayString();
  return {
    departments: {
      idField: 'departmentId',
      nextId: 3,
      rows: [
        { departmentId: 1, departmentCode: 'HR', departmentName: 'Human Resources', location: 'Bengaluru', active: true },
        { departmentId: 2, departmentCode: 'ENG', departmentName: 'Engineering', location: 'Bengaluru', active: true }
      ]
    },
    employees: {
      idField: 'employeeId',
      nextId: 4,
      rows: [
        { employeeId: 1, employeeCode: 'E001', firstName: 'Asha', lastName: 'Rao', email: 'asha.rao@example.com', phone: '9876543210', designation: 'HR Executive', joiningDate: '2024-01-15', departmentId: 1, status: 'Active' },
        { employeeId: 2, employeeCode: 'E002', firstName: 'Ravi', lastName: 'Kumar', email: 'ravi.kumar@example.com', phone: '9876543211', designation: 'Software Engineer', joiningDate: '2024-03-01', departmentId: 2, status: 'Active' },
        { employeeId: 3, employeeCode: 'E003', firstName: 'Meera', lastName: 'Nair', email: 'meera.nair@example.com', phone: '9876543212', designation: 'Team Lead', joiningDate: '2023-07-10', departmentId: 2, status: 'Active' }
      ]
    },
    'leave-types': {
      idField: 'leaveTypeId',
      nextId: 4,
      rows: [
        { leaveTypeId: 1, leaveCode: 'CL', leaveName: 'Casual Leave', annualQuota: 12, description: 'Short personal leave', active: true },
        { leaveTypeId: 2, leaveCode: 'SL', leaveName: 'Sick Leave', annualQuota: 10, description: 'Medical leave', active: true },
        { leaveTypeId: 3, leaveCode: 'EL', leaveName: 'Earned Leave', annualQuota: 15, description: 'Planned leave', active: true }
      ]
    },
    'leave-requests': {
      idField: 'leaveRequestId',
      nextId: 3,
      rows: [
        { leaveRequestId: 1, employeeId: 2, leaveTypeId: 1, fromDate: offset(5), toDate: offset(6), totalDays: 2, reason: 'Family function', status: 'Pending' },
        { leaveRequestId: 2, employeeId: 3, leaveTypeId: 3, fromDate: offset(10), toDate: offset(12), totalDays: 3, reason: 'Vacation', status: 'Approved', reviewedBy: 'Asha Rao', reviewRemarks: 'Enjoy' }
      ]
    },
    attendance: {
      idField: 'attendanceId',
      nextId: 3,
      rows: [
        { attendanceId: 1, employeeId: 1, attendanceDate: today, checkIn: '09:05:00', checkOut: '17:30:00', attendanceStatus: 'Present', remarks: '' },
        { attendanceId: 2, employeeId: 2, attendanceDate: today, checkIn: '10:20:00', attendanceStatus: 'Late', remarks: 'Traffic' }
      ]
    }
  };
}

function load(): Db {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved) as Db;
    }
  } catch {
    // ignore and use the seed data
  }
  return seed();
}

const db: Db = load();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore
  }
}

function ok(body: unknown, status = 200): Observable<HttpEvent<unknown>> {
  return of(new HttpResponse({ status, body })).pipe(delay(300));
}

function fail(status: number, message: string): Observable<HttpEvent<unknown>> {
  return timer(300).pipe(
    mergeMap(() => throwError(() => new HttpErrorResponse({ status, error: { message } })))
  );
}

function validate(resource: string, row: any, selfId: number | null): string | null {
  const t = db[resource];
  const others = t.rows.filter(r => r[t.idField] !== selfId);
  const clash = (field: string) =>
    others.some(r => String(r[field]).toLowerCase() === String(row[field]).toLowerCase());

  switch (resource) {
    case 'departments':
      if (clash('departmentCode')) return 'Department code already exists.';
      break;
    case 'employees':
      if (clash('employeeCode')) return 'Employee code already exists.';
      if (clash('email')) return 'Email already exists.';
      break;
    case 'leave-types':
      if (clash('leaveCode')) return 'Leave code already exists.';
      break;
    case 'leave-requests': {
      if (row.toDate < row.fromDate) return 'To date cannot be before from date.';
      row.totalDays = daysBetween(row.fromDate, row.toDate);
      if (row.status === 'Pending' || row.status === 'Approved') {
        const overlap = others.some(r =>
          r.employeeId === row.employeeId &&
          (r.status === 'Pending' || r.status === 'Approved') &&
          r.fromDate <= row.toDate &&
          r.toDate >= row.fromDate
        );
        if (overlap) return 'Leave dates overlap with an existing leave request for this employee.';
      }
      break;
    }
    case 'attendance':
      if (others.some(r => r.employeeId === row.employeeId && r.attendanceDate === row.attendanceDate)) {
        return 'Attendance is already recorded for this employee on this date.';
      }
      break;
  }
  return null;
}

function deleteBlocked(resource: string, id: number): string | null {
  if (resource === 'departments' && db['employees'].rows.some(e => e.departmentId === id)) {
    return 'Cannot delete a department that has employees.';
  }
  if (
    resource === 'employees' &&
    (db['leave-requests'].rows.some(l => l.employeeId === id) ||
      db['attendance'].rows.some(a => a.employeeId === id))
  ) {
    return 'Cannot delete an employee with leave or attendance history. Mark the employee Inactive instead.';
  }
  if (resource === 'leave-types' && db['leave-requests'].rows.some(l => l.leaveTypeId === id)) {
    return 'Cannot delete a leave type that is used by leave requests.';
  }
  return null;
}

export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const [resource, idPart] = req.url
    .slice(environment.apiUrl.length)
    .replace(/^\//, '')
    .split('/');
  const table = db[resource];
  if (!table) {
    return fail(404, `Unknown resource: ${resource}`);
  }

  const id = idPart ? Number(idPart) : null;
  const find = () => table.rows.find(r => r[table.idField] === id);

  switch (req.method) {
    case 'GET': {
      if (id === null) {
        return ok(table.rows.map(r => ({ ...r })));
      }
      const row = find();
      return row ? ok({ ...row }) : fail(404, 'Record not found.');
    }
    case 'POST': {
      const body = { ...(req.body as any) };
      const error = validate(resource, body, null);
      if (error) {
        return fail(409, error);
      }
      body[table.idField] = table.nextId++;
      table.rows.push(body);
      save();
      return ok({ ...body }, 201);
    }
    case 'PUT': {
      const row = find();
      if (!row) {
        return fail(404, 'Record not found.');
      }
      const body = { ...(req.body as any), [table.idField]: id };
      const error = validate(resource, body, id);
      if (error) {
        return fail(409, error);
      }
      table.rows[table.rows.indexOf(row)] = body;
      save();
      return ok({ ...body });
    }
    case 'DELETE': {
      const row = find();
      if (!row) {
        return fail(404, 'Record not found.');
      }
      const error = deleteBlocked(resource, id as number);
      if (error) {
        return fail(409, error);
      }
      table.rows.splice(table.rows.indexOf(row), 1);
      save();
      return ok(null, 204);
    }
    default:
      return next(req);
  }
};
export interface Department {
  departmentId?: number;
  departmentCode: string;
  departmentName: string;
  location: string;
  active: boolean;
}

export interface Employee {
  employeeId?: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string;
  joiningDate: string;
  departmentId: number;
  status: string;
}

export interface LeaveType {
  leaveTypeId?: number;
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  description: string;
  active: boolean;
}

export interface LeaveRequest {
  leaveRequestId?: number;
  employeeId: number;
  leaveTypeId: number;
  fromDate: string;
  toDate: string;
  totalDays?: number;
  reason: string;
  status: string;
  reviewedBy?: string;
  reviewRemarks?: string;
}

export interface Attendance {
  attendanceId?: number;
  employeeId: number;
  attendanceDate: string;
  checkIn?: string;
  checkOut?: string;
  attendanceStatus: string;
  remarks?: string;
}
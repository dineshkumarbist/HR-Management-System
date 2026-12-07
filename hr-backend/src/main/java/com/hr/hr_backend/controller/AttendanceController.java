package com.hr.hr_backend.controller;

import com.hr.hr_backend.entity.Attendance;
import com.hr.hr_backend.entity.Employee;
import com.hr.hr_backend.exception.ApiException;
import com.hr.hr_backend.repository.AttendanceRepository;
import com.hr.hr_backend.repository.EmployeeRepository;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {
    private static final List<String> STATUSES = List.of("Present", "Absent", "Late", "Half Day", "On Leave");
    private final AttendanceRepository attendance;
    private final EmployeeRepository employees;

    public AttendanceController(AttendanceRepository attendance, EmployeeRepository employees) {
        this.attendance=attendance; this.employees=employees;
    }

    @GetMapping public List<Attendance> getAll() { return attendance.findAll(); }
    @GetMapping("/{id}") public Attendance getById(@PathVariable Long id) {
        return attendance.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attendance record not found"));
    }
    @PostMapping public ResponseEntity<Attendance> create(@RequestBody Attendance item) {
        item.attendanceId=null; validate(item, null);
        if (attendance.existsByEmployeeIdAndAttendanceDate(item.employeeId, item.attendanceDate))
            throw new ApiException(HttpStatus.CONFLICT, "Attendance is already marked for this employee on this date");
        return ResponseEntity.status(HttpStatus.CREATED).body(attendance.save(item));
    }
    @PutMapping("/{id}") public Attendance update(@PathVariable Long id, @RequestBody Attendance item) {
        Attendance old=getById(id); validate(item, id);
        if (attendance.existsByEmployeeIdAndAttendanceDateAndAttendanceIdNot(item.employeeId, item.attendanceDate, id))
            throw new ApiException(HttpStatus.CONFLICT, "Attendance is already marked for this employee on this date");
        old.employeeId=item.employeeId; old.attendanceDate=item.attendanceDate;
        old.checkIn=item.checkIn; old.checkOut=item.checkOut;
        old.attendanceStatus=item.attendanceStatus; old.remarks=item.remarks;
        return attendance.save(old);
    }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) {
        getById(id); attendance.deleteById(id); return ResponseEntity.noContent().build();
    }
    private void validate(Attendance a, Long currentId) {
        if (a.employeeId==null || !employees.existsById(a.employeeId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select an existing employee");
        Employee employee=employees.findById(a.employeeId).orElseThrow();
        if (currentId==null && !"Active".equals(employee.status))
            throw new ApiException(HttpStatus.BAD_REQUEST, "New attendance can only be marked for active employees");
        if (a.attendanceDate==null || a.attendanceDate.isAfter(LocalDate.now()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Attendance date is required and cannot be in the future");
        if (a.attendanceStatus==null || !STATUSES.contains(a.attendanceStatus))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid attendance status");
        if (a.checkIn!=null && a.checkOut!=null && !a.checkOut.isAfter(a.checkIn))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Check-out must be later than check-in");
        if (a.remarks!=null && a.remarks.length()>255)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Remarks must be at most 255 characters");
    }
}

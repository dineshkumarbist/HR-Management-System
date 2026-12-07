package com.hr.hr_backend.controller;

import com.hr.hr_backend.entity.*;
import com.hr.hr_backend.exception.ApiException;
import com.hr.hr_backend.repository.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.time.temporal.ChronoUnit;
import java.util.List;

@RestController
@RequestMapping("/api/leave-requests")
public class LeaveRequestController {
    private final LeaveRequestRepository requests;
    private final EmployeeRepository employees;
    private final LeaveTypeRepository types;

    public LeaveRequestController(LeaveRequestRepository requests, EmployeeRepository employees, LeaveTypeRepository types) {
        this.requests=requests; this.employees=employees; this.types=types;
    }

    @GetMapping public List<LeaveRequest> getAll() { return requests.findAll(); }
    @GetMapping("/{id}") public LeaveRequest getById(@PathVariable Long id) {
        return requests.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Leave request not found"));
    }

    @PostMapping public ResponseEntity<LeaveRequest> create(@RequestBody LeaveRequest item) {
        item.leaveRequestId=null;
        if (item.status==null || item.status.isBlank()) item.status="Pending";
        if (!"Pending".equals(item.status))
            throw new ApiException(HttpStatus.BAD_REQUEST, "A new leave request must have Pending status");
        validateDatesAndReferences(item, true);
        item.totalDays=(int)ChronoUnit.DAYS.between(item.fromDate, item.toDate)+1;
        item.reviewedBy=null; item.reviewRemarks=null;
        return ResponseEntity.status(HttpStatus.CREATED).body(requests.save(item));
    }

    @PutMapping("/{id}") public LeaveRequest update(@PathVariable Long id, @RequestBody LeaveRequest item) {
        LeaveRequest old=getById(id);
        if (item.status==null) throw new ApiException(HttpStatus.BAD_REQUEST, "Status is required");
        if ("Cancelled".equals(item.status)) {
            if (!List.of("Pending", "Approved").contains(old.status))
                throw new ApiException(HttpStatus.CONFLICT, "Only Pending or Approved requests can be cancelled");
            old.status="Cancelled";
            return requests.save(old);
        }
        if (!List.of("Approved", "Rejected").contains(item.status) || !"Pending".equals(old.status))
            throw new ApiException(HttpStatus.CONFLICT, "Only Pending requests can be approved or rejected");
        if (item.reviewedBy==null || item.reviewedBy.isBlank() || item.reviewedBy.length()>100)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Reviewer name is required (maximum 100 characters)");
        if ("Rejected".equals(item.status) && (item.reviewRemarks==null || item.reviewRemarks.isBlank()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Remarks are required when rejecting a request");
        if (item.reviewRemarks!=null && item.reviewRemarks.length()>255)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Review remarks must be at most 255 characters");
        old.status=item.status; old.reviewedBy=item.reviewedBy; old.reviewRemarks=item.reviewRemarks;
        return requests.save(old);
    }

    private void validateDatesAndReferences(LeaveRequest r, boolean requireActive) {
        if (r.employeeId==null || !employees.existsById(r.employeeId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select an existing employee");
        Employee e=employees.findById(r.employeeId).orElseThrow();
        if (requireActive && !"Active".equals(e.status))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only active employees can submit leave requests");
        if (r.leaveTypeId==null || !types.existsById(r.leaveTypeId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select an existing leave type");
        LeaveType t=types.findById(r.leaveTypeId).orElseThrow();
        if (requireActive && !t.active)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select an active leave type");
        if (r.fromDate==null || r.toDate==null || r.toDate.isBefore(r.fromDate))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid from and to dates are required; the end date cannot be before the start date");
        if (r.reason==null || r.reason.trim().length()<5 || r.reason.length()>255)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Reason must be 5-255 characters");
    }
}

package com.hr.hr_backend.controller;

import com.hr.hr_backend.entity.LeaveType;
import com.hr.hr_backend.exception.ApiException;
import com.hr.hr_backend.repository.LeaveTypeRepository;
import com.hr.hr_backend.repository.LeaveRequestRepository;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/leave-types")
public class LeaveTypeController {
    private final LeaveTypeRepository types;
    private final LeaveRequestRepository requests;
    public LeaveTypeController(LeaveTypeRepository types, LeaveRequestRepository requests) {
        this.types=types; this.requests=requests;
    }

    @GetMapping public List<LeaveType> getAll() { return types.findAll(); }
    @GetMapping("/{id}") public LeaveType getById(@PathVariable Long id) {
        return types.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Leave type not found"));
    }
    @PostMapping public ResponseEntity<LeaveType> create(@RequestBody LeaveType item) {
        item.leaveTypeId=null; validate(item);
        return ResponseEntity.status(HttpStatus.CREATED).body(types.save(item));
    }
    @PutMapping("/{id}") public LeaveType update(@PathVariable Long id, @RequestBody LeaveType item) {
        LeaveType old=getById(id); validate(item);
        old.leaveCode=item.leaveCode; old.leaveName=item.leaveName; old.annualQuota=item.annualQuota;
        old.description=item.description; old.active=item.active;
        return types.save(old);
    }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) {
        getById(id);
        if (requests.existsByLeaveTypeId(id))
            throw new ApiException(HttpStatus.CONFLICT, "This leave type is used by leave requests. Deactivate it instead to preserve history.");
        types.deleteById(id); return ResponseEntity.noContent().build();
    }
    private void validate(LeaveType t) {
        if (t.leaveCode==null || t.leaveCode.trim().length()<2 || t.leaveCode.length()>10 ||
            !t.leaveCode.matches("[A-Za-z0-9_-]+"))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Leave code must be 2-10 valid characters");
        if (t.leaveName==null || t.leaveName.trim().length()<2 || t.leaveName.length()>100)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Leave name must be 2-100 characters");
        if (t.annualQuota==null || t.annualQuota<0 || t.annualQuota>365)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Annual quota must be between 0 and 365");
        if (t.description!=null && t.description.length()>255)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Description must be at most 255 characters");
    }
}

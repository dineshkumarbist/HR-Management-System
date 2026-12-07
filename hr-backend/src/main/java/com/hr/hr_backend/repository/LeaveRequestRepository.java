package com.hr.hr_backend.repository;
import com.hr.hr_backend.entity.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    boolean existsByLeaveTypeId(Long leaveTypeId);
}

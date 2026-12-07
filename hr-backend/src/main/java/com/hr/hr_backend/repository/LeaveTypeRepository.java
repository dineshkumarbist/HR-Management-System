package com.hr.hr_backend.repository;
import com.hr.hr_backend.entity.LeaveType;
import org.springframework.data.jpa.repository.JpaRepository;
public interface LeaveTypeRepository extends JpaRepository<LeaveType, Long> {
    boolean existsByLeaveCodeIgnoreCase(String code);
}

package com.hr.hr_backend.repository;
import com.hr.hr_backend.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    boolean existsByEmployeeIdAndAttendanceDate(Long employeeId, java.time.LocalDate date);
    boolean existsByEmployeeIdAndAttendanceDateAndAttendanceIdNot(Long employeeId, java.time.LocalDate date, Long id);
}

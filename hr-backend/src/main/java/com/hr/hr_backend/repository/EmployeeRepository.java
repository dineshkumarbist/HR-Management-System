package com.hr.hr_backend.repository;
import com.hr.hr_backend.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    boolean existsByDepartmentId(Long departmentId);
    boolean existsByEmployeeCodeIgnoreCase(String code);
    boolean existsByEmailIgnoreCase(String email);
}

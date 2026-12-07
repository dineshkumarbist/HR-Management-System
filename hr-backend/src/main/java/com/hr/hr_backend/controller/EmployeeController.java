package com.hr.hr_backend.controller;

import com.hr.hr_backend.entity.*;
import com.hr.hr_backend.exception.ApiException;
import com.hr.hr_backend.repository.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeeRepository employees;
    private final DepartmentRepository departments;

    public EmployeeController(EmployeeRepository employees, DepartmentRepository departments) {
        this.employees = employees; this.departments = departments;
    }

    @GetMapping public List<Employee> getAll() { return employees.findAll(); }

    @GetMapping("/{id}") public Employee getById(@PathVariable Long id) {
        return employees.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Employee not found"));
    }

    @PostMapping public ResponseEntity<Employee> create(@RequestBody Employee item) {
        item.employeeId = null;
        validate(item);
        return ResponseEntity.status(HttpStatus.CREATED).body(employees.save(item));
    }

    @PutMapping("/{id}") public Employee update(@PathVariable Long id, @RequestBody Employee item) {
        Employee old = getById(id);
        validate(item);
        old.employeeCode=item.employeeCode; old.firstName=item.firstName; old.lastName=item.lastName;
        old.email=item.email; old.phone=item.phone; old.designation=item.designation;
        old.joiningDate=item.joiningDate; old.departmentId=item.departmentId; old.status=item.status;
        return employees.save(old);
    }

    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) {
        getById(id);
        employees.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void validate(Employee e) {
        if (e.employeeCode == null || e.employeeCode.trim().length()<2 || e.employeeCode.length()>20 ||
            !e.employeeCode.matches("[A-Za-z0-9_-]+"))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Employee code must be 2-20 valid characters");
        if (e.firstName == null || e.firstName.isBlank() || e.firstName.length()>50 ||
            e.lastName == null || e.lastName.isBlank() || e.lastName.length()>50)
            throw new ApiException(HttpStatus.BAD_REQUEST, "First name and last name are required (maximum 50 characters each)");
        if (e.email == null || !e.email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$") || e.email.length()>100)
            throw new ApiException(HttpStatus.BAD_REQUEST, "A valid email address is required");
        if (e.phone == null || !e.phone.matches("[0-9]{10}"))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Phone must contain exactly 10 digits");
        if (e.designation == null || e.designation.isBlank() || e.designation.length()>100)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Designation is required (maximum 100 characters)");
        if (e.joiningDate == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Joining date is required");
        if (e.departmentId == null || !departments.existsById(e.departmentId))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select an existing department");
        if (!List.of("Active", "Inactive").contains(e.status))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Status must be Active or Inactive");
    }
}

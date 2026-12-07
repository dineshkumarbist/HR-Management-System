package com.hr.hr_backend.controller;

import com.hr.hr_backend.entity.Department;
import com.hr.hr_backend.exception.ApiException;
import com.hr.hr_backend.repository.DepartmentRepository;
import com.hr.hr_backend.repository.EmployeeRepository;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {
    private final DepartmentRepository departments;
    private final EmployeeRepository employees;

    public DepartmentController(DepartmentRepository departments, EmployeeRepository employees) {
        this.departments = departments; this.employees = employees;
    }

    @GetMapping public List<Department> getAll() { return departments.findAll(); }

    @GetMapping("/{id}") public Department getById(@PathVariable Long id) {
        return departments.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Department not found"));
    }

    @PostMapping public ResponseEntity<Department> create(@RequestBody Department item) {
        item.departmentId = null;
        validate(item);
        return ResponseEntity.status(HttpStatus.CREATED).body(departments.save(item));
    }

    @PutMapping("/{id}") public Department update(@PathVariable Long id, @RequestBody Department item) {
        Department old = getById(id);
        if (item.departmentCode == null || item.departmentName == null || item.location == null)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Department code, name and location are required");
        old.departmentCode = item.departmentCode; old.departmentName = item.departmentName;
        old.location = item.location; old.active = item.active;
        validate(old);
        return departments.save(old);
    }

    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) {
        getById(id);
        if (employees.existsByDepartmentId(id))
            throw new ApiException(HttpStatus.CONFLICT, "This department has employees. Move those employees before deleting it.");
        departments.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void validate(Department d) {
        if (d.departmentCode == null || d.departmentCode.trim().length() < 2 || d.departmentCode.length() > 10 ||
            !d.departmentCode.matches("[A-Za-z0-9_-]+"))
            throw new ApiException(HttpStatus.BAD_REQUEST, "Department code must be 2-10 letters, numbers, underscores or hyphens");
        if (d.departmentName == null || d.departmentName.trim().length() < 2 || d.departmentName.length() > 100)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Department name must be 2-100 characters");
        if (d.location == null || d.location.isBlank() || d.location.length() > 100)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Location is required and must be at most 100 characters");
    }
}

package com.hr.hr_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "employees")
public class Employee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long employeeId;

    @Column(nullable = false, unique = true, length = 20)
    public String employeeCode;

    @Column(nullable = false, length = 50)
    public String firstName;

    @Column(nullable = false, length = 50)
    public String lastName;

    @Column(nullable = false, unique = true, length = 100)
    public String email;

    @Column(nullable = false, length = 10)
    public String phone;

    @Column(nullable = false, length = 100)
    public String designation;

    @Column(nullable = false)
    public LocalDate joiningDate;

    @Column(nullable = false)
    public Long departmentId;

    @Column(nullable = false, length = 10)
    public String status = "Active";
}

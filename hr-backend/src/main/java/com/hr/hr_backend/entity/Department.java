package com.hr.hr_backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "departments")
public class Department {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long departmentId;

    @Column(nullable = false, unique = true, length = 10)
    public String departmentCode;

    @Column(nullable = false, length = 100)
    public String departmentName;

    @Column(nullable = false, length = 100)
    public String location;

    @Column(nullable = false)
    public boolean active = true;
}

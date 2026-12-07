package com.hr.hr_backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "leave_types")
public class LeaveType {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long leaveTypeId;

    @Column(nullable = false, unique = true, length = 10)
    public String leaveCode;

    @Column(nullable = false, length = 100)
    public String leaveName;

    @Column(nullable = false)
    public Integer annualQuota;

    @Column(length = 255)
    public String description = "";

    @Column(nullable = false)
    public boolean active = true;
}

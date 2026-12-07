package com.hr.hr_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "leave_requests")
public class LeaveRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long leaveRequestId;

    @Column(nullable = false)
    public Long employeeId;

    @Column(nullable = false)
    public Long leaveTypeId;

    @Column(nullable = false)
    public LocalDate fromDate;

    @Column(nullable = false)
    public LocalDate toDate;

    @Column(nullable = false)
    public Integer totalDays;

    @Column(nullable = false, length = 255)
    public String reason;

    @Column(nullable = false, length = 15)
    public String status = "Pending";

    @Column(length = 100)
    public String reviewedBy;

    @Column(length = 255)
    public String reviewRemarks;
}

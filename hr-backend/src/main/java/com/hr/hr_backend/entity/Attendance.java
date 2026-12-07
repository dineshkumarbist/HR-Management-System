package com.hr.hr_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "attendance",
       uniqueConstraints = @UniqueConstraint(name = "uk_attendance_employee_date",
                                             columnNames = {"employeeId", "attendanceDate"}))
public class Attendance {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long attendanceId;

    @Column(nullable = false)
    public Long employeeId;

    @Column(nullable = false)
    public LocalDate attendanceDate;

    public LocalTime checkIn;
    public LocalTime checkOut;

    @Column(nullable = false, length = 20)
    public String attendanceStatus = "Present";

    @Column(length = 255)
    public String remarks;
}

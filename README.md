# HR Management System

A full-stack Human Resource Management System developed using Angular, Spring Boot, Java, and MySQL.

## Project Overview

The HR Management System is designed to simplify and manage employee-related activities through a centralized web application.

## Technologies Used

### Frontend
- Angular
- TypeScript
- HTML
- CSS

### Backend
- Java
- Spring Boot
- Spring Data JPA
- REST APIs
- Maven

### Database
- MySQL

## Main Features

- Employee Management
- Department Management
- Attendance Management
- Leave Type Management
- Leave Request Management
- Leave Approval and Review
- Dashboard

## Project Structure

```text
HR-Management-System/
├── hr-frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── angular.json
│
└── hr-backend/
    ├── src/
    ├── pom.xml
    ├── mvnw
    └── mvnw.cmd
```

## Running the Project

### 1. Backend

Open the `hr-backend` folder and configure the MySQL database connection in `application.properties`.

Run the Spring Boot application.

Backend URL: `http://localhost:8080`

### 2. Frontend

Open the `hr-frontend` folder and install dependencies:

```bash
npm install
```

Start Angular:

```bash
ng serve
```

Frontend URL: `http://localhost:4200`

## Developer

Developed as a Human Resource Management System project.

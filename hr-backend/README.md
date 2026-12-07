# HR Leave & Attendance Backend

Spring Boot REST API intended to work with the Angular frontend using:
`http://localhost:8080/api`

## Requirements
- Java 21
- Maven 3.9+
- MySQL 8.x

## 1. Create the database
Run this in MySQL Workbench:

```sql
CREATE DATABASE IF NOT EXISTS hr_management;
```

## 2. Configure the MySQL password
Open `src/main/resources/application.properties` and replace:

```properties
spring.datasource.password=CHANGE_ME
```

with the password for your local MySQL `root` account. If your MySQL user is not `root`, update `spring.datasource.username` too.

## 3. Run the backend
Open PowerShell in the project folder (the folder containing `pom.xml`) and run:

```powershell
mvn spring-boot:run
```

The API will run at `http://localhost:8080`.

## API endpoints

All endpoints return JSON except DELETE, which returns HTTP 204.

| Module | Base path |
|---|---|
| Departments | `/api/departments` |
| Employees | `/api/employees` |
| Leave types | `/api/leave-types` |
| Leave requests | `/api/leave-requests` |
| Attendance | `/api/attendance` |

Each base path supports:
- `GET /api/...` - list all
- `GET /api/.../{id}` - get one
- `POST /api/...` - create
- `PUT /api/.../{id}` - update
- `DELETE /api/.../{id}` - delete (where safe)

## Important behavior
- Employee status: `Active` or `Inactive`.
- Attendance status: `Present`, `Absent`, `Late`, `Half Day`, `On Leave`.
- Leave request status: `Pending`, `Approved`, `Rejected`, `Cancelled`.
- Leave days are calculated inclusively by the backend.
- Only Pending requests can be approved or rejected.
- Pending and Approved requests can be cancelled.
- A rejection requires reviewer name and review remarks.
- Duplicate attendance for one employee/date is rejected.
- Future attendance dates are rejected.
- Departments with employees cannot be deleted.
- Leave types used by requests cannot be deleted; deactivate them instead.

## Notes
This is a clean replacement backend project. It uses `ddl-auto=update`, so Hibernate creates missing tables and updates the schema without intentionally dropping tables. Back up any existing database before connecting it. The current implementation stores relationship IDs and validates them in the API; if database-level foreign keys are required later, we can add them in a controlled migration.

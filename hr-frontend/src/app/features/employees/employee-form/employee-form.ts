import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmployeeService } from '../../../core/services/employee.service';
import { DepartmentService } from '../../../core/services/department.service';
import { Department } from '../../../core/models';
import { errorMessage } from '../../../core/error-message';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.css'
})
export class EmployeeForm {
  private fb = inject(FormBuilder);
  private service = inject(EmployeeService);
  private departmentService = inject(DepartmentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  id: number | null = null;
  departments = signal<Department[]>([]);
  saving = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    employeeCode: ['', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(20),
      Validators.pattern(/^[A-Za-z0-9_-]+$/)
    ]],
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    designation: ['', [Validators.required, Validators.maxLength(100)]],
    joiningDate: ['', [Validators.required]],
    departmentId: [0, [Validators.required, Validators.min(1)]],
    status: ['Active', [Validators.required]]
  });

  constructor() {
    this.departmentService.getAll().subscribe({
      next: data => this.departments.set(data),
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err))
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = Number(idParam);
      this.service.getById(this.id).subscribe({
        next: emp => this.form.patchValue(emp),
        error: (err: HttpErrorResponse) => this.error.set(errorMessage(err))
      });
    }
  }

  fieldError(name: string): string {
    const control = this.form.get(name);
    if (!control || !control.touched || !control.errors) {
      return '';
    }
    if (control.errors['required']) return 'This field is required.';
    if (control.errors['email']) return 'Enter a valid email address.';
    if (control.errors['minlength']) return `Minimum ${control.errors['minlength'].requiredLength} characters.`;
    if (control.errors['maxlength']) return `Maximum ${control.errors['maxlength'].requiredLength} characters.`;
    if (control.errors['min']) return 'Please select a department.';
    if (control.errors['pattern']) {
      return name === 'phone'
        ? 'Enter a 10-digit phone number.'
        : 'Only letters, numbers, - and _ are allowed.';
    }
    return 'Invalid value.';
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set('');

    const value = this.form.getRawValue();
    const request = this.id
      ? this.service.update(this.id, value)
      : this.service.create(value);

    request.subscribe({
      next: () => this.router.navigate(['/employees']),
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      }
    });
  }
}
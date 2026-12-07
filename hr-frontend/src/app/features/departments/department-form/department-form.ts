import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DepartmentService } from '../../../core/services/department.service';
import { errorMessage } from '../../../core/error-message';

@Component({
  selector: 'app-department-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './department-form.html',
  styleUrl: './department-form.css'
})
export class DepartmentForm {
  private fb = inject(FormBuilder);
  private service = inject(DepartmentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  id: number | null = null;
  saving = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    departmentCode: ['', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(10),
      Validators.pattern(/^[A-Za-z0-9_-]+$/)
    ]],
    departmentName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    location: ['', [Validators.required, Validators.maxLength(100)]],
    active: [true]
  });

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = Number(idParam);
      this.service.getById(this.id).subscribe({
        next: dept => this.form.patchValue(dept),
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
    if (control.errors['minlength']) return `Minimum ${control.errors['minlength'].requiredLength} characters.`;
    if (control.errors['maxlength']) return `Maximum ${control.errors['maxlength'].requiredLength} characters.`;
    if (control.errors['pattern']) return 'Only letters, numbers, - and _ are allowed.';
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
      next: () => this.router.navigate(['/departments']),
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      }
    });
  }
}
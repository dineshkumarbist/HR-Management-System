import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Department } from '../models';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/departments`;

  getAll(): Observable<Department[]> {
    return this.http.get<Department[]>(this.url);
  }
  getById(id: number): Observable<Department> {
    return this.http.get<Department>(`${this.url}/${id}`);
  }
  create(item: Department): Observable<Department> {
    return this.http.post<Department>(this.url, item);
  }
  update(id: number, item: Department): Observable<Department> {
    return this.http.put<Department>(`${this.url}/${id}`, item);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

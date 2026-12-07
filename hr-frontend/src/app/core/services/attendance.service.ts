import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Attendance } from '../models';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/attendance`;

  getAll(): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(this.url);
  }
  getById(id: number): Observable<Attendance> {
    return this.http.get<Attendance>(`${this.url}/${id}`);
  }
  create(item: Attendance): Observable<Attendance> {
    return this.http.post<Attendance>(this.url, item);
  }
  update(id: number, item: Attendance): Observable<Attendance> {
    return this.http.put<Attendance>(`${this.url}/${id}`, item);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
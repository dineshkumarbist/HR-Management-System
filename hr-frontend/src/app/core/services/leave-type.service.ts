import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LeaveType } from '../models';

@Injectable({ providedIn: 'root' })
export class LeaveTypeService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/leave-types`;

  getAll(): Observable<LeaveType[]> {
    return this.http.get<LeaveType[]>(this.url);
  }
  getById(id: number): Observable<LeaveType> {
    return this.http.get<LeaveType>(`${this.url}/${id}`);
  }
  create(item: LeaveType): Observable<LeaveType> {
    return this.http.post<LeaveType>(this.url, item);
  }
  update(id: number, item: LeaveType): Observable<LeaveType> {
    return this.http.put<LeaveType>(`${this.url}/${id}`, item);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
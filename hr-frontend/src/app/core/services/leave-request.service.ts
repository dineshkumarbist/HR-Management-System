import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LeaveRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class LeaveRequestService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/leave-requests`;

  getAll(): Observable<LeaveRequest[]> {
    return this.http.get<LeaveRequest[]>(this.url);
  }
  getById(id: number): Observable<LeaveRequest> {
    return this.http.get<LeaveRequest>(`${this.url}/${id}`);
  }
  create(item: LeaveRequest): Observable<LeaveRequest> {
    return this.http.post<LeaveRequest>(this.url, item);
  }
  update(id: number, item: LeaveRequest): Observable<LeaveRequest> {
    return this.http.put<LeaveRequest>(`${this.url}/${id}`, item);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
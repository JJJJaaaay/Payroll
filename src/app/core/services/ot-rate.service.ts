import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { OtRate } from '../interfaces/ot-rate.model';

@Injectable({ providedIn: 'root' })
export class OtRateService {
  private baseUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}

  getOtRates(): Observable<OtRate[]> {
    return this.http.get<OtRate[]>(`${this.baseUrl}/otRates`);
  }

  updateOtRate(id: string, rate: OtRate): Observable<OtRate> {
    return this.http.put<OtRate>(`${this.baseUrl}/otRates/${id}`, rate);
  }
}

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { PublicHomeResponse } from '../models/api.models';

@Injectable({
  providedIn: 'root',
})
export class HomeApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getPublicHome(): Observable<PublicHomeResponse> {
    return this.http.get<PublicHomeResponse>(`${this.baseUrl}/api/public/home`);
  }
}

import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PaginationResponse, UserGameDetail, UserGameHistoryItem } from './history';

@Service()
export class HistoryService {
  private readonly httpClient = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/user-games`;

  getPage(page: number, pageSize: number): Observable<PaginationResponse<UserGameHistoryItem>> {
    return this.httpClient.get<PaginationResponse<UserGameHistoryItem>>(this.apiUrl, {
      params: { page, pageSize },
    });
  }

  getById(id: number): Observable<UserGameDetail> {
    return this.httpClient.get<UserGameDetail>(`${this.apiUrl}/${id}`);
  }
}

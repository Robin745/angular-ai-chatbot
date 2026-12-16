import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '@core/config/api.config';
import { ApiEndpoint } from '@core/config/endpoints';
import { HttpService } from './http.service';

describe('HttpService', () => {
  let httpService: HttpService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'https://api.example.test/' },
      ],
    });

    httpService = TestBed.inject(HttpService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('builds normalized URLs and forwards non-null query params on get()', () => {
    httpService.get(ApiEndpoint.DASHBOARD, { page: 2, active: true, skip: null }).subscribe();

    const req = httpMock.expectOne('https://api.example.test/api/dashboard?page=2&active=true');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('sends typed body payloads on post()', () => {
    httpService.post(ApiEndpoint.CHAT, { message: 'Hello' }).subscribe();

    const req = httpMock.expectOne('https://api.example.test/api/chat');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ message: 'Hello' });
    req.flush({ reply: 'Hi!' });
  });
});

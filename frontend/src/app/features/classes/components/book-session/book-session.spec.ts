import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { portalInterceptor, RequestState } from '../../../../core/services/portal.interceptor';
import { BookSession } from './book-session';

describe('Booking a class', () => {
  const url = '/api/classes/c1';
  const booking = { method: 'POST', url: url + '/bookings/m1' };
  const session = {
    id: 'c1', name: 'Pilates', date: '2099-01-01', startTime: '17:00',
    capacity: 10, enrolled: 9, status: 'Upcoming',
  };
  let fixture: ComponentFixture<BookSession>;
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }) } } },
        provideHttpClient(withInterceptors([portalInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BookSession);
    page = fixture.nativeElement;
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
    vi.useRealTimers();
    http.expectOne(url).flush(session);
    http.expectOne('/api/options/members?search=').flush([{ id: 'm1', name: 'Alex' }]);
    fixture.detectChanges();
    const choice = page.querySelector<HTMLSelectElement>('#booking-member')!;
    choice.value = 'm1';
    choice.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function confirmButton() {
    return page.querySelector<HTMLButtonElement>('button.primary')!;
  }

  function loadBookings(ids: string[]) {
    http.expectOne(url + '/bookings').flush(ids);
    fixture.detectChanges();
  }

  it('blocks confirmation until the duplicate check finishes and rejects existing bookings', () => {
    expect(confirmButton().disabled).toBe(true);
    loadBookings(['m1']);
    expect(confirmButton().disabled).toBe(true);
    expect(page.textContent).toContain('already booked');
    http.expectNone(booking);
  });

  it('locks the member during submission and shows the remaining seats from the server', () => {
    loadBookings([]);
    confirmButton().click();
    fixture.detectChanges();
    expect(confirmButton().disabled).toBe(true);
    expect(page.querySelector<HTMLInputElement>('#member-search')!.disabled).toBe(true);
    http.expectOne(booking).flush({ ...session, enrolled: 10, status: 'Full' });
    fixture.detectChanges();
    expect(page.textContent).toContain('Booking confirmed for m1');
    expect(page.textContent).toContain('0 of 10');
  });

  it('keeps the selection available for retry after a failed write', () => {
    loadBookings([]);
    confirmButton().click();
    http.expectOne(booking).flush(null, { status: 500, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(TestBed.inject(RequestState).message()).toContain('Cannot reach');
    expect(confirmButton().disabled).toBe(false);
    confirmButton().click();
    http.expectOne(booking).flush({ ...session, enrolled: 10 });
    fixture.detectChanges();
    expect(page.textContent).toContain('Booking confirmed for m1');
  });
});

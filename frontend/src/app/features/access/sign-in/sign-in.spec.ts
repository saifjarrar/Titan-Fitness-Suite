import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { portalInterceptor } from '../../../core/services/portal.interceptor';
import { SignIn } from './sign-in';

describe('Staff access', () => {
  const email = 'manager@example.com';
  const codeRequest = { method: 'POST', url: '/api/access/code' };
  const verification = { method: 'POST', url: '/api/access/confirm' };
  const login = { method: 'POST', url: '/api/session/login' };
  let fixture: ComponentFixture<SignIn>;
  let form: SignIn;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([portalInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SignIn);
    form = fixture.componentInstance;
    form.auth.load();
    http.expectOne('/api/session').flush({ email: null, isOwner: false });
    form.email.set(' ' + email + ' ');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('allows another sign-in after rejection and uses the role returned by the API', () => {
    form.auth.submit(form.email(), 'wrong');
    http.expectOne(login).flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Sign-in failed');
    expect(form.auth.loading()).toBe(false);
    expect(form.auth.session()?.email).toBeNull();

    form.auth.submit(form.email(), ' example ');
    const retry = http.expectOne(login);
    expect(retry.request.body).toEqual({ email, password: ' example ' });
    expect(retry.request.headers.get('X-Titan-Client')).toBe('portal');
    retry.flush({ email, isOwner: true });
    expect(form.auth.session()).toEqual({ email, isOwner: true });
    expect(form.auth.error()).toBe('');
  });

  it('sends one request for repeated clicks and opens verification only after success', () => {
    form.switchTo('request');
    form.send();
    form.send();
    expect(form.mode()).toBe('request');
    const request = http.expectOne(codeRequest);
    expect(request.request.body).toEqual({ email });
    request.flush(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#code')).toBeTruthy();
    expect(form.busy()).toBe(false);
  });

  it('keeps the email and allows retry when the mail provider fails', () => {
    form.switchTo('request');
    form.send();
    http.expectOne(codeRequest).flush({ detail: 'Mail unavailable' }, {
      status: 503, statusText: 'Service Unavailable',
    });
    expect(form.error()).toBe('Mail unavailable');
    expect(form.mode()).toBe('request');
    expect(form.busy()).toBe(false);
    form.send();
    const retry = http.expectOne(codeRequest);
    expect(retry.request.body).toEqual({ email });
    retry.flush(null);
    expect(form.error()).toBe('');
  });

  it('rejects mismatched passwords before sending the code', () => {
    form.switchTo('verify');
    form.confirm('012345', 'first', 'second');
    http.expectNone(verification);
    expect(form.error()).toContain('do not match');
  });

  it('preserves a leading zero and returns to sign-in without creating a session', () => {
    form.switchTo('verify');
    const password = 'Example-only-123';
    form.confirm('012345', password, password);
    const request = http.expectOne(verification);
    expect(request.request.body).toEqual({ email, code: '012345', password });
    request.flush(null);
    expect(form.mode()).toBe('login');
    expect(form.auth.session()?.email).toBeNull();
    expect(form.busy()).toBe(false);
  });
});

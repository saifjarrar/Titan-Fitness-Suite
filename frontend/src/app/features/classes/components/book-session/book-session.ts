import { memberOptions, apiQuery } from '../../../../core/services/api-query';
import { finalize } from 'rxjs';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FitnessClass } from '../../models/fitness-class.model';
import { BookingService } from '../../services/booking.service';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './book-session.html',
  styleUrl: './book-session.css',
})
export class BookSession {
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly options = memberOptions();
  readonly booking = inject(BookingService);
  readonly record = apiQuery<FitnessClass | null>(
    '/api/classes/' + encodeURIComponent(this.id ?? ''),
    () => ({}),
    null,
  );
  readonly confirmed = signal<FitnessClass | null>(null);
  readonly session = computed(() => this.confirmed() ?? this.record.data());
  readonly members = this.options.data;
  readonly selected = signal('');
  readonly pending = signal(false);
  readonly reservations = apiQuery<string[]>(
    '/api/classes/' + encodeURIComponent(this.id ?? '') + '/bookings',
    () => ({}),
    [],
  );
  hasBooking() {
    return this.reservations.data().includes(this.selected());
  }
  confirm() {
    const session = this.session();
    if (
      !session ||
      this.booking.unavailable(session) ||
      this.confirmed() ||
      this.pending() ||
      this.hasBooking() ||
      this.reservations.loading() ||
      this.reservations.error() ||
      !this.selected()
    )
      return;
    this.pending.set(true);
    this.booking
      .book(session.id, this.selected())
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe((updated) => this.confirmed.set(updated));
  }
}

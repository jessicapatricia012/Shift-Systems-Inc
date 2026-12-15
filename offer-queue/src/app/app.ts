import { JsonPipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { computeOfferQueue } from '../rules/offer-queue';
import type { Fixture, OfferQueueResult } from '../rules/types';

@Component({
  imports: [JsonPipe],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly result = signal<OfferQueueResult | null>(null);
  protected readonly employeeNames = signal<Record<string, string>>({});

  ngOnInit(): void {
    void this.loadOfferQueue();
  }

  private async loadOfferQueue(): Promise<void> {
    try {
      const response = await fetch('/fixture.json');

      if (!response.ok) {
        throw new Error(`Fixture request failed with status ${response.status}.`);
      }

      const fixture = (await response.json()) as Fixture;
      const result = computeOfferQueue(fixture);

      this.employeeNames.set(
        Object.fromEntries(fixture.employees.map(({ id, name }) => [id, name] as const)),
      );
      this.result.set(result);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.errorMessage.set(`Unable to load the offer queue: ${detail}`);
    } finally {
      this.loading.set(false);
    }
  }
}

import { TestBed } from '@angular/core/testing';
import type { Fixture } from '../rules/types';
import { App } from './app';

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Open shift offer queue');
  });

  it('renders the ranked queue and exclusion reasons after a successful fixture request', async () => {
    const data: Fixture = {
      timezone: 'UTC',
      overtimeThresholdHours: 8,
      minRestHours: 8,
      openShift: {
        id: 'S-1',
        role: 'forklift',
        start: '2026-10-27 08:00',
        end: '2026-10-27 16:00',
      },
      employees: [
        {
          id: 'E1',
          name: 'Overtime Employee',
          roles: ['forklift'],
          seniorityDate: '2010-01-01',
          maxWeeklyHours: 40,
          availability: [{ start: '2026-10-27 08:00', end: '2026-10-27 16:00' }],
          shifts: [{ start: '2026-10-26 08:00', end: '2026-10-26 16:00' }],
        },
        {
          id: 'E2',
          name: 'Regular Employee',
          roles: ['forklift'],
          seniorityDate: '2020-01-01',
          maxWeeklyHours: 40,
          availability: [{ start: '2026-10-27 08:00', end: '2026-10-27 16:00' }],
          shifts: [],
        },
        {
          id: 'E3',
          name: 'Excluded Employee',
          roles: [],
          seniorityDate: '2020-01-01',
          maxWeeklyHours: 40,
          availability: [],
          shifts: [],
        },
      ],
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(data), { status: 200 }),
    );
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(3);
    });

    const compiled = fixture.nativeElement as HTMLElement;
    const tables = compiled.querySelectorAll('table');
    const rows = tables[0].querySelectorAll('tbody tr');
    const cells = (row: Element) =>
      Array.from(row.querySelectorAll('td'), (cell) => cell.textContent?.trim().replace(/\s+/g, ' '));

    expect(fetchMock).toHaveBeenCalledWith('/fixture.json');
    expect(Array.from(rows, cells)).toEqual([
      ['1', 'Regular Employee E2', '8', 'No'],
      ['2', 'Overtime Employee E1', '16', 'Overtime'],
    ]);
    const excludedRow = tables[1].querySelector('tbody tr')!;
    expect(cells(excludedRow)[0]).toBe('Excluded Employee E3');
    expect(
      Array.from(excludedRow.querySelectorAll('.reason-list li'), (reason) =>
        reason.textContent?.trim(),
      ),
    ).toEqual(['NOT_QUALIFIED', 'UNAVAILABLE']);
    expect(compiled.querySelector('[role="status"]')).toBeNull();
    expect(compiled.querySelector('[role="alert"]')).toBeNull();
  });

  it('shows an error and removes the loading message when the fixture request fails', async () => {
    let resolveRequest!: (response: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Loading');
    resolveRequest(new Response(null, { status: 503 }));

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(compiled.querySelector('[role="alert"]')?.textContent).toContain(
        'Unable to load the offer queue: Fixture request failed with status 503.',
      );
    });

    expect(compiled.querySelector('[role="status"]')).toBeNull();
    expect(compiled.querySelectorAll('tbody tr')).toHaveLength(0);
  });
});

import { Component, computed, input } from '@angular/core';

export interface ChartBar {
  label: string;
  /** The bar's length, or null when there is nothing to show (a dash instead of a bar). */
  value: number | null;
  /** Extra text after the value, e.g. "25%". */
  note?: string;
}

/**
 * A small horizontal bar chart. It is a real table with the bars drawn in CSS, and every
 * value is written next to its bar, so nothing depends on colour, hovering or seeing the bars.
 */
@Component({
  selector: 'app-stats-chart',
  template: `
    <table>
      <caption>
        {{
          caption()
        }}
      </caption>
      <thead class="sr-only">
        <tr>
          <th scope="col">{{ labelHeading() }}</th>
          <th scope="col">{{ valueHeading() }}</th>
        </tr>
      </thead>
      <tbody>
        @for (bar of shown(); track bar.label) {
          <tr>
            <th scope="row">{{ bar.label }}</th>
            <td>
              <div class="plot">
                @if (bar.share > 0) {
                  <span class="bar" aria-hidden="true" [style.--share]="bar.share"></span>
                }
                <span class="value">
                  {{ bar.value ?? '—' }}
                  @if (bar.note) {
                    <span class="note">{{ bar.note }}</span>
                  }
                </span>
              </div>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    :host {
      display: block;
      padding: 1rem;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface-sunken);
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    caption {
      padding-bottom: 0.75rem;
      font-family: var(--font-term);
      letter-spacing: 0.06em;
      text-align: left;
      color: var(--text-bright);
    }
    tbody th {
      width: 1%;
      padding: 0.2rem 0.75rem 0.2rem 0;
      font-size: 0.85rem;
      font-weight: 400;
      text-align: left;
      white-space: nowrap;
      color: var(--text-muted);
    }
    td {
      padding: 0.2rem 0;
      border-left: 1px solid var(--border-strong);
    }
    .plot {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .bar {
      /* The longest bar stops short of the edge, leaving room for its value. */
      width: calc((100% - 6rem) * var(--share));
      min-width: 2px;
      height: 0.9rem;
      border-radius: 0 4px 4px 0;
      background: #43a262;
      forced-color-adjust: none;
    }
    .value {
      font-size: 0.85rem;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .value:first-child {
      padding-left: 0.5rem;
    }
    .note {
      margin-left: 0.25rem;
      color: var(--text-muted);
    }
  `,
})
export class StatsChart {
  readonly caption = input.required<string>();
  readonly labelHeading = input.required<string>();
  readonly valueHeading = input.required<string>();
  readonly bars = input.required<readonly ChartBar[]>();

  /** Each bar with its length as a share of the longest one. Bars always start at 0. */
  protected readonly shown = computed(() => {
    const max = Math.max(0, ...this.bars().map((bar) => bar.value ?? 0));
    return this.bars().map((bar) => ({ ...bar, share: max > 0 ? (bar.value ?? 0) / max : 0 }));
  });
}

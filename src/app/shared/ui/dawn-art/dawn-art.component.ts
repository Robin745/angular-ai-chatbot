import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-dawn-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Desktop drawing (> 1020px) -->
    <svg
      class="dawn dawn-desktop"
      viewBox="0 0 1440 440"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <path class="far" d="M0 400H420C700 400 800 330 960 330S1200 372 1440 352V440H0Z" />
      <circle class="sun" cx="1130" cy="158" r="42" />
      <path d="M0 418H560C860 418 900 236 1130 236S1330 360 1440 372V440H0Z" />
    </svg>

    <!-- Tablet drawing (700px - 1020px) -->
    <svg
      class="dawn dawn-tablet"
      viewBox="0 0 768 440"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <path class="far" d="M0 408H200C380 408 440 372 540 372S690 388 768 380V440H0Z" />
      <circle class="sun" cx="632" cy="226" r="32" />
      <path d="M0 420H330C500 420 520 296 632 296S730 366 768 374V440H0Z" />
    </svg>

    <!-- Mobile drawing (< 700px) -->
    <svg
      class="dawn dawn-mobile"
      viewBox="0 0 390 340"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <circle class="sun" cx="318" cy="268" r="15" />
      <path d="M0 318H150C235 318 250 296 318 296S372 310 390 312V340H0Z" />
    </svg>
  `,
  styles: `
    :host {
      position: absolute;
      z-index: -1;
      inset: auto 0 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    .dawn {
      display: none;
      width: 100%;
      height: 100%;
    }

    .dawn path {
      fill: var(--field-deep);
    }

    .dawn .far {
      opacity: 0.45;
    }

    .dawn .sun {
      fill: var(--sun);
    }

    .dawn-desktop {
      display: block;
    }

    @media (max-width: 1020px) {
      .dawn-desktop {
        display: none;
      }
      .dawn-tablet {
        display: block;
      }
    }

    @media (max-width: 699px) {
      .dawn-tablet {
        display: none;
      }
      .dawn-mobile {
        display: block;
      }
    }
  `,
})
export class DawnArtComponent {}

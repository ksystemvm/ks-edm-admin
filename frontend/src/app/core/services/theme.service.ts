// import { DOCUMENT, isPlatformBrowser } from '@angular/common';
// import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';
// import { StorageService } from './storage.service';

// export type ThemeMode = 'light' | 'dark';

// @Injectable({
//   providedIn: 'root',
// })
// export class ThemeService {
//   private readonly THEME_KEY = 'UI_THEME';
  
//   private readonly storage = inject(StorageService);
//   private readonly document = inject(DOCUMENT);
//   private readonly platformId = inject(PLATFORM_ID);

//   readonly theme = signal<ThemeMode>(this.storage.getItem<ThemeMode>(this.THEME_KEY) || 'light');

//   constructor() {
//     effect(() => {
//       const currentTheme = this.theme() || 'light';
//       if (isPlatformBrowser(this.platformId)) {
//         this.document.documentElement.classList.toggle(
//           'dark',
//           currentTheme === 'dark'
//         );
//       }
//     });
//   }

//   toggleTheme(): void {
//     const next: ThemeMode = this.theme() === 'light' ? 'dark' : 'light';
//     this.theme.set(next);
//     this.storage.setItem(this.THEME_KEY, next);
//   }
// }
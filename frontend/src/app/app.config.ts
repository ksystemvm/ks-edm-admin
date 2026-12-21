import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { provideIcons } from '@ng-icons/core';
import {  
  heroTableCells, 
  heroSquares2x2,
  heroChevronLeft,
  heroBars3,
  heroPlus,
} from '@ng-icons/heroicons/outline';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
    provideIcons({
      heroTableCells,
      heroSquares2x2,
      heroChevronLeft, 
      heroBars3,
      heroPlus,
      
    })
  ],
};
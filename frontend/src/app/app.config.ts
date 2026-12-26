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
  heroInformationCircle,
  heroCog,
  heroCog6Tooth,
} from '@ng-icons/heroicons/outline';
import {
  heroInformationCircleSolid,
  heroCogSolid,
} from '@ng-icons/heroicons/solid'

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
      heroInformationCircle,
      heroInformationCircleSolid,
      heroCogSolid,
      heroCog,
      heroCog6Tooth,
    })
  ],
};
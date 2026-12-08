import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Trang chủ | Personal Toolbox',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'tools/svg-library',
    title: 'Thư viện SVG | Personal Toolbox',
    loadComponent: () => import('./features/svg-library/svg-library-page.component').then(m => m.SvgLibraryPageComponent),
  },
  {
    path: '**',
    title: 'Không tìm thấy trang | Personal Toolbox',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];

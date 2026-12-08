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
    path:'tools/svg-editor', title:'Chỉnh SVG đơn giản | Personal Toolbox',
    loadComponent:()=>import('./features/svg-editor/svg-editor-page.component').then(m=>m.SvgEditorPageComponent),
    canDeactivate:[(component:{canLeave():Promise<boolean>})=>component.canLeave()],
  },
  {
    path:'tools/regex-tester',title:'Regex tester | Personal Toolbox',
    loadComponent:()=>import('./features/regex-tester/regex-tester-page.component').then(m=>m.RegexTesterPageComponent),
  },
  {
    path:'tools/html-css-samples',title:'Mẫu HTML/CSS | Personal Toolbox',
    loadComponent:()=>import('./features/html-css-samples/html-css-samples-page.component').then(m=>m.HtmlCssSamplesPageComponent),
  },
  {
    path:'tools/html-entities',title:'Ký tự HTML | Personal Toolbox',
    loadComponent:()=>import('./features/html-entities/html-entities-page.component').then(m=>m.HtmlEntitiesPageComponent),
  },
  {
    path:'tools/regex-library',title:'Thư viện regex | Personal Toolbox',
    loadComponent:()=>import('./features/regex-library/regex-library-page.component').then(m=>m.RegexLibraryPageComponent),
  },
  {
    path: '**',
    title: 'Không tìm thấy trang | Personal Toolbox',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];

import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'users',
    pathMatch: 'full'
  },
  {
    path: 'users',
    loadComponent: () => import('./users/users.component').then(c => c.UsersComponent)
  },
  {
    path: 'ai',
    loadComponent: () => import('./ai-chatbot/ai-chatbot.component').then(c => c.AiChatbotComponent)
  },
];

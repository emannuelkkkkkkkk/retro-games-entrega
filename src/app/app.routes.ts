import { Routes } from '@angular/router';
import { FormJogos } from './jogos/form-jogos/form-jogos';
import { ListaJogos } from './jogos/lista-jogos/lista-jogos';

export const routes: Routes = [
  { path: 'jogos', component: ListaJogos },
  { path: 'jogos/novo', component: FormJogos },
  { path: 'jogos/:id/editar', component: FormJogos },
  { path: '', pathMatch: 'full', redirectTo: 'jogos' },
  { path: '**', redirectTo: 'jogos' },
];

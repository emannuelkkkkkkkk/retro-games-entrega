import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Jogo } from '../model/jogo';

@Injectable({ providedIn: 'root' })
export class JogosService {
  private readonly apiUrl = '/api/jogos';

  constructor(private http: HttpClient) {}

  list(
    nome: string,
    categoria: string,
    pagina: number,
    tamanho: number,
    coluna: string,
    direcao: string,
  ): Observable<HttpResponse<Jogo[]>> {
    let params = new HttpParams().set('_page', pagina + 1).set('_limit', tamanho);

    if (nome) {
      // O operador _like do JSON Server interpreta o valor como expressão regular.
      const nomeLiteral = nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      params = params.set('nome_like', nomeLiteral);
    }

    if (categoria) {
      params = params.set('categoria', categoria);
    }

    if (direcao) {
      params = params.set('_sort', coluna).set('_order', direcao);
    }

    return this.http.get<Jogo[]>(this.apiUrl, { params, observe: 'response' });
  }

  getOne(id: number): Observable<Jogo> {
    return this.http.get<Jogo>(`${this.apiUrl}/${id}`);
  }

  create(jogo: Omit<Jogo, 'id'>): Observable<Jogo> {
    return this.http.post<Jogo>(this.apiUrl, jogo);
  }

  update(id: number, jogo: Omit<Jogo, 'id'>): Observable<Jogo> {
    return this.http.put<Jogo>(`${this.apiUrl}/${id}`, jogo);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

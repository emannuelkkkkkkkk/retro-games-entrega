export const CATEGORIAS = [
  'Ação',
  'Aventura',
  'Corrida',
  'Luta',
  'Plataforma',
  'RPG',
  'Terror',
] as const;

export type Categoria = (typeof CATEGORIAS)[number];

export interface Jogo {
  id: number;
  nome: string;
  descricao: string;
  preco: number;
  categoria: Categoria;
  console: string;
  ano: number;
}

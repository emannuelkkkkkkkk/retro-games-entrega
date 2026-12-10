import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CurrencyPipe } from '@angular/common';
import { afterNextRender, Component, ElementRef, Injector, OnDestroy, OnInit, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ConfirmarExclusao } from '../confirmar-exclusao/confirmar-exclusao';
import { CATEGORIAS, Jogo } from '../model/jogo';
import { JogosService } from '../service/jogos.service';

@Component({
  selector: 'app-lista-jogos',
  imports: [
    CurrencyPipe, MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatPaginatorModule, MatSelectModule, MatSnackBarModule, MatSortModule,
    MatTableModule, MatTooltipModule,
  ],
  templateUrl: './lista-jogos.html',
  styleUrl: './lista-jogos.css',
})
export class ListaJogos implements OnInit, OnDestroy {
  readonly categorias = CATEGORIAS;
  readonly tamanhosPagina = [5, 10, 15];
  readonly colunas = [
    { id: 'nome', rotulo: 'Nome', ordenavel: true },
    { id: 'descricao', rotulo: 'Descrição' },
    { id: 'categoria', rotulo: 'Categoria' },
    { id: 'console', rotulo: 'Console' },
    { id: 'ano', rotulo: 'Ano', ordenavel: true },
    { id: 'preco', rotulo: 'Preço', ordenavel: true },
  ];

  colunasVisiveis = this.colunas.map((coluna) => coluna.id);
  displayedColumns = [...this.colunasVisiveis, 'acoes'];
  jogos: Jogo[] = [];
  nomeBusca = '';
  categoriaSelecionada = '';
  pagina = 0;
  tamanhoPagina = this.tamanhosPagina[0];
  total = 0;
  ordenacao: Sort = { active: '', direction: '' };
  carregando = true;
  erro = false;
  excluindo = false;

  private consulta?: Subscription;
  private esperaBusca?: ReturnType<typeof setTimeout>;
  private idParaFocar?: number;
  private readonly regiaoTabela = viewChild.required<ElementRef<HTMLElement>>('regiaoTabela');

  constructor(
    private jogosService: JogosService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private liveAnnouncer: LiveAnnouncer,
    private injector: Injector,
  ) {
    const id = router.currentNavigation()?.extras.info;
    if (typeof id === 'number') {
      this.idParaFocar = id;
    }
  }

  ngOnInit(): void {
    this.restaurarConsulta();
    this.carregarJogos();
  }

  ngOnDestroy(): void {
    clearTimeout(this.esperaBusca);
    this.consulta?.unsubscribe();
  }

  carregarJogos(): void {
    clearTimeout(this.esperaBusca);
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.erro = false;

    this.consulta = this.jogosService.list(
      this.nomeBusca.trim(), this.categoriaSelecionada, this.pagina, this.tamanhoPagina,
      this.ordenacao.active, this.ordenacao.direction,
    ).subscribe({
      next: (resposta) => {
        const jogos = resposta.body ?? [];
        this.total = Number(resposta.headers.get('X-Total-Count') ?? jogos.length);
        const ultimaPagina = Math.max(0, Math.ceil(this.total / this.tamanhoPagina) - 1);

        if (this.pagina > ultimaPagina) {
          this.pagina = ultimaPagina;
          this.atualizarConsulta();
          return;
        }

        this.jogos = jogos;
        this.carregando = false;
        this.restaurarFoco();
      },
      error: () => {
        this.jogos = [];
        this.total = 0;
        this.carregando = false;
        this.erro = true;
        this.snackBar.open('Não foi possível carregar os jogos.', 'Fechar', { duration: 4000 });
        this.restaurarFoco();
      },
    });
  }

  agendarBusca(nome: string): void {
    this.nomeBusca = nome;
    this.pagina = 0;
    this.carregando = true;
    this.consulta?.unsubscribe();
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => this.atualizarConsulta(), 300);
  }

  buscarJogos(nome: string, categoria = this.categoriaSelecionada): void {
    this.nomeBusca = nome;
    this.categoriaSelecionada = categoria;
    this.pagina = 0;
    this.atualizarConsulta();
  }

  mudarPagina(evento: PageEvent): void {
    this.pagina = evento.pageIndex;
    this.tamanhoPagina = evento.pageSize;
    this.atualizarConsulta();
  }

  ordenarJogos(ordenacao: Sort): void {
    this.ordenacao = ordenacao;
    this.pagina = 0;
    this.atualizarConsulta();

    const coluna = this.colunas.find((item) => item.id === ordenacao.active);
    const direcao = ordenacao.direction === 'asc' ? 'crescente' : 'decrescente';
    const mensagem = coluna && ordenacao.direction
      ? 'Ordenação por ' + coluna.rotulo + ' em ordem ' + direcao + '.'
      : 'Ordenação removida.';
    void this.liveAnnouncer.announce(mensagem);
  }

  atualizarColunas(selecionadas: string[]): void {
    this.aplicarColunas(selecionadas);

    if (this.ordenacao.direction && !selecionadas.includes(this.ordenacao.active)) {
      this.ordenarJogos({ active: '', direction: '' });
    } else {
      this.atualizarUrl();
    }
  }

  onAdd(): void {
    void this.router.navigate(['/jogos', 'novo'], { queryParams: this.parametrosDaLista() });
  }

  onEdit(id: number): void {
    void this.router.navigate(['/jogos', id, 'editar'], { queryParams: this.parametrosDaLista() });
  }

  onDelete(jogo: Jogo): void {
    const confirmacao = this.dialog.open<ConfirmarExclusao, string, boolean>(ConfirmarExclusao, {
      data: jogo.nome,
      autoFocus: 'first-tabbable',
    });

    confirmacao.afterClosed().subscribe((confirmado) => {
      if (!confirmado) {
        return;
      }

      this.excluindo = true;
      this.jogosService.delete(jogo.id).subscribe({
        next: () => {
          this.excluindo = false;
          this.snackBar.open('Jogo excluído com sucesso!', 'Fechar', { duration: 3500 });
          this.carregarJogos();
        },
        error: () => {
          this.excluindo = false;
          this.snackBar.open('Erro ao excluir o jogo.', 'Fechar', { duration: 4000 });
        },
      });
    });
  }

  private aplicarColunas(selecionadas: string[]): void {
    this.colunasVisiveis = selecionadas;
    this.displayedColumns = [...selecionadas, 'acoes'];
  }

  private restaurarFoco(): void {
    const id = this.idParaFocar;
    if (id === undefined) {
      return;
    }

    this.idParaFocar = undefined;
    afterNextRender(() => {
      const regiao = this.regiaoTabela().nativeElement;
      const botaoEditar = regiao.querySelector<HTMLButtonElement>(`[data-editar="${id}"]`);
      (botaoEditar ?? regiao).focus();
    }, { injector: this.injector });
  }

  private restaurarConsulta(): void {
    const params = this.route.snapshot.queryParamMap;
    this.nomeBusca = params.get('busca') ?? '';
    this.categoriaSelecionada = this.categorias.find((categoria) => categoria === params.get('categoria')) ?? '';

    const pagina = Number(params.get('pagina'));
    if (Number.isSafeInteger(pagina) && pagina > 0) {
      this.pagina = pagina - 1;
    }

    const tamanho = Number(params.get('porPagina'));
    if (this.tamanhosPagina.includes(tamanho)) {
      this.tamanhoPagina = tamanho;
    }

    const ocultas = params.get('ocultar')?.split(',') ?? [];
    this.aplicarColunas(this.colunas.map((coluna) => coluna.id).filter((id) => !ocultas.includes(id)));

    const ativa = params.get('ordenar');
    const direcao = params.get('direcao');
    const coluna = this.colunas.find((item) => item.id === ativa && item.ordenavel);
    if (coluna && this.colunasVisiveis.includes(coluna.id) && (direcao === 'asc' || direcao === 'desc')) {
      this.ordenacao = { active: coluna.id, direction: direcao };
    }
  }

  private parametrosDaLista(): Params {
    const ocultas = this.colunas.filter((coluna) => !this.colunasVisiveis.includes(coluna.id));
    return {
      busca: this.nomeBusca.trim() || null,
      categoria: this.categoriaSelecionada || null,
      pagina: this.pagina > 0 ? this.pagina + 1 : null,
      porPagina: this.tamanhoPagina === this.tamanhosPagina[0] ? null : this.tamanhoPagina,
      ordenar: this.ordenacao.direction ? this.ordenacao.active : null,
      direcao: this.ordenacao.direction || null,
      ocultar: ocultas.length ? ocultas.map((coluna) => coluna.id).join(',') : null,
    };
  }

  private atualizarConsulta(): void {
    this.atualizarUrl();
    this.carregarJogos();
  }

  private atualizarUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.parametrosDaLista(),
      replaceUrl: true,
    });
  }
}

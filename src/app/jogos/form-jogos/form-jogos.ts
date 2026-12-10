import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { CATEGORIAS, Categoria } from '../model/jogo';
import { JogosService } from '../service/jogos.service';

@Component({
  selector: 'app-form-jogos',
  imports: [
    ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatSnackBarModule,
  ],
  templateUrl: './form-jogos.html',
  styleUrl: './form-jogos.css',
})
export class FormJogos implements OnInit {
  readonly categorias = CATEGORIAS;
  readonly anoMinimo = 1972;
  readonly anoAtual = new Date().getFullYear();
  readonly id: number | null;
  readonly form;

  carregando = false;
  erroAoCarregar = false;
  salvando = false;

  constructor(
    formBuilder: FormBuilder,
    private jogosService: JogosService,
    route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {
    const id = route.snapshot.paramMap.get('id');
    this.id = id === null ? null : Number(id);

    const textoObrigatorio = [Validators.required, Validators.pattern(/\S/)];
    this.form = formBuilder.group({
      nome: formBuilder.nonNullable.control('', textoObrigatorio),
      descricao: formBuilder.nonNullable.control('', textoObrigatorio),
      categoria: formBuilder.control<Categoria | null>(null, Validators.required),
      console: formBuilder.nonNullable.control('', textoObrigatorio),
      ano: formBuilder.control<number | null>(null, [
        Validators.required,
        Validators.min(this.anoMinimo),
        Validators.max(this.anoAtual),
        Validators.pattern(/^\d{4}$/),
      ]),
      preco: formBuilder.control<number | null>(null, [
        Validators.required, Validators.min(0), Validators.pattern(/^\d+(\.\d{1,2})?$/),
      ]),
    });
  }

  ngOnInit(): void {
    if (this.id === null) {
      return;
    }

    this.carregando = true;
    this.jogosService.getOne(this.id).subscribe({
      next: (jogo) => {
        this.form.patchValue(jogo);
        this.carregando = false;
      },
      error: () => {
        this.carregando = false;
        this.erroAoCarregar = true;
        this.snackBar.open('Não foi possível carregar o jogo.', 'Fechar', { duration: 4000 });
      },
    });
  }

  onSubmit(formulario: HTMLFormElement): void {
    if (this.carregando || this.erroAoCarregar || this.salvando) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const primeiroInvalido = Object.keys(this.form.controls).find((campo) => this.form.get(campo)?.invalid);
      if (primeiroInvalido) {
        formulario.querySelector<HTMLElement>(`[formControlName="${primeiroInvalido}"]`)?.focus();
      }
      return;
    }

    const { nome, descricao, categoria, console, ano, preco } = this.form.getRawValue();
    if (categoria === null || ano === null || preco === null) {
      return;
    }

    const jogo = { nome: nome.trim(), descricao: descricao.trim(), categoria, console: console.trim(), ano, preco };
    const requisicao = this.id === null
      ? this.jogosService.create(jogo)
      : this.jogosService.update(this.id, jogo);

    this.salvando = true;
    requisicao.subscribe({
      next: () => {
        const mensagem = this.id === null ? 'Jogo cadastrado com sucesso!' : 'Jogo atualizado com sucesso!';
        this.snackBar.open(mensagem, 'Fechar', { duration: 3500 });
        this.voltarParaLista();
      },
      error: () => {
        this.salvando = false;
        this.snackBar.open('Erro ao salvar o jogo.', 'Fechar', { duration: 4000 });
      },
    });
  }

  onCancel(): void {
    this.voltarParaLista();
  }

  private voltarParaLista(): void {
    void this.router.navigate(['/jogos'], { queryParamsHandling: 'preserve', info: this.id });
  }
}

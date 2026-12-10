import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-confirmar-exclusao',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './confirmar-exclusao.html',
})
export class ConfirmarExclusao {
  constructor(@Inject(MAT_DIALOG_DATA) readonly nome: string) {}
}

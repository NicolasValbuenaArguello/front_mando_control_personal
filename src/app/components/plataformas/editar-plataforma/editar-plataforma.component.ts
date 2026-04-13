import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-editar-plataforma',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './editar-plataforma.component.html',
  styleUrls: ['./editar-plataforma.component.css']
})
export class EditarPlataformaComponent {

  @Input() vehiculo: any;
  @Output() cerrar = new EventEmitter<void>();
  @Output() guardar = new EventEmitter<any>();

  guardarCambios() {
    this.guardar.emit(this.vehiculo);
  }
}

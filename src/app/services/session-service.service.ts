import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SessionService {

  getRoles(): string[] {
    return JSON.parse(localStorage.getItem('roles') || '[]');
  }

  getPermisos(): string[] {
    return JSON.parse(localStorage.getItem('permisos') || '[]');
  }

  tieneRol(rol: string): boolean {
    return this.getRoles().includes(rol);
  }

  tienePermiso(permiso: string): boolean {
    return this.getPermisos().includes(permiso);
  }

  limpiar() {
    localStorage.clear();
  }
}

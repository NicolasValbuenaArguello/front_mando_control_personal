import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  private api = 'http://localhost:8001/api';

  constructor(private http: HttpClient) {}

  // ========================
  // GRADOS
  // ========================

  getGrados(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/grados`);
  }

  // ========================
  // DIVISIONES
  // ========================

  getDivisiones(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/divisiones`);
  }

  // ========================
  // BRIGADAS
  // ========================

  getBrigadas(division:number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/brigadas/${division}`);
  }

  // ========================
  // BATALLONES
  // ========================

  getBatallones(brigada:number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/batallones/${brigada}`);
  }

  // ========================
  // ROLES
  // ========================

  getRoles(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/roles`);
  }

  // ========================
  // PAGINAS
  // ========================

  getPaginas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/paginas`);
  }

  // ========================
  // CREAR USUARIO
  // ========================

  crearUsuario(data:FormData): Observable<any> {
    return this.http.post(`${this.api}/usuarios`, data);
  }

  // ========================
  // LISTAR USUARIOS
  // ========================

  getUsuarios(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/usuarios`);
  }
  obtenerUsuarios(){
    return this.http.get<any[]>(this.api + "/usuarios/permisos");
  }
  // ========================
// ACTUALIZAR USUARIO
// ========================

actualizarUsuario(id:number, data:FormData): Observable<any> {
  return this.http.put(`${this.api}/usuarios/${id}`, data);
}
// ========================
// ELIMINAR USUARIO
// ========================

eliminarUsuario(id:number){
  return this.http.delete(`${this.api}/usuarios/${id}`);
}
}
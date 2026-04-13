import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { UsuariosService } from '../../../services/usuarios.service';
import { CrearUsuarioComponent } from '../crear-usuario/crear-usuario.component';
import { PermisoService } from '../../../services/permiso.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, CrearUsuarioComponent],
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.css']
})
export class UsuariosComponent implements OnInit {

  usuarios:any[]=[];

  usuarioSeleccionado:any=null;
  usuarioEditar:any=null;

  servidorArchivos="http://localhost:9000/files";

  constructor(private usuariosService:UsuariosService, public  permisoService: PermisoService){}

  ngOnInit(){
    this.cargarUsuarios();
  }

  cargarUsuarios(){

    this.usuariosService.obtenerUsuarios()
    .subscribe((res:any)=>{
      this.usuarios=res;
    });

  }

  obtenerFoto(ruta:string){

    if(!ruta){
      return "assets/user.png";
    }

    ruta=ruta.replace("uploads/","");

    return `${this.servidorArchivos}/${ruta}`;
  }

  /* =========================
     PERMISOS
  ========================= */

  abrirPermisos(usuario:any){
    this.usuarioSeleccionado=usuario;
  }

  cerrarPermisos(){
    this.usuarioSeleccionado=null;
  }

  /* =========================
     EDITAR
  ========================= */

  abrirEditar(usuario:any){
    this.usuarioEditar={...usuario};
  }

  cerrarEditar(){
    this.usuarioEditar=null;
  }

  usuarioActualizado(){
    this.cerrarEditar();
    this.cargarUsuarios();
  }
fotoModal:any=null;
zoom:number=1;

verFoto(ruta:string){

this.fotoModal=this.obtenerFoto(ruta);
this.zoom=1;

document.addEventListener("keydown",this.cerrarConEsc);

}
cerrarFoto(){

this.fotoModal=null;
this.zoom=1;

document.removeEventListener("keydown",this.cerrarConEsc);

}
cerrarConEsc=(event:any)=>{

if(event.key==="Escape"){
this.cerrarFoto();
}

}
zoomFoto(event:any){

event.preventDefault()

if(event.deltaY < 0){

this.zoom+=0.1

}else{

this.zoom-=0.1

}

if(this.zoom < 1) this.zoom=1
if(this.zoom > 4) this.zoom=4

}
eliminarUsuario(usuario:any){

if(!confirm("¿Seguro que desea eliminar este usuario?")){
return;
}

this.usuariosService.eliminarUsuario(usuario.id)
.subscribe(()=>{

alert("Usuario eliminado")

this.cargarUsuarios()

})

}


}
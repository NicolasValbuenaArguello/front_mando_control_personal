import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PermisoService {

  paginas:any[]=[];

  cargar(){

    const data=localStorage.getItem("paginas");
    

    if(data){
      this.paginas=JSON.parse(data);
    }

  }

tienePermiso(ruta:string){

  const rol = localStorage.getItem("rol");

  if(rol === "SUPER"){
    return true;
  }

  const p=this.paginas.find(x=>ruta.startsWith(x.ruta));
  // console.log(p)
  return p?.permiso ?? false;

}
puedeCrear(ruta:string){

  const rol = localStorage.getItem("rol");

  if(rol === "SUPER"){
    return true;
  }

  const p=this.paginas.find(x=>ruta.startsWith(x.ruta));

  return p?.crear ?? false;

}

puedeVer(ruta:string){

  const rol = localStorage.getItem("rol");

  if(rol === "SUPER"){
    return true;
  }

  const p=this.paginas.find(x=>ruta.startsWith(x.ruta));

  return p?.ver ?? false;

}

puedeEditar(ruta:string){

  const rol = localStorage.getItem("rol");

  if(rol === "SUPER"){
    return true;
  }

  const p=this.paginas.find(x=>ruta.startsWith(x.ruta));

  return p?.editar ?? false;

}

puedeEliminar(ruta:string){

  const rol = localStorage.getItem("rol");

  if(rol === "SUPER"){
    return true;
  }

  const p=this.paginas.find(x=>ruta.startsWith(x.ruta));

  return p?.eliminar ?? false;

}
}
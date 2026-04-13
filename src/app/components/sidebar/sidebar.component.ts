import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter, Subscription } from 'rxjs';
import { LayoutService } from '../../services/layout.service';
import { PermisoService } from '../../services/permiso.service';

interface SubMenu {
  label: string;
  route: string;
}

interface MenuItem {
  label: string;
  icon: string;
  route?: string;
  expanded?: boolean;
  children?: SubMenu[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {

  menu: MenuItem[] = [];
  rolUsuario:string = "";
  paginasPermitidas: string[] = [];
  private routeSub?: Subscription;

  constructor(
    public layout: LayoutService,
    private router: Router,
    private permisoService: PermisoService
  ) {}

  ngOnInit(): void {

    const data = localStorage.getItem('paginas');
    this.rolUsuario = localStorage.getItem("rol") || "";

    this.permisoService.cargar();

    if (data) {

      const paginas = JSON.parse(data);

      this.paginasPermitidas = paginas
        .filter((p:any)=>p.ver)
        .map((p:any)=>p.ruta);

    }

    this.construirMenu();
    this.actualizarEstadoMenuPorRuta(this.router.url);

    this.routeSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.actualizarEstadoMenuPorRuta(event.urlAfterRedirects));

  }

  construirMenu(){

    this.menu = [

      {
        label:'Dashboard',
        icon:'🏠',
        route:'/dashboard'
      },

      {
        label:'Usuarios',
        icon:'👤',
        children:[
          {label:'Usuarios Ingreso', route:'/usuarios/nuevos'},
          {label:'Usuarios Listados', route:'/usuarios/listado'}
        ]
      },

      {
        label:'Personal',
        icon:'👥',
        children:[
          {label:'Cargue Personal', route:'/personal/cargue'},
          {label:'Dashboard Personal', route:'/personal/dashboard'}
        ]
      },

      {
        label:'Armamento',
        icon:'🧰',
        children:[
          {label:'Cargue Armamento', route:'/armamento/cargue'},
          {label:'Dashboard Armamento', route:'/armamento/dashboard'}
        ]
      },

      {
        label:'Vehiculos',
        icon:'🚛',
        children:[
          {label:'Cargue Vehiculos', route:'/vehiculos/cargue'},
          {label:'Dashboard Vehiculos', route:'/vehiculos/dashboard'}
        ]
      },

      {
        label:'Caninos',
        icon:'🐕',
        children:[
          {label:'Cargue Caninos', route:'/caninos/cargue'},
          {label:'Dashboard Caninos', route:'/caninos/dashboard'}
        ]
      },

      {
        label:'Operaciones',
        icon:'🛰️',
        children:[
          {label:'Cargue operaciones', route:'/operaciones/cargue'},
          {label:'Dashboard Operaciones', route:'/operaciones/dashboard'}
        ]
      },

      {
        label:'Alimentacion',
        icon:'🍽️',
        children:[
          {label:'Alimentacion', route:'/alimentacion'},
          {label:'Dashboard Alimentacion', route:'/alimentacion/dashboard'}
        ]
      },

      {
        label:'Calendario',
        icon:'📅',
        children:[
          {label:'Calendario', route:'/calendario'}
        ]
      },

      {
        label:'Chat',
        icon:'💬',
        children:[
          {label:'Chat', route:'/chat'}
        ]
      }

    ];

  }

  toggle(item: MenuItem) {
    if (item.children) {
      const nextState = !item.expanded;
      this.menu.forEach((m) => {
        if (m !== item && m.children) {
          m.expanded = false;
        }
      });
      item.expanded = nextState;
    } else if (item.route) {
      this.router.navigate([item.route]);
    }
  }

  navigate(route?: string) {
    if (!route) {
      return;
    }
    this.router.navigate([route]);
  }

  isActive(item: MenuItem): boolean {
    if (item.route) {
      return this.router.url.startsWith(item.route);
    }
    return !!item.expanded || this.tieneRutaActiva(item);
  }

  isCurrentMenu(item: MenuItem): boolean {
    if (item.route) {
      return this.router.url.startsWith(item.route);
    }

    return this.tieneRutaActiva(item);
  }

  isCurrentSubmenu(route: string): boolean {
    return this.router.url.startsWith(route);
  }

  toggleSidebar() {
    this.layout.toggleSidebar();
  }

  hasAccess(route: string) {
    if (this.rolUsuario === 'SUPER') {
      return true;
    }

    const existePermiso = this.permisoService.paginas.some((p: any) => route.startsWith(p.ruta));
    if (!existePermiso) {
      // If route is not configured yet in permissions backend, keep it visible.
      return true;
    }

    return this.permisoService.tienePermiso(route);
  }

  logout(){

    localStorage.clear();
    this.router.navigate(['']);

  }

  
tieneAccesoMenu(item: MenuItem): boolean {
  if (this.rolUsuario === 'SUPER') {
    return true;
  }

  if (item.route) {
    return this.hasAccess(item.route);
  }

  if (!item.children || item.children.length === 0) {
    return false;
  }

  return item.children.some((c) => this.hasAccess(c.route));
}

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  private tieneRutaActiva(item: MenuItem): boolean {
    if (!item.children?.length) {
      return false;
    }

    return item.children.some((child) => this.router.url.startsWith(child.route));
  }

  private actualizarEstadoMenuPorRuta(url: string): void {
    this.menu.forEach((item) => {
      if (!item.children?.length) {
        item.expanded = false;
        return;
      }

      const hasActiveChild = item.children.some((child) => url.startsWith(child.route));
      item.expanded = hasActiveChild;
    });
  }

}
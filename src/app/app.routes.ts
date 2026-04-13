import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { NosotrosComponent } from './components/nosotros/nosotros.component';

import { DashboardComponent } from './components/dashboard/dashboard.component';

import { ListadoPlataformasComponent } from './components/plataformas/listado-plataformas/listado-plataformas.component';

import { CrearUsuarioComponent } from './components/usuarios/crear-usuario/crear-usuario.component';

import { PrivateLayoutComponent } from './layouts/private-layout/private-layout.component';

import { authGuard } from './guards/auth.guard';
import { UsuariosComponent } from './components/usuarios/usuarios/usuarios.component';
import { ExcelUploadComponent } from './components/Personal/excel-upload/excel-upload.component';
import { DashboardPersonalComponent } from './components/Personal/dashboard-personal/dashboard-personal.component';
import { FeaturePlaceholderComponent } from './components/feature-placeholder/feature-placeholder.component';
import { CargueArmamentoComponent } from './components/armamento/cargue-armamento/cargue-armamento.component';
import { DashboardArmamentoComponent } from './components/armamento/dashboard-armamento/dashboard-armamento.component';

export const routes: Routes = [

{ path:'', component:LoginComponent },

{ path:'nosotros', component:NosotrosComponent },

{
  path:'',
  component:PrivateLayoutComponent,
  canActivate:[authGuard],

  children:[

    { path:'dashboard', component:DashboardComponent },

    // USUARIOS
    { path:'usuarios/nuevos', component:CrearUsuarioComponent },
    { path:'usuarios/listado', component:UsuariosComponent },

    // PERSONAL
    { path:'personal/cargue', component:ExcelUploadComponent },
    { path:'personal/dashboard', component:DashboardPersonalComponent },

    // ARMAMENTO
    { path:'armamento/cargue', component:CargueArmamentoComponent },
    { path:'armamento/dashboard', component:DashboardArmamentoComponent },

    // VEHICULOS
    { path:'vehiculos/cargue', component:FeaturePlaceholderComponent, data:{ title:'Cargue Vehiculos', description:'Gestion vehiculos novedades' } },
    { path:'vehiculos/dashboard', component:FeaturePlaceholderComponent, data:{ title:'Dashboard Vehiculos', description:'Panel principal vehiculos' } },

    // CANINOS
    { path:'caninos/cargue', component:FeaturePlaceholderComponent, data:{ title:'Cargue Caninos', description:'Gestion caninos novedades' } },
    { path:'caninos/dashboard', component:FeaturePlaceholderComponent, data:{ title:'Dashboard Caninos', description:'Panel principal caninos' } },

    // OPERACIONES
    { path:'operaciones/cargue', component:FeaturePlaceholderComponent, data:{ title:'Cargue operaciones', description:'Gestion operaciones novedades' } },
    { path:'operaciones/dashboard', component:FeaturePlaceholderComponent, data:{ title:'Dashboard Operaciones', description:'Panel principal operaciones' } },

    // ALIMENTACION
    { path:'alimentacion', component:FeaturePlaceholderComponent, data:{ title:'Alimentacion', description:'Gestion alimentacion novedades' } },
    { path:'alimentacion/dashboard', component:FeaturePlaceholderComponent, data:{ title:'Dashboard Alimentacion', description:'Panel principal alimentacion' } },

    // CHAT
    { path:'chat', component:FeaturePlaceholderComponent, data:{ title:'Chat', description:'Chat interno' } },

    // UNIDADES
    { path:'unidades/divisiones', component:ListadoPlataformasComponent },
    { path:'unidades/brigadas', component:ListadoPlataformasComponent },
    { path:'unidades/batallones', component:ListadoPlataformasComponent },

    // ORDENES
    { path:'ordenes/crear', component:DashboardComponent },
    { path:'ordenes/listado', component:ListadoPlataformasComponent },

    { path:'calendario', component:DashboardComponent },

    { path:'reportes', component:DashboardComponent },

    { path:'configuracion', component:DashboardComponent }

  ]

},

{ path:'**', redirectTo:'' }

];
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { Subject, Subscription, of } from 'rxjs';
import { catchError, takeUntil } from 'rxjs/operators';

interface BackendRow {
  categoria: string;
  [grado: string]: string | number;
}

interface BackendPayload {
  grados: string[];
  data: BackendRow[];
}

interface ValorPorGrado {
  grado: string;
  valor: number;
  ancho: number;
}

interface FilaPivot {
  categoriaCompleta: string;
  grupo: string;
  etiqueta: string;
  total: number;
  valores: ValorPorGrado[];
}

interface GrupoPivot {
  nombre: string;
  total: number;
  filas: FilaPivot[];
}

interface GraficoItem {
  etiqueta: string;
  valor: number;
  ancho: number;
  color: string;
}

interface DonaSegmento {
  etiqueta: string;
  valor: number;
  porcentaje: number;
  color: string;
}

interface ListadoPersonalItem {
  grado: string;
  apellidos_nombres: string;
  cc: string;
  division: string;
  brigada: string;
  batallon: string;
  compania: string;
  peloton: number | null;
  relacion_mando: string;
  ciclo: string;
  actividad: string;
  ubicacion: string;
  cargo_especialidad: string;
  sexo: string;
  contacto_emergencia: string;
  telefono: string;
  rh: string;
  fecha_informacion: string | null;
}

interface ListadoPersonalResponse {
  total: number;
  data: ListadoPersonalItem[];
}

@Component({
  selector: 'app-dashboard-personal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard-personal.component.html',
  styleUrls: ['./dashboard-personal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardPersonalComponent implements OnInit, OnDestroy {
  private readonly API = 'http://localhost:8002/api/personal/estadisticas';
  private readonly API_LISTADO = 'http://localhost:8002/api/personal/listado';
  private readonly API_LISTADO_EMERGENCIA = 'http://localhost:8002/api/personal/listado-emergencia';
  private readonly API_LISTADO_PDF = 'http://localhost:8002/api/personal/listado-pdf';
  private readonly API_PARTE_DIARIO_PDF = 'http://localhost:8002/api/personal/parte-diario-pdf';
  private readonly API_LISTADO_JSON = 'http://localhost:8002/api/personal/listado-json';
  private readonly ORDEN_GRADOS = [
    'GR', 'MG', 'BG', 'CR', 'TC', 'MY', 'CT', 'TE', 'ST', 'SMC',
    'SM', 'SP', 'SV', 'SS', 'CP', 'CS', 'C3', 'SLP', 'SL18', 'SL12'
  ];

  private readonly PALETA = [
    '#2563eb', '#0ea5e9', '#14b8a6', '#22c55e',
    '#84cc16', '#f59e0b', '#f97316', '#a855f7',
    '#06b6d4', '#64748b'
  ];

  cargando = true;
  error = '';
  avisoFiltro = '';
  filtroFecha = '';
  filtroBusqueda = '';
  filtroCompania = '';
  filtroPeloton = '';
  filtroDivision = '';
  filtroBrigada = '';
  filtroBatallon = '';
  filtroRelacionMando = '';
  filtroCiclo = '';
  filtroActividad = '';
  filtroUbicacion = '';

  opcionesRelacionMando: string[] = [
    'ORGÁNICA',
    'AGREGADA',
    'CONTROL OPERACIONAL',
    'ASIGNADA',
    'CONTROL ADMINISTRATIVO',
    'CONTROL TÁCTICO',
    'SEGREGADO'
  ];

  opcionesCiclo: string[] = ['OPERACIÓN', 'NOVEDAD'];
  opcionesActividad: string[] = ['OPERACIONES', 'DESCANSO', 'ENTRENAMIENTO', 'PERSONAL', 'JURIDICA', 'SANIDAD'];

  opcionesUbicacion: string[] = ['AREA DE OPERACIONES', 'PDMAT', 'PMAD', 'PERSONAL', 'JURIDICA', 'SANIDAD',
'BAJA EN TRAMITE RETIRO',
'COMISIÓN ADMINISTRATIVA',
'COMISIÓN DE ESTUDIOS',
'COMISIÓN DEPORTIVA',
'COMISIÓN DEL SERVICIO',
'DESAPARECIDOS',
'FALLECIDO',
'INASISTENCIAS-AUSENCIA POR PRESUNTA INASISTENCIA AL SERVICIO',
'PENDIENTE PRESENTACIÓN-TRASLADO',
'PENDIENTE PRESENTACIÓN PERMISO',
'RETIRADO',
'RETIRO ASISTIDO-COMISIÓN DE ESTUDIOS',
'RETIRO EN TRAMITE',
'SECUESTRADO',
'PERSONAL AGREGADO EN EL SINAI',
'TERCER EXAMEN MÉDICO',
'LICENCIAS',
'CURSO LEY',
'CURSO COMBATE Y CAPACITACIÓN',
'ESPECIAL',
'PLAN DE MORAL(PERMISO)',
'VACACIONES',
'DECLARATORIA VACANCIA EN EL CARGO-AUSENCIA POR PRESUNTA INASISTENCIA AL SERVICIO',
'DESERTOR AUSENTE',
'DESERTOR PRESENTE',
'DETENIDO O EN PRISIÓN',
'EVADIDO',
'JUSTICIA CIVIL PENDIENTE POR JUSTICIA',
'JUSTICIA PENAL MILITAR-PENDIENTE POR JUSTICIA',
'SUSPENSIÓN',
'INCAPACIDAD ENFERMEDAD PROFESIONAL LEY 100',
'INCAPACIDAD ENFERMEDAD GENERAL LEY 100',
'EXCUSA DE SERVICIO',
'ARL/EPS-INCAPACIDAD ENFERMEDAD GENERAL LEY 100',
'ARL/EPS-INCAPACIDAD ENFERMEDAD PROFESIONAL LEY 100',
'BASAN-EXCUSA DE SERVICIO',
'BONZA-EXCUSA DE SERVICIO',
'DISMED-EXCUSA DE SERVICIO',
'EXCUSA SERVICIO-EXCUSA DE SERVICIO',
'HOMIC-EXCUSA DE SERVICIO',
'HOSMIO-EXCUSA DE SERVICIO',
'LA INMACULADA-EXCUSA DE SERVICIO',
'TRAMBUL-EXCUSA DE SERVICIO',
'HERIDOS EN COMBATE',

];
  notaInstitucional = '';
  descargandoListado = false;
  descargandoEmergencia = false;
  cargandoListado = false;
  listadoData: ListadoPersonalItem[] = [];
  listadoTotal = 0;
  grados: string[] = [];
  filas: FilaPivot[] = [];
  grupos: GrupoPivot[] = [];
  gradoSeleccionado = '';
  readonly skeletonItems = [1, 2, 3, 4];

  modalFiltrosAbierto = false;
  modalListadoAbierto = false;
  menuPersonaAbierto = false;
  menuPersonaX = 0;
  menuPersonaY = 0;
  personaMenuSeleccionada: ListadoPersonalItem | null = null;
  modalPersonaDetalleAbierto = false;
  personaDetalle: ListadoPersonalItem | null = null;

  modalGrupoAbierto = false;
  grupoModal: GrupoPivot | null = null;

  modalDetalleAbierto = false;
  filaModal: FilaPivot | null = null;

  modalGraficaAbierto = false;
  graficaTitulo = '';
  tipoGrafica: 'barras' | 'dona' | 'informe' = 'barras';
  ordenGrafica: 'desc' | 'asc' = 'desc';
  serieGradosGrafica: GraficoItem[] = [];
  serieCategoriasGrafica: GraficoItem[] = [];

  comentarios = new Map<string, string>();
  comentarioTexto = '';
  editandoComentario = false;

  private readonly destroy$ = new Subject<void>();
  private consultaSub: Subscription | null = null;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.filtroFecha = this.getTodayIso();
    this.avisoFiltro = 'Consultando registros con la fecha actual...';
    this.cargarDatos();
  }

  cargarDatos(): void {
    if (!this.filtroFecha) {
      this.cargando = false;
      this.error = '';
      this.avisoFiltro = 'Seleccione una fecha para consultar los registros del personal.';
      this.grados = [];
      this.filas = [];
      this.grupos = [];
      return;
    }

    if (this.consultaSub) {
      this.consultaSub.unsubscribe();
      this.consultaSub = null;
    }

    this.cargando = true;
    this.error = '';
    this.avisoFiltro = '';
    this.consultaSub = this.obtenerPayload(
      this.filtroFecha,
      this.filtroBusqueda,
      this.filtroCompania,
      this.filtroPeloton,
      this.filtroDivision,
      this.filtroBrigada,
      this.filtroBatallon,
      this.filtroRelacionMando,
      this.filtroCiclo,
      this.filtroActividad,
      this.filtroUbicacion
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe((payload) => {
        if (payload) {
          this.procesarDatos(payload);
        } else {
          this.grados = [];
          this.filas = [];
          this.grupos = [];
        }
        this.cargando = false;
        this.consultaSub = null;
        this.cdr.markForCheck();
    });
  }

  aplicarFiltros(): void {
    this.cargarDatos();
  }

  abrirModalFiltros(): void {
    this.modalFiltrosAbierto = true;
  }

  cerrarModalFiltros(): void {
    this.modalFiltrosAbierto = false;
  }

  aplicarFiltrosYCerrar(): void {
    this.aplicarFiltros();
    this.cerrarModalFiltros();
  }

  abrirModalListado(): void {
    this.cerrarMenuPersona();
    if (!this.filtroFecha) {
      this.error = '';
      this.avisoFiltro = 'Seleccione una fecha para cargar el listado de personal.';
      this.cdr.markForCheck();
      return;
    }
    this.modalListadoAbierto = true;
    this.cargarListado();
  }

  cerrarModalListado(): void {
    this.modalListadoAbierto = false;
    this.cerrarMenuPersona();
    this.listadoData = [];
    this.listadoTotal = 0;
  }

  abrirMenuPersona(event: MouseEvent, persona: ListadoPersonalItem): void {
    event.preventDefault();
    this.personaMenuSeleccionada = persona;

    const menuWidth = 150;
    const menuHeight = 92;
    const maxX = Math.max(8, window.innerWidth - menuWidth - 8);
    const maxY = Math.max(8, window.innerHeight - menuHeight - 8);

    this.menuPersonaX = Math.min(event.clientX, maxX);
    this.menuPersonaY = Math.min(event.clientY, maxY);
    this.menuPersonaAbierto = true;
    this.cdr.markForCheck();
  }

  cerrarMenuPersona(): void {
    this.menuPersonaAbierto = false;
  }

  verPersonaDesdeMenu(): void {
    if (!this.personaMenuSeleccionada) {
      return;
    }

    this.personaDetalle = this.personaMenuSeleccionada;
    this.modalPersonaDetalleAbierto = true;
    this.cerrarMenuPersona();
  }

  cerrarModalPersonaDetalle(): void {
    this.modalPersonaDetalleAbierto = false;
    this.personaDetalle = null;
  }

  descargarPdfPersonaDesdeMenu(): void {
    if (!this.personaMenuSeleccionada) {
      return;
    }

    this.descargarPdfPersona(this.personaMenuSeleccionada);
    this.cerrarMenuPersona();
  }

  descargarEmergenciaDesdeMenu(): void {
    if (!this.personaMenuSeleccionada) {
      return;
    }

    const persona = this.personaMenuSeleccionada;
    this.cerrarMenuPersona();

    const division = (this.filtroDivision ?? '').trim() || (persona.division ?? '').trim();
    const brigada = (this.filtroBrigada ?? '').trim() || (persona.brigada ?? '').trim();
    const batallon = (this.filtroBatallon ?? '').trim() || (persona.batallon ?? '').trim();
    const compania = (this.filtroCompania ?? '').trim() || (persona.compania ?? '').trim();
    const relacionMando = (this.filtroRelacionMando ?? '').trim() || (persona.relacion_mando ?? '').trim();
    const ciclo = (this.filtroCiclo ?? '').trim() || (persona.ciclo ?? '').trim();
    const actividad = (this.filtroActividad ?? '').trim() || (persona.actividad ?? '').trim();
    const ubicacion = (this.filtroUbicacion ?? '').trim() || (persona.ubicacion ?? '').trim();
    const pelotonBase = String(this.filtroPeloton ?? '').trim();
    const pelotonText = pelotonBase || (persona.peloton !== null && persona.peloton !== undefined ? String(persona.peloton) : '');

    let params = new HttpParams()
      .set('filtroFecha', this.filtroFecha)
      .set('fecha', this.filtroFecha);

    if (division) { params = params.set('division', division); }
    if (brigada) { params = params.set('brigada', brigada); }
    if (batallon) { params = params.set('batallon', batallon); }
    if (compania) { params = params.set('compania', compania); }
    if (relacionMando) { params = params.set('relacion_mando', relacionMando); }
    if (ciclo) { params = params.set('ciclo', ciclo); }
    if (actividad) { params = params.set('actividad', actividad); }
    if (ubicacion) { params = params.set('ubicacion', ubicacion); }

    if (pelotonText) {
      const pelotonNum = Number(pelotonText);
      if (!Number.isInteger(pelotonNum) || pelotonNum < 0) {
        this.error = 'El peloton debe ser un numero entero mayor o igual a 0.';
        this.avisoFiltro = '';
        this.cdr.markForCheck();
        return;
      }
      params = params.set('peloton', String(pelotonNum));
    }

    this.descargandoEmergencia = true;
    this.error = '';
    this.avisoFiltro = 'Generando listado de emergencia...';
    this.cdr.markForCheck();

    const headers = new HttpHeaders({
      Accept: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    this.http.get(this.API_LISTADO_EMERGENCIA, {
      params,
      headers,
      observe: 'response',
      responseType: 'blob'
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          this.error = 'No se recibio el archivo del listado de emergencia.';
        } else {
          const filename = this.extraerNombreArchivo(response.headers.get('content-disposition'))
            || `listado-emergencia-${this.filtroFecha}.docx`;
          this.guardarBlob(blob, filename);
        }

        this.descargandoEmergencia = false;
        this.avisoFiltro = '';
        this.cdr.markForCheck();
      },
      error: async (error: HttpErrorResponse) => {
        this.descargandoEmergencia = false;
        this.avisoFiltro = '';
        this.error = await this.obtenerMensajeErrorListado(error);
        this.cdr.markForCheck();
      }
    });
  }

  descargarListadoPdfCompleto(): void {
    if (!this.filtroFecha) {
      this.error = '';
      this.avisoFiltro = 'Seleccione una fecha para generar el parte de personal.';
      this.cdr.markForCheck();
      return;
    }

    const params = this.construirParametrosListado();
    if (!params) {
      return;
    }

    this.cargandoListado = true;
    this.error = '';
    this.avisoFiltro = 'Generando parte de personal en PDF...';
    this.cdr.markForCheck();

    const headers = new HttpHeaders({
      Accept: 'application/pdf'
    });

    this.http.get(this.API_PARTE_DIARIO_PDF, {
      params,
      headers,
      observe: 'response',
      responseType: 'blob'
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const blob = response.body;
          if (!blob) {
            this.error = 'No se recibio el archivo del parte de personal.';
          } else {
            const filename = this.extraerNombreArchivo(response.headers.get('content-disposition'))
              || `parte-personal-${this.filtroFecha}.pdf`;
            this.guardarBlob(blob, filename);
          }
          this.cargandoListado = false;
          this.avisoFiltro = '';
          this.cdr.markForCheck();
        },
        error: async (error: HttpErrorResponse) => {
          this.cargandoListado = false;
          this.avisoFiltro = '';
          this.error = await this.obtenerMensajeErrorListado(error);
          this.cdr.markForCheck();
        }
      });
  }

  private cargarListado(): void {
    const params = this.construirParametrosListado();
    if (!params) {
      return;
    }

    this.cargandoListado = true;
    this.error = '';

    this.http.get<ListadoPersonalResponse>(this.API_LISTADO_JSON, { params })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const rows = response?.data ?? [];
          this.listadoData = [...rows].sort((a, b) =>
            String(a?.apellidos_nombres ?? '').localeCompare(String(b?.apellidos_nombres ?? ''), 'es', { sensitivity: 'base' })
          );
          this.listadoTotal = Number(response?.total ?? this.listadoData.length);
          this.cargandoListado = false;
          this.cdr.markForCheck();
        },
        error: (error: HttpErrorResponse) => {
          this.cargandoListado = false;
          this.error = error?.error?.detail || error?.error?.message || 'No se pudo cargar el listado.';
          this.cdr.markForCheck();
        }
      });
  }

  private construirParametrosListado(): HttpParams | null {
    const compania = (this.filtroCompania ?? '').trim();
    const pelotonText = String(this.filtroPeloton ?? '').trim();
    const division = (this.filtroDivision ?? '').trim();
    const brigada = (this.filtroBrigada ?? '').trim();
    const batallon = (this.filtroBatallon ?? '').trim();
    const relacionMando = (this.filtroRelacionMando ?? '').trim();
    const ciclo = (this.filtroCiclo ?? '').trim();
    const actividad = (this.filtroActividad ?? '').trim();
    const ubicacion = (this.filtroUbicacion ?? '').trim();

    let params = new HttpParams()
      .set('filtroFecha', this.filtroFecha)
      .set('fecha', this.filtroFecha);

    if (compania) { params = params.set('compania', compania); }
    if (division) { params = params.set('division', division); }
    if (brigada) { params = params.set('brigada', brigada); }
    if (batallon) { params = params.set('batallon', batallon); }
    if (relacionMando) { params = params.set('relacion_mando', relacionMando); }
    if (ciclo) { params = params.set('ciclo', ciclo); }
    if (actividad) { params = params.set('actividad', actividad); }
    if (ubicacion) { params = params.set('ubicacion', ubicacion); }

    if (pelotonText) {
      const pelotonNum = Number(pelotonText);
      if (!Number.isInteger(pelotonNum) || pelotonNum < 0) {
        this.error = 'El peloton debe ser un numero entero mayor o igual a 0.';
        this.avisoFiltro = '';
        this.cdr.markForCheck();
        return null;
      }
      params = params.set('peloton', String(pelotonNum));
    }

    return params;
  }

  private generarPdfListado(items: ListadoPersonalItem[]): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const fecha = new Date().toLocaleString('es-CO');

    doc.setFontSize(14);
    doc.setTextColor(95, 0, 0);
    doc.text('Listado de personal', 30, 30);
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text(`Fecha filtro: ${this.filtroFecha} | Generado: ${fecha} | Registros: ${items.length}`, 30, 46);

    const body = items.map((p) => [
      p.grado || '-',
      p.apellidos_nombres || '-',
      p.cc || '-',
      p.division || '-',
      p.brigada || '-',
      p.batallon || '-',
      p.compania || '-',
      p.peloton ?? '-',
      p.relacion_mando || '-',
      p.ciclo || '-',
      p.actividad || '-',
      p.ubicacion || '-',
      p.cargo_especialidad || '-',
      p.sexo || '-',
      p.telefono || '-',
      p.rh || '-'
    ]);

    autoTable(doc, {
      startY: 56,
      head: [[
        'Grado', 'Nombre', 'CC', 'Division', 'Brigada', 'Batallon', 'Compania', 'Peloton',
        'Relacion', 'Ciclo', 'Actividad', 'Ubicacion', 'Cargo', 'Sexo', 'Telefono', 'RH'
      ]],
      body,
      margin: { left: 18, right: 18 },
      styles: { fontSize: 6.7, cellPadding: 3 },
      headStyles: { fillColor: [95, 0, 0], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [255, 245, 245] }
    });

    const safeDate = (this.filtroFecha || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
    doc.save(`listado-personal-${safeDate}.pdf`);
  }

  descargarPdfPersona(persona: ListadoPersonalItem): void {
    const ccText = String(persona?.cc ?? '').trim();
    const cc = Number(ccText);

    if (!Number.isInteger(cc) || cc <= 0) {
      this.error = 'La persona seleccionada no tiene una cedula valida para generar el PDF.';
      this.avisoFiltro = '';
      this.cdr.markForCheck();
      return;
    }

    let params = new HttpParams().set('cc', String(cc));
    if (this.filtroFecha) {
      params = params.set('filtroFecha', this.filtroFecha).set('fecha', this.filtroFecha);
    }

    this.cargandoListado = true;
    this.error = '';
    this.avisoFiltro = 'Generando PDF de la persona seleccionada...';
    this.cdr.markForCheck();

    const headers = new HttpHeaders({
      Accept: 'application/pdf'
    });

    this.http.get(this.API_LISTADO_PDF, {
      params,
      headers,
      observe: 'response',
      responseType: 'blob'
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          this.error = 'No se recibio el archivo PDF.';
        } else {
          const filename = this.extraerNombreArchivo(response.headers.get('content-disposition'))
            || `listado-personal-${cc}.pdf`;
          this.guardarBlob(blob, filename);
        }

        this.cargandoListado = false;
        this.avisoFiltro = '';
        this.cdr.markForCheck();
      },
      error: async (error: HttpErrorResponse) => {
        this.cargandoListado = false;
        this.avisoFiltro = '';
        this.error = await this.obtenerMensajeErrorListado(error);
        this.cdr.markForCheck();
      }
    });
  }

  limpiarFiltros(): void {
    this.filtroFecha = '';
    this.filtroBusqueda = '';
    this.filtroCompania = '';
    this.filtroPeloton = '';
    this.filtroDivision = '';
    this.filtroBrigada = '';
    this.filtroBatallon = '';
    this.filtroRelacionMando = '';
    this.filtroCiclo = '';
    this.filtroActividad = '';
    this.filtroUbicacion = '';
    this.cargando = false;
    this.error = '';
    this.avisoFiltro = 'Seleccione una fecha para consultar los registros del personal.';
    this.grados = [];
    this.filas = [];
    this.grupos = [];
    this.cdr.markForCheck();
  }

  descargarListadoPersonal(): void {
    if (!this.filtroFecha) {
      this.error = '';
      this.avisoFiltro = 'Seleccione una fecha para descargar el listado de personal.';
      this.cdr.markForCheck();
      return;
    }

    const compania = (this.filtroCompania ?? '').trim();
    const pelotonText = String(this.filtroPeloton ?? '').trim();
    const division = (this.filtroDivision ?? '').trim();
    const brigada = (this.filtroBrigada ?? '').trim();
    const batallon = (this.filtroBatallon ?? '').trim();
    const relacionMando = (this.filtroRelacionMando ?? '').trim();
    const ciclo = (this.filtroCiclo ?? '').trim();
    const actividad = (this.filtroActividad ?? '').trim();
    const ubicacion = (this.filtroUbicacion ?? '').trim();

    let params = new HttpParams()
      .set('filtroFecha', this.filtroFecha)
      .set('fecha', this.filtroFecha);
    if (compania) { params = params.set('compania', compania); }
    if (division) { params = params.set('division', division); }
    if (brigada) { params = params.set('brigada', brigada); }
    if (batallon) { params = params.set('batallon', batallon); }
    if (relacionMando) { params = params.set('relacion_mando', relacionMando); }
    if (ciclo) { params = params.set('ciclo', ciclo); }
    if (actividad) { params = params.set('actividad', actividad); }
    if (ubicacion) { params = params.set('ubicacion', ubicacion); }

    if (pelotonText) {
      const pelotonNum = Number(pelotonText);
      if (!Number.isInteger(pelotonNum) || pelotonNum < 0) {
        this.error = 'El peloton debe ser un numero entero mayor o igual a 0.';
        this.avisoFiltro = '';
        this.cdr.markForCheck();
        return;
      }
      params = params.set('peloton', String(pelotonNum));
    }

    this.descargandoListado = true;
    this.error = '';
    this.avisoFiltro = 'Generando y descargando documento...';
    this.cdr.markForCheck();

    const headers = new HttpHeaders({
      Accept: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    this.http.get(this.API_LISTADO, {
      params,
      headers,
      observe: 'response',
      responseType: 'blob'
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          this.error = 'No se recibio el archivo del listado.';
        } else {
          const filename = this.extraerNombreArchivo(response.headers.get('content-disposition'))
            || `listado-personal-${this.filtroFecha}.docx`;
          this.guardarBlob(blob, filename);
        }

        this.descargandoListado = false;
        this.avisoFiltro = '';
        this.cdr.markForCheck();
      },
      error: async (error: HttpErrorResponse) => {
        this.descargandoListado = false;
        this.avisoFiltro = '';
        this.error = await this.obtenerMensajeErrorListado(error);
        this.cdr.markForCheck();
      }
    });
  }

  descargarListadoEmergencia(): void {
    if (!this.filtroFecha) {
      this.error = '';
      this.avisoFiltro = 'Seleccione una fecha para descargar el listado de emergencia.';
      this.cdr.markForCheck();
      return;
    }

    const compania = (this.filtroCompania ?? '').trim();
    const pelotonText = String(this.filtroPeloton ?? '').trim();
    const division = (this.filtroDivision ?? '').trim();
    const brigada = (this.filtroBrigada ?? '').trim();
    const batallon = (this.filtroBatallon ?? '').trim();
    const relacionMando = (this.filtroRelacionMando ?? '').trim();
    const ciclo = (this.filtroCiclo ?? '').trim();
    const actividad = (this.filtroActividad ?? '').trim();
    const ubicacion = (this.filtroUbicacion ?? '').trim();

    let params = new HttpParams()
      .set('filtroFecha', this.filtroFecha)
      .set('fecha', this.filtroFecha);
    if (compania) { params = params.set('compania', compania); }
    if (division) { params = params.set('division', division); }
    if (brigada) { params = params.set('brigada', brigada); }
    if (batallon) { params = params.set('batallon', batallon); }
    if (relacionMando) { params = params.set('relacion_mando', relacionMando); }
    if (ciclo) { params = params.set('ciclo', ciclo); }
    if (actividad) { params = params.set('actividad', actividad); }
    if (ubicacion) { params = params.set('ubicacion', ubicacion); }

    if (pelotonText) {
      const pelotonNum = Number(pelotonText);
      if (!Number.isInteger(pelotonNum) || pelotonNum < 0) {
        this.error = 'El peloton debe ser un numero entero mayor o igual a 0.';
        this.avisoFiltro = '';
        this.cdr.markForCheck();
        return;
      }
      params = params.set('peloton', String(pelotonNum));
    }

    this.descargandoEmergencia = true;
    this.error = '';
    this.avisoFiltro = 'Generando y descargando listado de emergencia...';
    this.cdr.markForCheck();

    const headers = new HttpHeaders({
      Accept: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    this.http.get(this.API_LISTADO_EMERGENCIA, {
      params,
      headers,
      observe: 'response',
      responseType: 'blob'
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          this.error = 'No se recibio el archivo del listado de emergencia.';
        } else {
          const filename = this.extraerNombreArchivo(response.headers.get('content-disposition'))
            || `listado-emergencia-${this.filtroFecha}.docx`;
          this.guardarBlob(blob, filename);
        }
        this.descargandoEmergencia = false;
        this.avisoFiltro = '';
        this.cdr.markForCheck();
      },
      error: async (error: HttpErrorResponse) => {
        this.descargandoEmergencia = false;
        this.avisoFiltro = '';
        this.error = await this.obtenerMensajeErrorListado(error);
        this.cdr.markForCheck();
      }
    });
  }

  private getTodayIso(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private extraerNombreArchivo(contentDisposition: string | null): string {
    if (!contentDisposition) {
      return '';
    }

    const matchUtf = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (matchUtf?.[1]) {
      return decodeURIComponent(matchUtf[1]);
    }

    const matchBasic = contentDisposition.match(/filename="?([^";]+)"?/i);
    return matchBasic?.[1] ?? '';
  }

  private guardarBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 300);
  }

  private async obtenerMensajeErrorListado(error: HttpErrorResponse): Promise<string> {
    if (error.error instanceof Blob) {
      try {
        const text = await error.error.text();
        if (!text) {
          return 'No se pudo descargar el listado de personal.';
        }

        try {
          const parsed = JSON.parse(text);
          return parsed?.detail || parsed?.message || text;
        } catch {
          return text;
        }
      } catch {
        return 'No se pudo descargar el listado de personal.';
      }
    }

    return error?.error?.detail || error?.error?.message || 'No se pudo descargar el listado de personal.';
  }

  private procesarDatos(payload: BackendPayload): void {
    const gradosBackend = Array.isArray(payload?.grados)
      ? payload.grados.map((g) => this.normalizarGrado(g)).filter(Boolean)
      : [];

    this.grados = this.ordenarGrados(gradosBackend);

    const rows = Array.isArray(payload?.data) ? payload.data : [];

    this.filas = rows.map((row) => {
      const categoriaRaw = String(row.categoria ?? 'Sin categoria').trim();
      const { grupo, etiqueta } = this.separarCategoria(categoriaRaw);
      const mapaFila = new Map<string, number>();

      Object.entries(row).forEach(([key, value]) => {
        if (key === 'categoria') {
          return;
        }
        mapaFila.set(this.normalizarGrado(key), Number(value ?? 0));
      });

      const valoresBase = this.grados.map((grado) => {
        const valor = mapaFila.get(grado) ?? 0;
        return { grado, valor };
      });

      const maximoFila = Math.max(...valoresBase.map((v) => v.valor), 1);
      const total = valoresBase.reduce((acc, v) => acc + v.valor, 0);

      const valores: ValorPorGrado[] = valoresBase.map((v) => ({
        grado: v.grado,
        valor: v.valor,
        ancho: Math.round((v.valor / maximoFila) * 100)
      }));

      return {
        categoriaCompleta: categoriaRaw,
        grupo,
        etiqueta,
        total,
        valores
      };
    });

    const mapaGrupos = new Map<string, FilaPivot[]>();

    this.filas.forEach((fila) => {
      const list = mapaGrupos.get(fila.grupo) ?? [];
      list.push(fila);
      mapaGrupos.set(fila.grupo, list);
    });

    this.grupos = Array.from(mapaGrupos.entries())
      .map(([nombre, filas]) => ({
        nombre,
        filas: filas.sort((a, b) => b.total - a.total),
        total: filas.reduce((acc, fila) => acc + fila.total, 0)
      }))
      .sort((a, b) => b.total - a.total);
  }

  private separarCategoria(categoria: string): { grupo: string; etiqueta: string } {
    const idx = categoria.indexOf(' - ');
    if (idx < 0) {
      return { grupo: 'GENERAL', etiqueta: categoria };
    }

    const grupo = categoria.slice(0, idx).trim().toUpperCase();
    const etiqueta = categoria.slice(idx + 3).trim();

    return {
      grupo: grupo || 'GENERAL',
      etiqueta: etiqueta || categoria
    };
  }

  private normalizarGrado(grado: string): string {
    return String(grado ?? '').trim().toUpperCase();
  }

  private ordenarGrados(grados: string[]): string[] {
    const unicos = Array.from(new Set(grados));
    const posicion = new Map(this.ORDEN_GRADOS.map((grado, idx) => [grado, idx]));

    return unicos.sort((a, b) => {
      const idxA = posicion.get(a);
      const idxB = posicion.get(b);

      if (idxA !== undefined && idxB !== undefined) {
        return idxA - idxB;
      }
      if (idxA !== undefined) {
        return -1;
      }
      if (idxB !== undefined) {
        return 1;
      }
      return a.localeCompare(b);
    });
  }

  seleccionarGrado(grado: string): void {
    this.gradoSeleccionado = this.gradoSeleccionado === grado ? '' : grado;
  }

  getColor(idx: number): string {
    return this.PALETA[idx % this.PALETA.length];
  }

  esVisible(grado: string): boolean {
    return !this.gradoSeleccionado || this.gradoSeleccionado === grado;
  }

  abrirModalGrupo(grupo: GrupoPivot): void {
    this.grupoModal = grupo;
    this.modalGrupoAbierto = true;
  }

  cerrarModalGrupo(): void {
    this.modalGrupoAbierto = false;
    this.grupoModal = null;
  }

  abrirModalDetalle(fila: FilaPivot): void {
    this.filaModal = fila;
    this.comentarioTexto = this.comentarios.get(fila.categoriaCompleta) ?? '';
    this.editandoComentario = false;
    this.modalDetalleAbierto = true;
  }

  abrirModalGraficaGrupo(grupo: GrupoPivot): void {
    this.graficaTitulo = `Graficas - ${grupo.nombre}`;
    this.tipoGrafica = 'barras';
    this.ordenGrafica = 'desc';
    this.construirSeriesGrafica(grupo.filas);
    this.modalGraficaAbierto = true;
  }

  abrirModalGraficaGeneral(): void {
    this.graficaTitulo = 'Graficas - Consolidado general';
    this.tipoGrafica = 'barras';
    this.ordenGrafica = 'desc';
    this.construirSeriesGrafica(this.filas);
    this.modalGraficaAbierto = true;
  }

  cerrarModalGrafica(): void {
    this.modalGraficaAbierto = false;
  }

  seleccionarTipoGrafica(tipo: 'barras' | 'dona' | 'informe'): void {
    this.tipoGrafica = tipo;
  }

  seleccionarOrdenGrafica(orden: 'desc' | 'asc'): void {
    this.ordenGrafica = orden;
    this.ordenarSeriesGraficas();
  }

  cerrarModalDetalle(): void {
    this.modalDetalleAbierto = false;
    this.filaModal = null;
    this.editandoComentario = false;
  }

  guardarComentario(): void {
    if (!this.filaModal) {
      return;
    }

    const key = this.filaModal.categoriaCompleta;
    const text = this.comentarioTexto.trim();

    if (text) {
      this.comentarios.set(key, text);
    } else {
      this.comentarios.delete(key);
    }

    this.editandoComentario = false;
  }

  tieneComentario(categoriaCompleta: string): boolean {
    return this.comentarios.has(categoriaCompleta) && !!this.comentarios.get(categoriaCompleta);
  }

  onComentarioInput(event: Event): void {
    this.comentarioTexto = (event.target as HTMLTextAreaElement).value;
  }

  trackByGrupo(_: number, item: GrupoPivot): string {
    return item.nombre;
  }

  trackByFila(_: number, item: FilaPivot): string {
    return item.categoriaCompleta;
  }

  trackByValor(_: number, item: ValorPorGrado): string {
    return item.grado;
  }

  get categoriasCount(): number {
    return this.filas.length;
  }

  get gruposCount(): number {
    return this.grupos.length;
  }

  get gradosCount(): number {
    return this.grados.length;
  }

  descargarExcel(): void {
    this.descargarTodasLasTablasPivot();
  }

  descargarTablaPivotGrupo(grupo: GrupoPivot): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    this.agregarTablaGrupoEnPdf(doc, grupo, true);
    doc.save(`pivot-${grupo.nombre.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  descargarTodasLasTablasPivot(): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

    this.grupos.forEach((grupo, idx) => {
      if (idx > 0) {
        doc.addPage('a4', 'landscape');
      }
      this.agregarTablaGrupoEnPdf(doc, grupo, false);
    });

    doc.save(`personal-pivote-todas-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  async descargarGraficaPdf(): Promise<void> {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const fechaGeneracion = new Date();
    const fechaTxt = fechaGeneracion.toLocaleDateString('es-CO');
    const horaTxt = fechaGeneracion.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(14);
    doc.setTextColor(21, 42, 78);
    doc.text('Informe de graficas de personal', 36, 34);

    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(this.graficaTitulo || 'Consolidado', 36, 50);

    doc.setFontSize(9);
    doc.text(`Generado: ${fechaTxt} ${horaTxt}`, 36, 64);
    doc.text(`Filtro fecha: ${this.filtroFecha || 'No definido'}`, 36, 76);
    doc.text(`Filtro busqueda: ${this.filtroBusqueda?.trim() || 'Sin filtro'}`, 36, 88);
    doc.text(`Tipo grafica: ${this.tipoGrafica.toUpperCase()} | Orden: ${this.ordenGrafica.toUpperCase()}`, 36, 100);

    if (this.notaInstitucional.trim()) {
      doc.text(`Nota institucional: ${this.notaInstitucional.trim()}`, 36, 112);
    }

    let yInicio = this.notaInstitucional.trim() ? 126 : 114;

    const imageDataUrl = await this.capturarGraficaComoImagen();
    if (imageDataUrl) {
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      doc.text('Vista de grafica actual', 36, yInicio);

      const imageWidth = pageWidth - 72;
      const imageHeight = 190;
      doc.addImage(imageDataUrl, 'PNG', 36, yInicio + 8, imageWidth, imageHeight, undefined, 'FAST');
      yInicio += 212;
    }

    autoTable(doc, {
      startY: yInicio,
      head: [['Resumen', 'Valor']],
      body: [
        ['Series grado', this.serieGradosGrafica.length.toLocaleString('es-CO')],
        ['Total grado', this.totalSerieGradosGrafica.toLocaleString('es-CO')],
        ['Series categoria', this.serieCategoriasGrafica.length.toLocaleString('es-CO')],
        ['Total categoria', this.totalSerieCategoriasGrafica.toLocaleString('es-CO')]
      ],
      margin: { left: 36, right: 36 },
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [241, 245, 249] }
    });

    const startYTablaGrados = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? yInicio + 90;

    autoTable(doc, {
      startY: startYTablaGrados + 12,
      head: [['Concentracion por grado', 'Valor', 'Participacion']],
      body: this.serieGradosGrafica.map((item) => [
        item.etiqueta,
        item.valor.toLocaleString('es-CO'),
        this.totalSerieGradosGrafica ? `${((item.valor / this.totalSerieGradosGrafica) * 100).toFixed(1)}%` : '0%'
      ]),
      margin: { left: 36, right: 36 },
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });

    const startYTablaCategorias = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startYTablaGrados + 160;
    const alturaPagina = doc.internal.pageSize.getHeight();

    if (startYTablaCategorias > alturaPagina - 220) {
      doc.addPage();
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text('Top categorias por total', 36, 34);
    }

    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable ? ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 46) + 12 : 46,
      head: [['Top categorias', 'Valor', 'Participacion']],
      body: this.serieCategoriasGrafica.map((item) => [
        item.etiqueta,
        item.valor.toLocaleString('es-CO'),
        this.totalSerieCategoriasGrafica ? `${((item.valor / this.totalSerieCategoriasGrafica) * 100).toFixed(1)}%` : '0%'
      ]),
      margin: { left: 36, right: 36 },
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [14, 116, 144], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [240, 249, 255] }
    });

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Control de Personal Operacional', pageWidth - 168, doc.internal.pageSize.getHeight() - 16);

    const safeTitle = (this.graficaTitulo || 'graficas')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    doc.save(`${safeTitle || 'graficas'}-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  descargarGraficaExcel(): void {
    const safeTitle = (this.graficaTitulo || 'graficas')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'graficas';

    const fechaGeneracion = new Date();
    const resumenRows = [
      { campo: 'Titulo', valor: this.graficaTitulo || 'Consolidado' },
      { campo: 'Fecha generacion', valor: `${fechaGeneracion.toLocaleDateString('es-CO')} ${fechaGeneracion.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}` },
      { campo: 'Filtro fecha', valor: this.filtroFecha || 'No definido' },
      { campo: 'Filtro busqueda', valor: this.filtroBusqueda?.trim() || 'Sin filtro' },
      { campo: 'Tipo grafica', valor: this.tipoGrafica.toUpperCase() },
      { campo: 'Orden grafica', valor: this.ordenGrafica.toUpperCase() },
      { campo: 'Series grado', valor: this.serieGradosGrafica.length },
      { campo: 'Total grado', valor: this.totalSerieGradosGrafica },
      { campo: 'Series categoria', valor: this.serieCategoriasGrafica.length },
      { campo: 'Total categoria', valor: this.totalSerieCategoriasGrafica },
      { campo: 'Nota institucional', valor: this.notaInstitucional?.trim() || 'Sin nota' }
    ];

    const gradosRows = this.serieGradosGrafica.map((item, idx) => ({
      orden: idx + 1,
      grado: item.etiqueta,
      valor: item.valor,
      participacion: this.totalSerieGradosGrafica ? Number(((item.valor / this.totalSerieGradosGrafica) * 100).toFixed(2)) : 0
    }));

    const categoriasRows = this.serieCategoriasGrafica.map((item, idx) => ({
      orden: idx + 1,
      categoria: item.etiqueta,
      valor: item.valor,
      participacion: this.totalSerieCategoriasGrafica ? Number(((item.valor / this.totalSerieCategoriasGrafica) * 100).toFixed(2)) : 0
    }));

    const wb = XLSX.utils.book_new();
    const wsResumen = XLSX.utils.json_to_sheet(resumenRows);
    const wsGrados = XLSX.utils.json_to_sheet(gradosRows);
    const wsCategorias = XLSX.utils.json_to_sheet(categoriasRows);

    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');
    XLSX.utils.book_append_sheet(wb, wsGrados, 'Grados');
    XLSX.utils.book_append_sheet(wb, wsCategorias, 'Categorias');

    XLSX.writeFile(wb, `${safeTitle}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  private async capturarGraficaComoImagen(): Promise<string | null> {
    const modalBody = document.querySelector('.dp-modal-overlay .dp-modal .dp-modal-body') as HTMLElement | null;
    if (!modalBody) {
      return null;
    }

    try {
      const canvas = await html2canvas(modalBody, {
        backgroundColor: '#ffffff',
        scale: 1.5,
        logging: false,
        useCORS: true
      });
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  private agregarTablaGrupoEnPdf(doc: jsPDF, grupo: GrupoPivot, includeDate: boolean): void {
    const pageWidth = doc.internal.pageSize.getWidth();
    const fecha = new Date().toLocaleDateString('es-CO');

    doc.setFontSize(14);
    doc.setTextColor(110, 0, 0);
    doc.text(`Tabla pivote - ${grupo.nombre}`, 36, 34);

    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(`Total: ${grupo.total.toLocaleString('es-CO')} | Categorias: ${grupo.filas.length}`, 36, 50);
    // Nota institucional configurable para ampliar encabezados oficiales en futuras versiones.
    if (this.notaInstitucional.trim()) {
      doc.text(`Nota institucional: ${this.notaInstitucional.trim()}`, 36, 64);
    }
    if (includeDate) {
      doc.text(`Fecha: ${fecha}`, pageWidth - 120, 50);
    }

    const head = [['Categoria', ...this.grados, 'Total', 'Comentario']];
    const body = grupo.filas.map((fila) => [
      fila.etiqueta,
      ...fila.valores.map((v) => v.valor.toLocaleString('es-CO')),
      fila.total.toLocaleString('es-CO'),
      this.comentarios.get(fila.categoriaCompleta) ?? ''
    ]);

    autoTable(doc, {
      head,
      body,
      startY: this.notaInstitucional.trim() ? 74 : 60,
      margin: { left: 24, right: 24 },
      styles: { fontSize: 7, cellPadding: 4, overflow: 'linebreak' },
      headStyles: { fillColor: [95, 0, 0], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [255, 246, 246] },
      columnStyles: {
        0: { cellWidth: 140 },
        [this.grados.length + 1]: { cellWidth: 54, halign: 'right' },
        [this.grados.length + 2]: { cellWidth: 170 }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.consultaSub) {
      this.consultaSub.unsubscribe();
      this.consultaSub = null;
    }

    this.destroy$.next();
    this.destroy$.complete();
  }

  private construirSeriesGrafica(filasFuente: FilaPivot[]): void {
    if (!filasFuente.length) {
      this.serieGradosGrafica = [];
      this.serieCategoriasGrafica = [];
      return;
    }

    const acumuladoPorGrado = new Map<string, number>();
    this.grados.forEach((g) => acumuladoPorGrado.set(g, 0));

    filasFuente.forEach((fila) => {
      fila.valores.forEach((v) => {
        acumuladoPorGrado.set(v.grado, (acumuladoPorGrado.get(v.grado) ?? 0) + v.valor);
      });
    });

    const maxGrado = Math.max(...Array.from(acumuladoPorGrado.values()), 1);
    this.serieGradosGrafica = this.grados
      .map((grado, idx) => {
        const valor = acumuladoPorGrado.get(grado) ?? 0;
        return {
          etiqueta: grado,
          valor,
          ancho: Math.round((valor / maxGrado) * 100),
          color: this.getColor(idx)
        };
      })
      .filter((item) => item.valor > 0);

    const topCategorias = [...filasFuente]
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    const maxCategoria = Math.max(...topCategorias.map((f) => f.total), 1);
    this.serieCategoriasGrafica = topCategorias.map((fila, idx) => ({
      etiqueta: fila.etiqueta,
      valor: fila.total,
      ancho: Math.round((fila.total / maxCategoria) * 100),
      color: this.getColor(idx)
    }));

    this.ordenarSeriesGraficas();
  }

  private obtenerPayload(
    fecha: string,
    busqueda: string,
    compania: string = '',
    peloton: string = '',
    division: string = '',
    brigada: string = '',
    batallon: string = '',
    relacionMando: string = '',
    ciclo: string = '',
    actividad: string = '',
    ubicacion: string = ''
  ) {
    let params = new HttpParams();
    if (fecha) {
      params = params.set('fecha', fecha);
    }

    const term = (busqueda || '').trim();
    if (term) {
      params = params.set('buscar', term).set('q', term);
    }

    const companiaTrim = (compania || '').trim();
    if (companiaTrim) {
      params = params.set('compania', companiaTrim);
    }

    const pelotonTrim = String(peloton || '').trim();
    if (pelotonTrim) {
      const pelotonNum = Number(pelotonTrim);
      if (Number.isInteger(pelotonNum) && pelotonNum >= 0) {
        params = params.set('peloton', String(pelotonNum));
      }
    }

    const divisionTrim = (division || '').trim();
    if (divisionTrim) {
      params = params.set('division', divisionTrim);
    }

    const brigadaTrim = (brigada || '').trim();
    if (brigadaTrim) {
      params = params.set('brigada', brigadaTrim);
    }

    const battalionTrimmed = (batallon || '').trim();
    if (battalionTrimmed) {
      params = params.set('batallon', battalionTrimmed);
    }

    const relacionMandoTrim = (relacionMando || '').trim();
    if (relacionMandoTrim) {
      params = params.set('relacion_mando', relacionMandoTrim);
    }

    const cicloTrim = (ciclo || '').trim();
    if (cicloTrim) {
      params = params.set('ciclo', cicloTrim);
    }

    const actividadTrim = (actividad || '').trim();
    if (actividadTrim) {
      params = params.set('actividad', actividadTrim);
    }

    const ubicacionTrim = (ubicacion || '').trim();
    if (ubicacionTrim) {
      params = params.set('ubicacion', ubicacionTrim);
    }

    return this.http.get<BackendPayload>(this.API, { params }).pipe(
      catchError(() => {
        this.error = 'No se pudieron cargar las estadisticas del personal.';
        return of(null as unknown as BackendPayload);
      })
    );
  }

  get donaGrados(): DonaSegmento[] {
    return this.construirDona(this.serieGradosGrafica);
  }

  get donaCategorias(): DonaSegmento[] {
    return this.construirDona(this.serieCategoriasGrafica);
  }

  get donaGradosStyle(): string {
    return this.conicGradient(this.donaGrados);
  }

  get donaCategoriasStyle(): string {
    return this.conicGradient(this.donaCategorias);
  }

  get totalSerieGradosGrafica(): number {
    return this.serieGradosGrafica.reduce((acc, item) => acc + item.valor, 0);
  }

  get totalSerieCategoriasGrafica(): number {
    return this.serieCategoriasGrafica.reduce((acc, item) => acc + item.valor, 0);
  }

  private construirDona(items: GraficoItem[]): DonaSegmento[] {
    const total = items.reduce((acc, item) => acc + item.valor, 0);
    if (!total) {
      return [];
    }

    return items.map((item) => ({
      etiqueta: item.etiqueta,
      valor: item.valor,
      color: item.color,
      porcentaje: Number(((item.valor / total) * 100).toFixed(2))
    }));
  }

  private conicGradient(segmentos: DonaSegmento[]): string {
    if (!segmentos.length) {
      return 'conic-gradient(#f3dede 0 100%)';
    }

    let acumulado = 0;
    const parts = segmentos.map((segmento) => {
      const inicio = acumulado;
      acumulado += segmento.porcentaje;
      const fin = Math.min(acumulado, 100);
      return `${segmento.color} ${inicio}% ${fin}%`;
    });

    return `conic-gradient(${parts.join(', ')})`;
  }

  private ordenarSeriesGraficas(): void {
    const factor = this.ordenGrafica === 'asc' ? 1 : -1;
    this.serieGradosGrafica = [...this.serieGradosGrafica].sort((a, b) => (a.valor - b.valor) * factor);
    this.serieCategoriasGrafica = [...this.serieCategoriasGrafica].sort((a, b) => (a.valor - b.valor) * factor);
  }
}

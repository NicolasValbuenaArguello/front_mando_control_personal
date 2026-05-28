import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface CategoriaItem {
  categoria: string;
  total: number;
}

interface ResumenArmamento {
  total_registros: number;
  total_municion: number;
  total_provedores: number;
}

interface EstadisticasArmamento {
  por_estado: CategoriaItem[];
  por_tipo_armamento: CategoriaItem[];
  por_tipo_arma: CategoriaItem[];
  por_calibre: CategoriaItem[];
  por_division: CategoriaItem[];
  por_brigada: CategoriaItem[];
  por_batallon: CategoriaItem[];
  por_compania: CategoriaItem[];
}

interface DashboardArmamentoResponse {
  resumen: ResumenArmamento;
  estadisticas: EstadisticasArmamento;
  filtros_aplicados: Record<string, string | number | null>;
}

interface BloqueCategoria {
  titulo: string;
  clave: keyof EstadisticasArmamento;
}

interface FilaListadoArmamento {
  tipo: string;
  categoria: string;
  total: number;
}

interface GraficoItem {
  etiqueta: string;
  valor: number;
  ancho: number;
  color: string;
}

interface InformeItem {
  etiqueta: string;
  valor: number;
  porcentaje: number;
}

interface DonaSegmento {
  etiqueta: string;
  valor: number;
  porcentaje: number;
  color: string;
}

@Component({
  selector: 'app-dashboard-armamento',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard-armamento.component.html',
  styleUrls: ['./dashboard-armamento.component.css']
})
export class DashboardArmamentoComponent implements OnInit {
  private readonly API = 'http://localhost:8003/api/personal/estadisticas_armamento';
  private readonly API_PARTE_ARMAMENTO_PDF = 'http://localhost:8003/api/armamento/descargar-pdf';
  private readonly PALETA = [
    '#7d0000', '#9c0000', '#b42323', '#c44a4a',
    '#d97706', '#0f766e', '#0369a1', '#4338ca'
  ];

  readonly bloques: BloqueCategoria[] = [
    { titulo: 'Por estado', clave: 'por_estado' },
    { titulo: 'Por tipo armamento', clave: 'por_tipo_armamento' },
    { titulo: 'Por tipo arma', clave: 'por_tipo_arma' },
    { titulo: 'Por calibre', clave: 'por_calibre' },
    { titulo: 'Por division', clave: 'por_division' },
    { titulo: 'Por brigada', clave: 'por_brigada' },
    { titulo: 'Por batallon', clave: 'por_batallon' },
    { titulo: 'Por compania', clave: 'por_compania' }
  ];

  cargando = false;
  error = '';
  avisoFiltro = '';

  filtroFecha = '';
  filtroDivision = '';
  filtroBrigada = '';
  filtroBatallon = '';
  filtroCompania = '';

  modalFiltrosAbierto = false;
  modalListadoAbierto = false;
  modalGraficaAbierto = false;

  cargandoListado = false;
  descargandoParte = false;
  listadoData: FilaListadoArmamento[] = [];
  listadoTotal = 0;

  graficaTitulo = '';
  tipoGrafica: 'barras' | 'dona' | 'informe' = 'barras';
  ordenGrafica: 'desc' | 'asc' = 'desc';
  serieCategoriasGrafica: GraficoItem[] = [];
  graficaBloqueActual: BloqueCategoria | null = null;

  resumen: ResumenArmamento = {
    total_registros: 0,
    total_municion: 0,
    total_provedores: 0
  };

  estadisticas: EstadisticasArmamento = {
    por_estado: [],
    por_tipo_armamento: [],
    por_tipo_arma: [],
    por_calibre: [],
    por_division: [],
    por_brigada: [],
    por_batallon: [],
    por_compania: []
  };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.filtroFecha = this.getTodayIso();
    this.cargarDatos();
  }

  get categoriasCount(): number {
    return this.bloques.reduce((acc, b) => acc + this.obtenerItems(b.clave).length, 0);
  }

  get totalSerieCategoriasGrafica(): number {
    return this.serieCategoriasGrafica.reduce((acc, item) => acc + item.valor, 0);
  }

  get donaSegmentosGrafica(): DonaSegmento[] {
    const total = this.totalSerieCategoriasGrafica || 1;
    return this.serieCategoriasGrafica.map((item) => ({
      etiqueta: item.etiqueta,
      valor: item.valor,
      porcentaje: Number(((item.valor / total) * 100).toFixed(1)),
      color: item.color
    }));
  }

  get donaGraficaStyle(): string {
    if (this.donaSegmentosGrafica.length === 0) {
      return 'conic-gradient(#e5e7eb 0deg 360deg)';
    }

    let acumulado = 0;
    const segmentos = this.donaSegmentosGrafica.map((seg) => {
      const inicio = acumulado;
      acumulado += (seg.valor / (this.totalSerieCategoriasGrafica || 1)) * 360;
      const fin = acumulado;
      return `${seg.color} ${inicio}deg ${fin}deg`;
    });

    return `conic-gradient(${segmentos.join(', ')})`;
  }

  get informeGrafica(): InformeItem[] {
    const total = this.totalSerieCategoriasGrafica || 1;
    return this.serieCategoriasGrafica.map((item) => ({
      etiqueta: item.etiqueta,
      valor: item.valor,
      porcentaje: Number(((item.valor / total) * 100).toFixed(1))
    }));
  }

  cargarDatos(): void {
    if (!this.filtroFecha) {
      this.error = 'Debe seleccionar una fecha para consultar.';
      this.avisoFiltro = 'Seleccione una fecha para consultar la informacion de armamento.';
      return;
    }

    this.cargando = true;
    this.error = '';
    this.avisoFiltro = '';

    let params = new HttpParams().set('filtroFecha', this.filtroFecha);

    if (this.filtroDivision.trim()) {
      params = params.set('division', this.filtroDivision.trim());
    }
    if (this.filtroBrigada.trim()) {
      params = params.set('brigada', this.filtroBrigada.trim());
    }
    if (this.filtroBatallon.trim()) {
      params = params.set('batallon', this.filtroBatallon.trim());
    }
    if (this.filtroCompania.trim()) {
      params = params.set('compania', this.filtroCompania.trim());
    }

    this.http.get<DashboardArmamentoResponse>(this.API, { params }).subscribe({
      next: (response) => {
        this.resumen = response?.resumen ?? this.resumen;
        this.estadisticas = response?.estadisticas ?? this.estadisticas;
        this.construirSeriesGrafica();
        this.cargando = false;
      },
      error: (error: HttpErrorResponse) => {
        this.cargando = false;
        this.resumen = {
          total_registros: 0,
          total_municion: 0,
          total_provedores: 0
        };
        this.estadisticas = {
          por_estado: [],
          por_tipo_armamento: [],
          por_tipo_arma: [],
          por_calibre: [],
          por_division: [],
          por_brigada: [],
          por_batallon: [],
          por_compania: []
        };

        this.error = error?.error?.detail || error?.error?.message || 'No se pudieron cargar las estadisticas de armamento.';
        this.construirSeriesGrafica();
      }
    });
  }

  aplicarFiltros(): void {
    this.cargarDatos();
  }

  limpiarFiltros(): void {
    this.filtroFecha = this.getTodayIso();
    this.filtroDivision = '';
    this.filtroBrigada = '';
    this.filtroBatallon = '';
    this.filtroCompania = '';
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
    this.modalListadoAbierto = true;
    this.cargarListado();
  }

  cerrarModalListado(): void {
    this.modalListadoAbierto = false;
  }

  abrirModalGraficaGeneral(): void {
    this.graficaBloqueActual = null;
    this.graficaTitulo = 'Graficas - Consolidado armamento';
    this.tipoGrafica = 'barras';
    this.ordenGrafica = 'desc';
    this.construirSeriesGrafica();
    this.modalGraficaAbierto = true;
  }

  abrirModalGraficaBloque(bloque: BloqueCategoria): void {
    this.graficaBloqueActual = bloque;
    this.graficaTitulo = `Graficas - ${bloque.titulo}`;
    this.tipoGrafica = 'barras';
    this.ordenGrafica = 'desc';
    this.construirSeriesGrafica(bloque.clave);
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

  descargarParteArmamento(): void {
    if (!this.filtroFecha) {
      this.error = 'Debe seleccionar una fecha para generar el parte de armamento.';
      this.avisoFiltro = 'Seleccione una fecha para descargar el PDF.';
      return;
    }

    this.descargandoParte = true;
    this.error = '';
    this.avisoFiltro = 'Generando parte de armamento en PDF...';

    let params = new HttpParams()
      .set('filtroFecha', this.filtroFecha)
      .set('fecha', this.filtroFecha);

    if (this.filtroDivision.trim()) {
      params = params.set('division', this.filtroDivision.trim());
    }
    if (this.filtroBrigada.trim()) {
      params = params.set('brigada', this.filtroBrigada.trim());
    }
    if (this.filtroBatallon.trim()) {
      params = params.set('batallon', this.filtroBatallon.trim());
    }
    if (this.filtroCompania.trim()) {
      params = params.set('compania', this.filtroCompania.trim());
    }

    const headers = new HttpHeaders({
      Accept: 'application/pdf'
    });

    this.http.get(this.API_PARTE_ARMAMENTO_PDF, {
      params,
      headers,
      observe: 'response',
      responseType: 'blob'
    }).subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          this.error = 'No se recibio el archivo del parte de armamento.';
        } else {
          const filename = this.extraerNombreArchivo(response.headers.get('content-disposition'))
            || `parte-armamento-${this.filtroFecha}.pdf`;
          this.guardarBlob(blob, filename);
        }

        this.descargandoParte = false;
        this.avisoFiltro = '';
      },
      error: async (error: HttpErrorResponse) => {
        this.descargandoParte = false;
        this.avisoFiltro = '';
        this.error = await this.obtenerMensajeErrorDescarga(error);
      }
    });
  }

  descargarGraficaPdf(): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    doc.setFontSize(16);
    doc.text('Informe de graficas de armamento', 36, 36);
    doc.setFontSize(11);
    doc.text(this.graficaTitulo || 'Consolidado', 36, 54);
    doc.text(`Fecha: ${this.filtroFecha || '-'} | Orden: ${this.ordenGrafica.toUpperCase()}`, 36, 70);

    autoTable(doc, {
      startY: 86,
      head: [['Categoria', 'Valor', 'Participacion']],
      body: this.serieCategoriasGrafica.map((item) => [
        item.etiqueta,
        item.valor.toLocaleString('es-CO'),
        this.totalSerieCategoriasGrafica
          ? `${((item.valor / this.totalSerieCategoriasGrafica) * 100).toFixed(1)}%`
          : '0%'
      ]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [125, 0, 0] }
    });

    doc.save(`graficas-armamento-${this.filtroFecha || this.getTodayIso()}.pdf`);
  }

  obtenerItems(campo: keyof EstadisticasArmamento): CategoriaItem[] {
    return this.estadisticas[campo] ?? [];
  }

  totalBloque(clave: keyof EstadisticasArmamento): number {
    return this.obtenerItems(clave).reduce((acc, item) => acc + Number(item.total || 0), 0);
  }

  previewBloque(clave: keyof EstadisticasArmamento): GraficoItem[] {
    const data = this.obtenerItems(clave);
    const max = data.reduce((acc, item) => Math.max(acc, Number(item.total || 0)), 0) || 1;

    return [...data]
      .sort((a, b) => Number(b.total || 0) - Number(a.total || 0))
      .slice(0, 4)
      .map((item, idx) => ({
        etiqueta: item.categoria,
        valor: Number(item.total || 0),
        ancho: Math.max(8, Math.round((Number(item.total || 0) / max) * 100)),
        color: this.PALETA[idx % this.PALETA.length]
      }));
  }

  private cargarListado(): void {
    this.cargandoListado = true;
    this.listadoData = this.construirListadoDesdeEstadisticas();
    this.listadoTotal = this.listadoData.length;
    this.cargandoListado = false;
  }

  private construirListadoDesdeEstadisticas(): FilaListadoArmamento[] {
    const rows: FilaListadoArmamento[] = [];
    this.bloques.forEach((bloque) => {
      this.obtenerItems(bloque.clave).forEach((item) => {
        rows.push({
          tipo: bloque.titulo,
          categoria: item.categoria,
          total: Number(item.total || 0)
        });
      });
    });

    return rows.sort((a, b) => b.total - a.total || a.tipo.localeCompare(b.tipo) || a.categoria.localeCompare(b.categoria));
  }

  private construirSeriesGrafica(clave?: keyof EstadisticasArmamento): void {
    if (clave) {
      const data = this.obtenerItems(clave);
      const maxBloque = data.reduce((acc, item) => Math.max(acc, Number(item.total || 0)), 0) || 1;

      this.serieCategoriasGrafica = [...data]
        .map((item, idx) => ({
          etiqueta: item.categoria,
          valor: Number(item.total || 0),
          ancho: Math.max(6, Math.round((Number(item.total || 0) / maxBloque) * 100)),
          color: this.PALETA[idx % this.PALETA.length]
        }));

      this.ordenarSeriesGraficas();
      return;
    }

    const listado = this.construirListadoDesdeEstadisticas();
    const max = listado.reduce((acc, row) => Math.max(acc, row.total), 0) || 1;

    this.serieCategoriasGrafica = listado
      .slice(0, 24)
      .map((row, idx) => ({
        etiqueta: `${row.tipo.replace('Por ', '')}: ${row.categoria}`,
        valor: row.total,
        ancho: Math.max(6, Math.round((row.total / max) * 100)),
        color: this.PALETA[idx % this.PALETA.length]
      }));

    this.ordenarSeriesGraficas();
  }

  private ordenarSeriesGraficas(): void {
    const dir = this.ordenGrafica === 'asc' ? 1 : -1;
    this.serieCategoriasGrafica = [...this.serieCategoriasGrafica].sort((a, b) => {
      if (a.valor === b.valor) {
        return a.etiqueta.localeCompare(b.etiqueta);
      }
      return (a.valor - b.valor) * dir;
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

  private async obtenerMensajeErrorDescarga(error: HttpErrorResponse): Promise<string> {
    if (error.error instanceof Blob) {
      try {
        const text = await error.error.text();
        if (!text) {
          return 'No se pudo descargar el parte de armamento.';
        }

        try {
          const parsed = JSON.parse(text);
          return parsed?.detail || parsed?.message || text;
        } catch {
          return text;
        }
      } catch {
        return 'No se pudo descargar el parte de armamento.';
      }
    }

    return error?.error?.detail || error?.error?.message || 'No se pudo descargar el parte de armamento.';
  }
}

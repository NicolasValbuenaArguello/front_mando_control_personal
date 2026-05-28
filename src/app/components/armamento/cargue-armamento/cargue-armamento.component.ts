import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpEventType, HttpHeaders } from '@angular/common/http';
import { Subscription } from 'rxjs';
import * as XLSX from 'xlsx';
import { FormsModule } from '@angular/forms';
import { PermisoService } from '../../../services/permiso.service';

const API_BASE = 'http://localhost:8003';

interface RegistroArmamento {
  usuario_ingreso: string;
  nivel_unidad: string;
  unidad_usuario: string;
  fecha_informacion: string;
  total_registros: number;
}

@Component({
  selector: 'app-cargue-armamento',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cargue-armamento.component.html',
  styleUrls: ['./cargue-armamento.component.css']
})
export class CargueArmamentoComponent implements OnDestroy {

  data: any[] = [];
  columns: string[] = [];
  fileName = '';
  dragging = false;
  selectedFile: File | null = null;
  isUploading = false;
  uploadProgress = 0;
  message = '';
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'info' = 'info';
  fecha_informacion = this.getTodayIso();
  showPreviewModal = false;
  showRegistroModal = false;
  showAsignacionModal = false;
  asignacionDragging = false;
  asignacionFileName = '';
  asignacionData: any[] = [];
  asignacionColumns: string[] = [];
  asignacionFile: File | null = null;
  asignacionUploading = false;
  asignacionUploadProgress = 0;
  cargandoRegistros = false;
  errorRegistros = '';
  registrosArmamento: RegistroArmamento[] = [];
  totalRegistros = 0;
  private readonly rutaArmamento = '/armamento/cargue';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private uploadSub: Subscription | null = null;

  constructor(
    private http: HttpClient,
    private permisoService: PermisoService
  ) {
    this.permisoService.cargar();
  }

  get puedeCrearArmamento(): boolean {
    return this.permisoService.puedeCrear(this.rutaArmamento);
  }

  get puedeVerRegistrosArmamento(): boolean {
    return this.permisoService.puedeVer(this.rutaArmamento);
  }

  onFileChange(evt: Event): void {
    const input = evt.target as HTMLInputElement;
    if (!input.files || input.files.length !== 1) {
      this.message = 'Seleccione un solo archivo Excel.';
      return;
    }

    const file = input.files[0];
    const validExtensions = ['xlsx', 'xls'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!ext || !validExtensions.includes(ext)) {
      this.message = 'Solo se permiten archivos Excel (.xls, .xlsx).';
      return;
    }

    this.processFile(file);
  }

  processFile(file: File): void {
    this.fileName = file.name;
    this.selectedFile = file;
    this.message = '';

    const reader = new FileReader();

    reader.onload = (e: ProgressEvent<FileReader>) => {
      const binaryStr = String(e.target?.result ?? '');
      const workbook: XLSX.WorkBook = XLSX.read(binaryStr, { type: 'binary' });
      const sheetName: string = workbook.SheetNames[0];
      const worksheet: XLSX.WorkSheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      this.data = jsonData;
      this.columns = Object.keys(jsonData[0] || {});

      if (this.data.length === 0) {
        this.message = 'El archivo no tiene registros validos.';
      } else {
        this.showPreviewModal = true;
      }
    };

    reader.onerror = () => {
      this.message = 'Error leyendo el archivo. Intente con otro archivo Excel.';
    };

    reader.readAsBinaryString(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging = false;

    if (event.dataTransfer?.files.length) {
      const file = event.dataTransfer.files[0];
      this.processFile(file);
    }
  }

  uploadFile(): void {
    if (!this.puedeCrearArmamento) {
      this.message = 'No tiene permiso para crear registros en este modulo.';
      return;
    }

    if (!this.selectedFile) {
      this.message = 'No hay archivo para enviar. Cargue un archivo primero.';
      return;
    }

    if (!this.fecha_informacion) {
      this.message = 'Seleccione la fecha de informacion antes de subir el archivo.';
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      this.message = 'Sesion expirada o no autenticada. Inicie sesion nuevamente.';
      this.showToastMessage('No hay token de autenticacion disponible.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('archivo', this.selectedFile, this.selectedFile.name);
    formData.append('fecha_informacion', this.fecha_informacion);

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.isUploading = true;
    this.uploadProgress = 0;
    this.message = 'Enviando archivo de armamento...';

    this.uploadSub = this.http.post(`${API_BASE}/api/armamento/guardar`, formData, {
      headers,
      reportProgress: true,
      observe: 'events'
    }).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          const total = event.total ?? 0;
          this.uploadProgress = total > 0 ? Math.round((event.loaded / total) * 100) : 0;
          return;
        }

        if (event.type === HttpEventType.Response) {
          this.isUploading = false;
          this.uploadProgress = 100;
          this.message = `${this.data.length} registros de armamento guardados con exito.`;
          this.showPreviewModal = false;
          this.uploadSub = null;
          this.showToastMessage('Carga de armamento finalizada correctamente.', 'success');
          setTimeout(() => {
            this.uploadProgress = 0;
          }, 1200);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isUploading = false;
        this.uploadProgress = 0;
        this.uploadSub = null;
        const apiMessage = this.getApiErrorMessage(error, 'No se pudieron guardar los datos. Verifique la conexion al servidor.');
        this.message = `Error: ${apiMessage}`;
        this.showToastMessage('Error durante la carga del archivo.', 'error');
      }
    });
  }

  cancelUpload(): void {
    if (!this.uploadSub) {
      return;
    }

    this.uploadSub.unsubscribe();
    this.uploadSub = null;
    this.isUploading = false;
    this.uploadProgress = 0;
    this.message = 'Carga cancelada por el usuario.';
    this.showToastMessage('Se cancelo la carga del archivo.', 'info');
  }

  closeModal(): void {
    this.showPreviewModal = false;
  }

  abrirRegistroArmamento(): void {
    if (!this.puedeVerRegistrosArmamento) {
      this.message = 'No tiene permiso para ver registros en este modulo.';
      return;
    }

    this.showRegistroModal = true;
    this.cargandoRegistros = true;
    this.errorRegistros = '';
    this.totalRegistros = 0;

    this.http.get<RegistroArmamento[]>(`${API_BASE}/api/armamento/cargas`).subscribe({
      next: (res) => {
        this.cargandoRegistros = false;
        this.registrosArmamento = Array.isArray(res) ? res : [];
        this.totalRegistros = this.registrosArmamento[0]?.total_registros ?? this.registrosArmamento.length;
      },
      error: (error: HttpErrorResponse) => {
        this.cargandoRegistros = false;
        this.registrosArmamento = [];
        this.totalRegistros = 0;
        this.errorRegistros = error?.error?.message || 'No se pudieron cargar los registros de armamento.';
      }
    });
  }

  cerrarRegistroArmamento(): void {
    this.showRegistroModal = false;
  }

  abrirAsignacionPersonal(): void {
    this.message = '';
    this.showAsignacionModal = true;
  }

  cerrarAsignacionPersonal(): void {
    this.showAsignacionModal = false;
  }

  onAsignacionFileChange(evt: Event): void {
    const input = evt.target as HTMLInputElement;

    if (!input.files || input.files.length !== 1) {
      this.message = 'Seleccione un solo archivo Excel para asignacion.';
      return;
    }

    const file = input.files[0];
    this.procesarArchivoAsignacion(file);
  }

  onAsignacionDragOver(event: DragEvent): void {
    event.preventDefault();
    this.asignacionDragging = true;
  }

  onAsignacionDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.asignacionDragging = false;
  }

  onAsignacionDrop(event: DragEvent): void {
    event.preventDefault();
    this.asignacionDragging = false;

    if (event.dataTransfer?.files.length) {
      const file = event.dataTransfer.files[0];
      this.procesarArchivoAsignacion(file);
    }
  }

  private procesarArchivoAsignacion(file: File): void {
    const validExtensions = ['xlsx', 'xls'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!ext || !validExtensions.includes(ext)) {
      this.message = 'Solo se permiten archivos Excel (.xls, .xlsx).';
      return;
    }

    this.asignacionFile = file;
    this.asignacionFileName = file.name;

    const reader = new FileReader();

    reader.onload = (e: any) => {
      const binaryStr: string = e.target.result;
      const workbook: XLSX.WorkBook = XLSX.read(binaryStr, { type: 'binary' });
      const sheetName: string = workbook.SheetNames[0];
      const worksheet: XLSX.WorkSheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      this.asignacionData = jsonData;
      this.asignacionColumns = Object.keys(jsonData[0] || {});

      if (this.asignacionData.length === 0) {
        this.message = 'El archivo de asignacion no tiene registros validos.';
      } else {
        this.message = `Archivo de asignacion cargado: ${this.asignacionData.length} registros.`;
      }
    };

    reader.onerror = () => {
      this.message = 'Error leyendo archivo de asignacion. Intente nuevamente.';
    };

    reader.readAsBinaryString(file);
  }

  uploadAsignacionFile(): void {
    if (!this.puedeCrearArmamento) {
      this.message = 'No tiene permiso para crear registros en este modulo.';
      return;
    }

    if (!this.asignacionFile) {
      this.message = 'No hay archivo de asignacion para enviar.';
      return;
    }

    if (!this.fecha_informacion) {
      this.message = 'Seleccione la fecha de informacion antes de subir el archivo.';
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      this.message = 'Sesion expirada o no autenticada. Inicie sesion nuevamente.';
      this.showToastMessage('No hay token de autenticacion disponible.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('archivo', this.asignacionFile, this.asignacionFile.name);
    formData.append('fecha_informacion', this.fecha_informacion);

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.asignacionUploading = true;
    this.asignacionUploadProgress = 0;
    this.message = 'Enviando archivo de asignacion de personal...';

    this.http.post(`${API_BASE}/api/armamento/asignado/guardar`, formData, {
      headers,
      reportProgress: true,
      observe: 'events'
    }).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          const total = event.total ?? 0;
          this.asignacionUploadProgress = total > 0 ? Math.round((event.loaded / total) * 100) : 0;
          return;
        }

        if (event.type === HttpEventType.Response) {
          const body = event.body as { mensaje?: string; total?: number } | null;
          const total = body?.total ?? this.asignacionData.length;

          this.asignacionUploading = false;
          this.asignacionUploadProgress = 100;
          this.message = body?.mensaje || `${total} registros de asignacion guardados con exito.`;
          this.showToastMessage('Carga de asignacion finalizada correctamente.', 'success');
          this.cerrarAsignacionPersonal();

          setTimeout(() => {
            this.asignacionUploadProgress = 0;
          }, 1200);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.asignacionUploading = false;
        this.asignacionUploadProgress = 0;
        const apiMessage = this.getApiErrorMessage(error, 'No se pudieron guardar los datos de asignacion. Verifique la conexion al servidor.');
        this.message = `Error: ${apiMessage}`;
        this.showToastMessage('Error durante la carga de asignacion.', 'error');
      }
    });
  }

  ngOnDestroy(): void {
    if (this.uploadSub) {
      this.uploadSub.unsubscribe();
    }

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  private getTodayIso(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private showToastMessage(message: string, type: 'success' | 'error' | 'info'): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }

    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;

    this.toastTimer = setTimeout(() => {
      this.showToast = false;
      this.toastTimer = null;
    }, 3000);
  }

  private getApiErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 401) {
      return 'No autorizado (401). Valide token vigente y permisos del usuario.';
    }

    const detail = error?.error?.detail;
    const message = error?.error?.message;

    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }

    if (typeof message === 'string' && message.trim()) {
      return message;
    }

    if (detail && typeof detail === 'object') {
      const mensaje = typeof detail.mensaje === 'string' ? detail.mensaje : 'Error validando el archivo.';
      const series = Array.isArray(detail.series_no_encontradas) && detail.series_no_encontradas.length
        ? ` Series no encontradas: ${detail.series_no_encontradas.join(', ')}.`
        : '';
      const ccs = Array.isArray(detail.cc_no_encontradas) && detail.cc_no_encontradas.length
        ? ` CC no encontradas: ${detail.cc_no_encontradas.join(', ')}.`
        : '';

      return `${mensaje}${series}${ccs}`.trim();
    }

    return fallback;
  }
}

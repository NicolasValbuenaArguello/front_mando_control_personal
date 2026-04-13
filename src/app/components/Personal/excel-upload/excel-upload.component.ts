import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpEventType, HttpHeaders } from '@angular/common/http';
import { Subscription } from 'rxjs';
import * as XLSX from 'xlsx';
import { FormsModule } from '@angular/forms';
import { PermisoService } from '../../../services/permiso.service';

const API_BASE = 'http://localhost:8002';

interface RegistroPersonal {
  usuario_ingreso: string;
  nivel_unidad: string;
  unidad_usuario: string;
  fecha_informacion: string;
  total_registros: number;
}

@Component({
  selector: 'app-excel-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './excel-upload.component.html',
  styleUrls: ['./excel-upload.component.css']
})
export class ExcelUploadComponent implements OnDestroy {

  data: any[] = [];
  columns: string[] = [];
  fileName: string = '';
  dragging: boolean = false;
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
  cargandoRegistros = false;
  errorRegistros = '';
  registrosPersonal: RegistroPersonal[] = [];
  totalRegistros = 0;
  private readonly rutaPersonal = '/personal/cargue';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private uploadSub: Subscription | null = null;

  constructor(
    private http: HttpClient,
    private permisoService: PermisoService
  ) {
    this.permisoService.cargar();
  }

  get puedeCrearPersonal(): boolean {
    return this.permisoService.puedeCrear(this.rutaPersonal);
  }

  get puedeVerRegistrosPersonal(): boolean {
    return this.permisoService.puedeVer(this.rutaPersonal);
  }

  // 📥 Cuando selecciona archivo
  onFileChange(evt: any) {
    const target: DataTransfer = <DataTransfer>(evt.target);

    if (!target.files || target.files.length !== 1) {
      this.message = 'Seleccione un solo archivo Excel.';
      return;
    }

    const file = target.files[0];
    const validExtensions = ['xlsx', 'xls'];
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (!ext || !validExtensions.includes(ext)) {
      this.message = 'Sólo se permiten archivos Excel (.xls, .xlsx).';
      return;
    }

    this.processFile(file);
  }

  // 📦 Procesar Excel
  processFile(file: File) {
    this.fileName = file.name;
    this.selectedFile = file;
    this.message = '';

    const reader: FileReader = new FileReader();

    reader.onload = (e: any) => {
      const binaryStr: string = e.target.result;
      const workbook: XLSX.WorkBook = XLSX.read(binaryStr, { type: 'binary' });
      const sheetName: string = workbook.SheetNames[0];
      const worksheet: XLSX.WorkSheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      this.data = jsonData;
      this.columns = Object.keys(jsonData[0] || {});

      if (this.data.length === 0) {
        this.message = 'El archivo no tiene registros válidos.';
      } else {
        this.showPreviewModal = true;
      }
    };

    reader.onerror = () => {
      this.message = 'Error leyendo el archivo. Intente con otro archivo Excel.';
    };

    reader.readAsBinaryString(file);
  }

  // 🖱 Drag over
  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragging = true;
  }

  // 🚪 Drag leave
  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.dragging = false;
  }

  // 📂 Drop
  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragging = false;

    if (event.dataTransfer?.files.length) {
      const file = event.dataTransfer.files[0];
      this.processFile(file);
    }
  }

  // 📨 Enviar archivo via FormData al backend
  uploadFile() {
    if (!this.puedeCrearPersonal) {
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
    this.message = 'Enviando archivo...';

    this.uploadSub = this.http.post(`${API_BASE}/api/excel/guardar`, formData, {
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
          this.message = `${this.data.length} registros guardados con exito.`;
          this.showPreviewModal = false;
          this.uploadSub = null;
          this.showToastMessage('Carga finalizada correctamente.', 'success');
          setTimeout(() => {
            this.uploadProgress = 0;
          }, 1200);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isUploading = false;
        this.uploadProgress = 0;
        this.uploadSub = null;
        const apiMessage = error.status === 401
          ? 'No autorizado (401). Valide token vigente y permisos del usuario.'
          : error?.error?.message || error?.error?.detail || 'No se pudieron guardar los datos. Verifique la conexión al servidor.';
        this.message = `Error: ${apiMessage}`;
        this.showToastMessage('Error durante la carga del archivo.', 'error');
      }
    });
  }

  cancelUpload() {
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

  closeModal() {
    this.showPreviewModal = false;
  }

  abrirRegistroPersonal() {
    if (!this.puedeVerRegistrosPersonal) {
      this.message = 'No tiene permiso para ver registros en este modulo.';
      return;
    }

    this.showRegistroModal = true;
    this.cargandoRegistros = true;
    this.errorRegistros = '';
    this.totalRegistros = 0;

    this.http.get<RegistroPersonal[]>(`${API_BASE}/api/personal/cargas`).subscribe({
      next: (res) => {
        this.cargandoRegistros = false;
        this.registrosPersonal = Array.isArray(res) ? res : [];
        this.totalRegistros = this.registrosPersonal[0]?.total_registros ?? this.registrosPersonal.length;
      },
      error: (error: HttpErrorResponse) => {
        this.cargandoRegistros = false;
        this.registrosPersonal = [];
        this.totalRegistros = 0;
        this.errorRegistros = error?.error?.message || 'No se pudieron cargar los registros personales.';
      }
    });
  }

  cerrarRegistroPersonal() {
    this.showRegistroModal = false;
  }

  private showToastMessage(text: string, type: 'success' | 'error' | 'info') {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }

    this.toastMessage = text;
    this.toastType = type;
    this.showToast = true;

    this.toastTimer = setTimeout(() => {
      this.showToast = false;
      this.toastTimer = null;
    }, 3200);
  }

  ngOnDestroy() {
    if (this.uploadSub) {
      this.uploadSub.unsubscribe();
      this.uploadSub = null;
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
}

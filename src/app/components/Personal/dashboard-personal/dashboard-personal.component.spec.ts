import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, HttpClientTestingModule } from '@angular/common/http/testing';

import { DashboardPersonalComponent } from './dashboard-personal.component';

describe('DashboardPersonalComponent', () => {
  let component: DashboardPersonalComponent;
  let fixture: ComponentFixture<DashboardPersonalComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPersonalComponent, HttpClientTestingModule]
    })
    .compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardPersonalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const reqInit = httpMock.expectOne((req) => req.url.includes('/api/personal/estadisticas'));
    reqInit.flush({ grados: [], data: [] });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should request listado endpoint with fecha, compania and peloton', () => {
    component.filtroFecha = '2026-04-12';
    component.filtroCompania = 'ALFA';
    component.filtroPeloton = '2';

    component.descargarListadoPersonal();

    const req = httpMock.expectOne((r) => r.url.includes('/api/personal/listado'));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('filtroFecha')).toBe('2026-04-12');
    expect(req.request.params.get('fecha')).toBe('2026-04-12');
    expect(req.request.params.get('compania')).toBe('ALFA');
    expect(req.request.params.get('peloton')).toBe('2');

    req.flush(new Blob(['doc'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), {
      headers: { 'content-disposition': 'attachment; filename="listado.docx"' }
    });
  });
});

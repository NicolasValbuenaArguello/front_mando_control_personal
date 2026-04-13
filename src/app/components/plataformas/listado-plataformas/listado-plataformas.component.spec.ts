import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListadoPlataformasComponent } from './listado-plataformas.component';

describe('ListadoPlataformasComponent', () => {
  let component: ListadoPlataformasComponent;
  let fixture: ComponentFixture<ListadoPlataformasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoPlataformasComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListadoPlataformasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

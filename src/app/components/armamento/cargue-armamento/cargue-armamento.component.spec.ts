import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CargueArmamentoComponent } from './cargue-armamento.component';

describe('CargueArmamentoComponent', () => {
  let component: CargueArmamentoComponent;
  let fixture: ComponentFixture<CargueArmamentoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CargueArmamentoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CargueArmamentoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardArmamentoComponent } from './dashboard-armamento.component';

describe('DashboardArmamentoComponent', () => {
  let component: DashboardArmamentoComponent;
  let fixture: ComponentFixture<DashboardArmamentoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardArmamentoComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardArmamentoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

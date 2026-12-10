import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrenciesRatesComponent } from './currencies-rates.component';

describe('CurrenciesRatesComponent', () => {
  let component: CurrenciesRatesComponent;
  let fixture: ComponentFixture<CurrenciesRatesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CurrenciesRatesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CurrenciesRatesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

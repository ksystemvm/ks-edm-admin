import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BillingCatalogsComponent } from './billing-catalogs.component';

describe('BillingCatalogsComponent', () => {
  let component: BillingCatalogsComponent;
  let fixture: ComponentFixture<BillingCatalogsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillingCatalogsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BillingCatalogsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

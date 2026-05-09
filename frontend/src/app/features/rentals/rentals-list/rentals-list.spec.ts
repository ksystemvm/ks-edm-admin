import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RentalsList } from './rentals-list';

describe('RentalsList', () => {
  let component: RentalsList;
  let fixture: ComponentFixture<RentalsList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RentalsList],
    }).compileComponents();

    fixture = TestBed.createComponent(RentalsList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

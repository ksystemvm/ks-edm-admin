import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BuildingDetail } from './building-detail';

describe('BuildingDetail', () => {
  let component: BuildingDetail;
  let fixture: ComponentFixture<BuildingDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BuildingDetail],
    }).compileComponents();

    fixture = TestBed.createComponent(BuildingDetail);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

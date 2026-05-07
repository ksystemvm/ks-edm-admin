import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { Person } from '../models/person.model';

@Injectable({ providedIn: 'root' })
export class PersonService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}register/person/`;
  
  personsList = signal<Person[]>([]);

  getPersons() {
    return this.http.get<Person[]>(this.apiUrl).subscribe(data => this.personsList.set(data));
  }
}
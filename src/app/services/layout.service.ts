import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {

  private sidebarCollapsed$ = new BehaviorSubject<boolean>(false);

  sidebarCollapsedObservable = this.sidebarCollapsed$.asObservable();

  toggleSidebar() {
    this.sidebarCollapsed$.next(!this.sidebarCollapsed$.value);
  }

  get collapsed(): boolean {
    return this.sidebarCollapsed$.value;
  }

}
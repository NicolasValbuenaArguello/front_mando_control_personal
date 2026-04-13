import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgClass } from '@angular/common';

import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { MenuComponent } from '../../components/menu/menu.component';
import { LayoutService } from '../../services/layout.service';

@Component({
  selector: 'app-private-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    SidebarComponent,
    MenuComponent,
  ],
  templateUrl: './private-layout.component.html',
  styleUrls: ['./private-layout.component.css']
})
export class PrivateLayoutComponent {
  constructor(public layout: LayoutService) {}
}

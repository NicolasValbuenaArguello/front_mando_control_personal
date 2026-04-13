import { Component, ElementRef, HostListener, OnDestroy, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; // 👈 CLAVE
import { AuthService } from '../../services/auth.service';
import { MenuComponent } from "../menu/menu.component";

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,   // 👈 NECESARIO PARA *ngIf, *ngFor, etc
    FormsModule,
    MenuComponent
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnDestroy {
  @ViewChild('legalModal') legalModal?: ElementRef<HTMLElement>;

  mostrarLogin = true;
  showLegalModal = false;
  usuario = '';
  password = '';
  cargando = false;
  errorMensaje = '';
  recordarme = false;
  isPasswordVisible = false;
  private lastFocusedElement: HTMLElement | null = null;

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  get isFormValid(): boolean {
    return this.usuario.trim().length >= 3 && this.password.trim().length >= 8;
  }

  toggleLogin() {
    this.mostrarLogin = !this.mostrarLogin;
    this.errorMensaje = '';
  }

  togglePasswordVisibility() {
    this.isPasswordVisible = !this.isPasswordVisible;
  }

  openLegalModal() {
    this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.showLegalModal = true;
    this.lockBodyScroll();
    setTimeout(() => this.focusFirstElement(this.legalModal?.nativeElement), 0);
  }

  closeLegalModal() {
    this.showLegalModal = false;
    this.unlockBodyScrollIfNoModal();
    this.restoreFocus();
  }

  @HostListener('document:keydown', ['$event'])
  handleModalKeyboard(event: KeyboardEvent) {
    if (!this.showLegalModal) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeLegalModal();
      return;
    }

    if (event.key === 'Tab' && this.legalModal?.nativeElement) {
      this.trapFocus(event, this.legalModal.nativeElement);
    }
  }

  ngOnDestroy() {
    this.unlockBodyScrollIfNoModal();
    this.restoreFocus();
  }

  login() {
    const user = this.usuario.trim();
    const pass = this.password.trim();

    if (!user || !pass) {
      this.errorMensaje = 'Usuario y contraseña son obligatorios.';
      return;
    }

    if (pass.length < 8) {
      this.errorMensaje = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    if (/\s/.test(pass)) {
      this.errorMensaje = 'La contraseña no puede contener espacios en blanco.';
      return;
    }

    this.cargando = true;
    this.errorMensaje = '';

    this.authService.login(user, pass).subscribe({
      next: () => {
        this.cargando = false;
        this.password = '';
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.cargando = false;
        this.password = '';
        this.errorMensaje = typeof err === 'string' ? err : 'No se pudo iniciar sesión. Verifique sus credenciales.';
      }
    });
  }

  private lockBodyScroll() {
    document.body.classList.add('modal-open');
  }

  private unlockBodyScrollIfNoModal() {
    setTimeout(() => {
      const hasOpenModal = !!document.querySelector('.nosotros-modal-overlay, .legal-modal-overlay');
      if (!hasOpenModal) {
        document.body.classList.remove('modal-open');
      }
    }, 0);
  }

  private focusFirstElement(modalElement?: HTMLElement) {
    if (!modalElement) {
      return;
    }

    const focusables = this.getFocusableElements(modalElement);
    if (focusables.length > 0) {
      focusables[0].focus();
      return;
    }

    modalElement.focus();
  }

  private trapFocus(event: KeyboardEvent, modalElement: HTMLElement) {
    const focusables = this.getFocusableElements(modalElement);
    if (focusables.length === 0) {
      event.preventDefault();
      modalElement.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private getFocusableElements(container: HTMLElement): HTMLElement[] {
    const selector = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hasAttribute('disabled'));
  }

  private restoreFocus() {
    setTimeout(() => {
      if (this.lastFocusedElement) {
        this.lastFocusedElement.focus();
        this.lastFocusedElement = null;
      }
    }, 0);
  }
}


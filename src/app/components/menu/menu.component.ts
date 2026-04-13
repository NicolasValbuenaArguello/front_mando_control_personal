import { Component, ElementRef, HostListener, OnDestroy, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  imports: [CommonModule, RouterModule],
  styleUrls: ['./menu.component.css']
})
export class MenuComponent implements OnDestroy {
  @ViewChild('nosotrosModal') nosotrosModal?: ElementRef<HTMLElement>;

  showNosotrosModal = false;
  private lastFocusedElement: HTMLElement | null = null;

  constructor(private router: Router) {}

  get isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  }

  abrirNosotros() {
    this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.showNosotrosModal = true;
    this.lockBodyScroll();
    setTimeout(() => this.focusFirstElement(this.nosotrosModal?.nativeElement), 0);
  }

  cerrarNosotros() {
    this.showNosotrosModal = false;
    this.unlockBodyScrollIfNoModal();
    this.restoreFocus();
  }

  logout() {
    localStorage.clear();
    this.showNosotrosModal = false;
    this.unlockBodyScrollIfNoModal();
    this.router.navigate(['']);
  }

  @HostListener('document:keydown', ['$event'])
  handleModalKeyboard(event: KeyboardEvent) {
    if (!this.showNosotrosModal) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.cerrarNosotros();
      return;
    }

    if (event.key === 'Tab' && this.nosotrosModal?.nativeElement) {
      this.trapFocus(event, this.nosotrosModal.nativeElement);
    }
  }

  ngOnDestroy() {
    this.unlockBodyScrollIfNoModal();
    this.restoreFocus();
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

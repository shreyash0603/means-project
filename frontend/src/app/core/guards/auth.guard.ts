import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * AuthGuard — Protects routes that require a logged-in user.
 * Redirects to /auth/login if not authenticated.
 */
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean {
    if (this.authService.isLoggedIn) {
      return true;
    }
    this.router.navigate(['/auth/login']);
    return false;
  }
}

/**
 * RoleGuard — Protects routes by user role.
 * Implements the role-based access from the Use-Case Diagram.
 * Reads expected roles from route data: { roles: ['admin'] }
 */
@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.authService.isLoggedIn) {
      this.router.navigate(['/auth/login']);
      return false;
    }

    const requiredRoles: string[] = route.data['roles'] || [];
    const userRole = this.authService.currentUser?.role;

    if (requiredRoles.length === 0 || (userRole && requiredRoles.includes(userRole))) {
      return true;
    }

    // Redirect to appropriate dashboard if role doesn't match
    this.router.navigate(['/dashboard']);
    return false;
  }
}

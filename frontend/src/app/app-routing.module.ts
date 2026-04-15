import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/auth.guard';

const routes: Routes = [
  // Default redirect
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },

  // Auth routes — public (State Diagram: Idle state entry point)
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./pages/auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./pages/auth/register/register.component').then((m) => m.RegisterComponent),
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' },
    ],
  },

  // User Dashboard — protected (Use-Case: User actor)
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },

  // Alert routes — user role (Use-Case: "Trigger Emergency Alert")
  {
    path: 'alert',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['user'] },
    children: [
      {
        path: 'trigger',
        loadComponent: () =>
          import('./pages/alert/trigger-alert/trigger-alert.component').then(
            (m) => m.TriggerAlertComponent
          ),
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./pages/alert/alert-history/alert-history.component').then(
            (m) => m.AlertHistoryComponent
          ),
      },
      { path: '', redirectTo: 'trigger', pathMatch: 'full' },
    ],
  },

  // Profile routes — user role (Use-Case: "Manage Profile", "Update Medical Information")
  {
    path: 'profile',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['user'] },
    children: [
      {
        path: 'manage',
        loadComponent: () =>
          import('./pages/profile/manage-profile/manage-profile.component').then(
            (m) => m.ManageProfileComponent
          ),
      },
      {
        path: 'medical',
        loadComponent: () =>
          import('./pages/profile/medical-info/medical-info.component').then(
            (m) => m.MedicalInfoComponent
          ),
      },
      { path: '', redirectTo: 'manage', pathMatch: 'full' },
    ],
  },

  // Admin routes — admin role only (Use-Case: System Admin actor)
  {
    path: 'admin',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['admin'] },
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/admin/admin-dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent
          ),
      },
      {
        path: 'hospitals',
        loadComponent: () =>
          import('./pages/admin/approve-hospital/approve-hospital.component').then(
            (m) => m.ApproveHospitalComponent
          ),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  // Responder routes — responder role (Use-Case: Emergency Responder actor)
  {
    path: 'responder',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['responder'] },
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/responder/responder-dashboard/responder-dashboard.component').then(
            (m) => m.ResponderDashboardComponent
          ),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  // Wildcard 404 redirect
  { path: '**', redirectTo: '/dashboard' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}

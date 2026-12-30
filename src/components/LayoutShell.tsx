import React, { useState } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSignature,
  Globe,
  LayoutDashboard,
  Lock,
  Menu,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import type { ClinicProfile, Language, NavSection, UserAccount } from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { buildDefaultLogoDataUrl } from '../utils/defaults';

interface LayoutShellProps {
  clinic: ClinicProfile;
  currentUser: UserAccount;
  users: UserAccount[];
  activeNav: NavSection;
  waitingCount: number;
  lang: Language;
  t: TranslationStrings;
  onNavigate: (nav: NavSection) => void;
  onChangeLang: (lang: Language) => void;
  onSwitchUser: (user: UserAccount) => void;
  onOpenSearch: () => void;
  onNewPatient: () => void;
  onNewPrescription: () => void;
  children: React.ReactNode;
}

export function LayoutShell({
  clinic,
  currentUser,
  users,
  activeNav,
  waitingCount,
  lang,
  t,
  onNavigate,
  onChangeLang,
  onSwitchUser,
  onOpenSearch,
  onNewPatient,
  onNewPrescription,
  children,
}: LayoutShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);

  const logoSrc = clinic.logoUrl || buildDefaultLogoDataUrl(clinic.name);

  const navItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'waiting-room', label: t.nav.waitingRoom, icon: Clock, badge: waitingCount },
    { id: 'patients', label: t.nav.patients, icon: Users },
    { id: 'archive', label: t.nav.archive, icon: Archive },
    { id: 'templates', label: t.nav.templates, icon: FileSignature },
    { id: 'billing', label: t.nav.billing, icon: Receipt },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const isNavActive = (id: NavSection) =>
    activeNav === id || (id === 'patients' && activeNav === 'patient-detail');

  const handleNavClick = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div className={`flex h-16 items-center gap-3 border-b border-slate-200 px-4 ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}>
        <img
          src={logoSrc}
          alt={clinic.name}
          className="h-9 w-9 shrink-0 rounded-xl object-contain"
        />
        {(!collapsed || isMobile) && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900">{t.appName}</p>
            <p className="truncate text-[11px] font-medium text-clinical-700">{t.tagline}</p>
          </div>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              id={`nav-${item.id}`}
              onClick={() => handleNavClick(item.id)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                active
                  ? 'bg-clinical-50 text-clinical-800'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
            >
              {active && (
                <span className="absolute inset-y-2 start-0 w-1 rounded-e-full bg-clinical-700" />
              )}
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  active ? 'text-clinical-700' : 'text-slate-400 group-hover:text-slate-600'
                }`}
              />
              {(!collapsed || isMobile) && (
                <>
                  <span className="flex-1 truncate text-start">{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-clinical-700 px-1.5 text-[11px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
              {collapsed && !isMobile && typeof item.badge === 'number' && item.badge > 0 && (
                <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-clinical-600 ring-2 ring-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Clinic + Profile Footer */}
      <div className="border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={() => setRoleModalOpen(true)}
          className={`flex w-full items-center gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 p-2 text-start transition-colors hover:border-clinical-300 hover:bg-clinical-50/40 ${
            collapsed && !isMobile ? 'justify-center p-1.5' : ''
          }`}
          title={t.topbar.switchUser}
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: currentUser.color }}
          >
            {currentUser.avatarInitials}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">{currentUser.name}</p>
              <p className="truncate text-[10.5px] font-medium text-clinical-700">
                {currentUser.role === 'doctor' ? t.topbar.doctorRole : t.topbar.secretaryRole}
              </p>
            </div>
          )}
          {(!collapsed || isMobile) && <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
        </button>

        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              lang === 'ar' ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )
            ) : (
              <>
                {lang === 'ar' ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronLeft className="h-3.5 w-3.5" />
                )}
            <span>{lang === 'ar' ? 'طي القائمة' : lang === 'en' ? 'Collapse' : 'Réduire'}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-surface-canvas">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print sticky top-0 hidden h-screen shrink-0 border-e border-slate-200 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside className="h-full w-64 shadow-modal" onClick={(e) => e.stopPropagation()}>
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/85 lg:px-6">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search trigger */}
          <button
            type="button"
            id="btn-global-search"
            onClick={onOpenSearch}
            className="flex min-w-[160px] max-w-sm flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-start text-sm text-slate-400 transition-all hover:border-clinical-300 hover:bg-white"
          >
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="flex-1 truncate">{t.topbar.searchPlaceholder}</span>
            <kbd className="hidden shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500 xl:inline">
              Ctrl K
            </kbd>
          </button>

          <div className="ms-auto flex shrink-0 items-center gap-2">
            {/* Language Toggle */}
            <div className="hidden shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:flex">
              <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
              {(['fr', 'en', 'ar'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  id={`lang-${code}`}
                  onClick={() => onChangeLang(code)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold uppercase transition-all ${
                    lang === code
                      ? 'bg-white text-clinical-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Mobile Language Cycle */}
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'fr' ? 'en' : lang === 'en' ? 'ar' : 'fr')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold uppercase text-slate-700 sm:hidden"
            >
              {lang}
            </button>

            {/* Quick Role Pill */}
            <button
              type="button"
              id="btn-role-switcher"
              onClick={() => setRoleModalOpen(true)}
              className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors md:inline-flex ${
                currentUser.role === 'doctor'
                  ? 'border-clinical-200 bg-clinical-50 text-clinical-800 hover:bg-clinical-100'
                  : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title={t.topbar.switchUser}
            >
              {currentUser.role === 'doctor' ? (
                <Stethoscope className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {currentUser.role === 'doctor' ? t.topbar.doctorRole : t.topbar.secretaryRole}
              </span>
            </button>

            <button
              type="button"
              id="btn-topbar-new-patient"
              onClick={onNewPatient}
              className="btn-secondary hidden shrink-0 whitespace-nowrap sm:inline-flex"
            >
              <span>{t.topbar.newPatient}</span>
            </button>

            <button
              type="button"
              id="btn-topbar-new-rx"
              onClick={onNewPrescription}
              className="btn-primary shrink-0 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">{t.topbar.newPrescription}</span>
            </button>
          </div>
        </header>

        {/* Secretary Restricted Mode Notice */}
        {currentUser.role === 'secretary' && (
          <div className="no-print flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-4 py-1.5 text-xs font-medium text-slate-700 lg:px-6">
            <span className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              Mode Secrétaire active ({currentUser.name}) : gestion patients, salle d’attente, scans et facturation. Notes cliniques et signature d’ordonnances réservées au médecin.
            </span>
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="shrink-0 font-semibold text-clinical-700 hover:underline"
            >
              {t.topbar.switchUser}
            </button>
          </div>
        )}

        {/* Active View */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Demo-Friendly Role Switcher / Quick Login Modal */}
      {roleModalOpen && (
        <div
          className="no-print fixed inset-0 z-[105] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setRoleModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-modal animate-slide-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">{t.topbar.switchUser}</h2>
                <p className="text-xs text-slate-500">
                  Accès rapide local (démo multi-rôles sans mot de passe)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {users.map((u) => {
                const isSelected = u.id === currentUser.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    id={`switch-user-${u.role}`}
                    onClick={() => {
                      onSwitchUser(u);
                      setRoleModalOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-start transition-all ${
                      isSelected
                        ? 'border-clinical-600 bg-clinical-50/70 ring-1 ring-clinical-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: u.color }}
                    >
                      {u.avatarInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.title}</p>
                      <p className="mt-1 text-[11px] font-medium text-clinical-700">
                        {u.role === 'doctor'
                          ? 'Accès complet : notes cliniques, signature, suppression, paramètres.'
                          : 'Accès accueil : patients, salle d’attente, scans OCR, facturation.'}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="badge bg-clinical-700 text-white">Actif</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

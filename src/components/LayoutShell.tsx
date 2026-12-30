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
  Moon,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Sun,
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
  theme: 'dark' | 'light';
  t: TranslationStrings;
  onNavigate: (nav: NavSection) => void;
  onChangeLang: (lang: Language) => void;
  onToggleTheme: () => void;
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
  theme,
  t,
  onNavigate,
  onChangeLang,
  onToggleTheme,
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
    <div className="glass-sidebar flex h-full flex-col">
      {/* Brand header — 64px (8pt × 8) */}
      <div
        className={`flex h-16 items-center gap-3 border-b border-line px-4 ${
          collapsed && !isMobile ? 'justify-center px-2' : ''
        }`}
      >
        <img
          src={logoSrc}
          alt={clinic.name}
          className="h-8 w-8 shrink-0 rounded-lg object-contain ring-1 ring-white/10"
        />
        {(!collapsed || isMobile) && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold tracking-[-0.01em] text-ink">
              {t.appName}
            </p>
            <p className="truncate text-[11px] font-medium text-ink-muted">{t.tagline}</p>
          </div>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-white/5 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation — 8pt rhythm */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {!collapsed && (
          <p className="type-eyebrow mb-2 px-3 text-ink-subtle">
            {lang === 'ar' ? 'القائمة' : lang === 'en' ? 'Workspace' : 'Cabinet'}
          </p>
        )}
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
              className={`group relative flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-all duration-150 ${
                active
                  ? 'bg-white/[0.06] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-ink-secondary hover:bg-white/[0.035] hover:text-ink'
              } ${collapsed && !isMobile ? 'justify-center px-0' : ''}`}
              style={
                active && theme === 'light'
                  ? { backgroundColor: 'rgba(15, 20, 25, 0.06)', boxShadow: 'none' }
                  : undefined
              }
            >
              {active && (
                <span
                  className="absolute inset-y-2 start-0 w-[2px] rounded-full"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              )}
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  active ? 'text-[var(--accent)]' : 'text-ink-subtle group-hover:text-ink-secondary'
                }`}
              />
              {(!collapsed || isMobile) && (
                <>
                  <span className="flex-1 truncate text-start">{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-semibold tabular-nums"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                        border: '1px solid var(--accent-border)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
              {collapsed && !isMobile && typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className="absolute end-2 top-2 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Profile Footer */}
      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={() => setRoleModalOpen(true)}
          className={`flex w-full items-center gap-3 rounded-xl border border-line bg-surface-muted p-2 text-start transition-colors hover:border-line-strong ${
            collapsed && !isMobile ? 'justify-center p-1.5' : ''
          }`}
          title={t.topbar.switchUser}
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white"
            style={{ backgroundColor: currentUser.color }}
          >
            {currentUser.avatarInitials}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{currentUser.name}</p>
              <p className="truncate text-[11px] text-ink-muted">
                {currentUser.role === 'doctor' ? t.topbar.doctorRole : t.topbar.secretaryRole}
              </p>
            </div>
          )}
          {(!collapsed || isMobile) && <Lock className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />}
        </button>

        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-ink-muted transition-colors hover:bg-white/[0.04] hover:text-ink"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              lang === 'ar' ? (
                <ChevronLeft className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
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

  const isDashboard = activeNav === 'dashboard';

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print sticky top-0 hidden h-screen shrink-0 border-e border-line transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside className="h-full w-[256px] shadow-modal" onClick={(e) => e.stopPropagation()}>
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar — 64px (8pt × 8) frosted glass */}
        <header className="glass-topbar no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line px-4 lg:px-6">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-ink-secondary hover:bg-white/[0.05] lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Command Search Trigger */}
          <button
            type="button"
            id="btn-global-search"
            onClick={onOpenSearch}
            className="flex h-10 min-w-[160px] max-w-sm flex-1 items-center gap-2 rounded-lg border border-line bg-surface-muted px-3 text-start text-[13px] text-ink-subtle transition-colors hover:border-line-strong hover:text-ink-secondary"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 truncate">{t.topbar.searchPlaceholder}</span>
            <kbd className="hidden shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-subtle xl:inline">
              ⌘K
            </kbd>
          </button>

          <div className="ms-auto flex shrink-0 items-center gap-2">
            {/* Theme Toggle (Dark / Light) */}
            <button
              type="button"
              id="btn-theme-toggle"
              onClick={onToggleTheme}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-muted text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
              title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Language Switcher */}
            <div className="hidden h-9 shrink-0 items-center rounded-lg border border-line bg-surface-muted p-0.5 sm:flex">
              <Globe className="mx-1.5 h-3.5 w-3.5 text-ink-subtle" />
              {(['fr', 'en', 'ar'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  id={`lang-${code}`}
                  onClick={() => onChangeLang(code)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide transition-all ${
                    lang === code
                      ? theme === 'dark'
                        ? 'bg-white/10 text-ink'
                        : 'bg-white text-ink shadow-sm'
                      : 'text-ink-subtle hover:text-ink'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onChangeLang(lang === 'fr' ? 'en' : lang === 'en' ? 'ar' : 'fr')}
              className="h-9 rounded-lg border border-line bg-surface-muted px-2.5 text-[11px] font-semibold uppercase text-ink sm:hidden"
            >
              {lang}
            </button>

            {/* Role Pill */}
            <button
              type="button"
              id="btn-role-switcher"
              onClick={() => setRoleModalOpen(true)}
              className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface-muted px-3 text-xs font-medium text-ink transition-colors hover:border-line-strong md:inline-flex"
              title={t.topbar.switchUser}
            >
              {currentUser.role === 'doctor' ? (
                <Stethoscope className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              )}
              <span>
                {currentUser.role === 'doctor' ? t.topbar.doctorRole : t.topbar.secretaryRole}
              </span>
            </button>

            <button
              type="button"
              id="btn-topbar-new-patient"
              onClick={onNewPatient}
              className="btn-secondary hidden h-9 shrink-0 whitespace-nowrap sm:inline-flex"
            >
              <span>{t.topbar.newPatient}</span>
            </button>

            <button
              type="button"
              id="btn-topbar-new-rx"
              onClick={onNewPrescription}
              className="btn-primary h-9 shrink-0 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">{t.topbar.newPrescription}</span>
            </button>
          </div>
        </header>

        {/* Secretary Restricted Mode Notice */}
        {currentUser.role === 'secretary' && (
          <div className="no-print flex items-center justify-between gap-2 border-b border-line bg-surface-muted px-4 py-2 text-xs text-ink-secondary lg:px-8">
            <span className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              Mode Secrétaire active ({currentUser.name}) — gestion patients, salle d’attente, scans et facturation. Notes cliniques et signature réservées au médecin.
            </span>
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="shrink-0 font-semibold hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              {t.topbar.switchUser}
            </button>
          </div>
        )}

        {/* Active View: Dashboard uses edge-to-edge full-bleed hero; subviews use 8pt 24px/32px rhythm */}
        {isDashboard ? (
          <main className="w-full flex-1">{children}</main>
        ) : (
          <main className="mx-auto w-full max-w-[1440px] flex-1 p-6 lg:p-8">{children}</main>
        )}
      </div>

      {/* Role Switcher Modal */}
      {roleModalOpen && (
        <div
          className="no-print fixed inset-0 z-[105] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setRoleModalOpen(false)}
        >
          <div
            className="glass-modal w-full max-w-md p-6 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="type-h2 text-ink">{t.topbar.switchUser}</h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Changement instantané de session locale (RBAC démo)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-white/[0.06] hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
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
                    className={`flex w-full items-center gap-3 rounded-xl border p-4 text-start transition-all ${
                      isSelected
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                        : 'border-line bg-surface-muted hover:border-line-strong'
                    }`}
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold text-white"
                      style={{ backgroundColor: u.color }}
                    >
                      {u.avatarInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{u.name}</p>
                      <p className="text-xs text-ink-muted">{u.title}</p>
                      <p className="mt-1 text-[11px] text-ink-secondary">
                        {u.role === 'doctor'
                          ? 'Accès complet : notes cliniques, signature, suppression, paramètres.'
                          : 'Accès accueil : patients, salle d’attente, scans OCR, facturation.'}
                      </p>
                    </div>
                    {isSelected && <span className="badge chip-accent">Actif</span>}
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

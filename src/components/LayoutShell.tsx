import React, { useState } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSignature,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Receipt,
  Settings,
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
  children,
}: LayoutShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);

  const logoSrc = clinic.logoUrl || buildDefaultLogoDataUrl(clinic.name);

  const menuItems: {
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
  ];

  const isNavActive = (id: NavSection) =>
    activeNav === id || (id === 'patients' && activeNav === 'patient-detail');

  const handleNavClick = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const sectionMenuLabel = lang === 'ar' ? 'القائمة' : 'Menu';
  const sectionAccountLabel = lang === 'ar' ? 'الحساب' : lang === 'en' ? 'Account' : 'Compte';
  const activeProfileLabel =
    lang === 'ar' ? 'الحساب النشط :' : lang === 'en' ? 'Active profile:' : 'Profil actif :';

  const themeLabel =
    theme === 'dark'
      ? lang === 'ar'
        ? 'الوضع الفاتح'
        : lang === 'en'
          ? 'Light mode'
          : 'Mode clair'
      : lang === 'ar'
        ? 'الوضع الداكن'
        : lang === 'en'
          ? 'Dark mode'
          : 'Mode sombre';

  const renderNavButton = (
    id: NavSection,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    badge?: number,
    isMobile = false
  ) => {
    const active = isNavActive(id);
    const isCollapsed = collapsed && !isMobile;
    return (
      <button
        key={id}
        type="button"
        id={`nav-${id}`}
        onClick={() => handleNavClick(id)}
        title={isCollapsed ? label : undefined}
        className={`group relative flex h-9 w-full items-center gap-3 rounded-xl px-3 text-[13.5px] transition-all duration-150 ${
          active
            ? 'font-semibold text-ink'
            : 'font-medium text-ink-secondary hover:text-ink'
        } ${isCollapsed ? 'justify-center px-0' : ''}`}
        style={
          active
            ? {
                backgroundColor:
                  theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 20, 25, 0.055)',
              }
            : undefined
        }
      >
        <Icon
          className={`h-[18px] w-[18px] shrink-0 transition-colors ${
            active ? 'text-ink' : 'text-ink-muted group-hover:text-ink'
          }`}
        />
        {!isCollapsed && (
          <>
            <span className="flex-1 truncate text-start">{label}</span>
            {typeof badge === 'number' && badge > 0 && (
              <span
                className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[10.5px] font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                {badge}
              </span>
            )}
          </>
        )}
        {isCollapsed && typeof badge === 'number' && badge > 0 && (
          <span
            className="absolute end-2.5 top-1.5 h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
        )}
      </button>
    );
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;
    return (
      <div
        className={`relative flex h-full flex-col ${
          isMobile
            ? 'bg-[var(--glass-layer-3)] backdrop-blur-2xl'
            : 'rounded-s-xl border-y border-s border-e border-line bg-[var(--glass-layer-1)] backdrop-blur-2xl'
        }`}
      >
        {/* Floating circular collapse knob pinned to outer edge (desktop) */}
        {!isMobile && (
          <button
            type="button"
            id="btn-sidebar-collapse"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Agrandir le menu' : 'Réduire le menu'}
            className="absolute -end-3 top-7 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-[var(--bg-elevated)] text-ink-secondary shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:border-line-strong hover:text-ink"
          >
            {isCollapsed ? (
              lang === 'ar' ? (
                <ChevronLeft className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )
            ) : lang === 'ar' ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {/* Top Brand Area (airy, no harsh divider) */}
        <div
          className={`flex items-center gap-3 px-5 pb-2 pt-5 ${
            isCollapsed ? 'justify-center px-2' : ''
          }`}
        >
          <img
            src={logoSrc}
            alt={clinic.name}
            className="h-9 w-9 shrink-0 rounded-xl object-contain"
          />
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold tracking-[-0.015em] text-ink">
                {t.appName}
              </p>
              <p className="truncate text-[11px] text-ink-muted">{t.tagline}</p>
            </div>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-black/5 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Grouped Navigation ("Menu" + "Account") */}
        <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Main navigation">
          {/* Group 1: Menu */}
          {!isCollapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-medium text-ink-subtle">
              {sectionMenuLabel}
            </p>
          )}
          <div className="space-y-1">
            {menuItems.map((item) =>
              renderNavButton(item.id, item.label, item.icon, item.badge, isMobile)
            )}
          </div>

          {/* Group 2: Account */}
          <div className={`mt-5 ${isCollapsed ? 'border-t border-line pt-4' : ''}`}>
            {!isCollapsed && (
              <p className="mb-1.5 px-3 text-[11px] font-medium text-ink-subtle">
                {sectionAccountLabel}
              </p>
            )}
            <div className="space-y-1">
              {renderNavButton('settings', t.nav.settings, Settings, undefined, isMobile)}

              {/* Light / Dark Mode Row */}
              <button
                type="button"
                id="btn-theme-toggle"
                onClick={onToggleTheme}
                title={themeLabel}
                aria-label={themeLabel}
                className={`group flex h-9 w-full items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium text-ink-secondary transition-colors hover:text-ink ${
                  isCollapsed ? 'justify-center px-0' : ''
                }`}
              >
                {theme === 'dark' ? (
                  <Sun className="h-[18px] w-[18px] shrink-0 text-ink-muted group-hover:text-ink" />
                ) : (
                  <Moon className="h-[18px] w-[18px] shrink-0 text-ink-muted group-hover:text-ink" />
                )}
                {!isCollapsed && (
                  <>
                    <span className="flex-1 whitespace-nowrap text-start text-ink-secondary group-hover:text-ink">
                      {themeLabel}
                    </span>
                    <span
                      className="flex h-5 w-9 shrink-0 items-center rounded-full border border-line p-0.5 transition-colors"
                      style={{
                        backgroundColor:
                          theme === 'dark' ? 'var(--accent-soft)' : 'var(--bg-sunken)',
                      }}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full transition-transform ${
                          theme === 'dark' ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-0'
                        }`}
                        style={{
                          backgroundColor:
                            theme === 'dark' ? 'var(--accent)' : 'var(--ink-secondary)',
                        }}
                      />
                    </span>
                  </>
                )}
              </button>

              {/* Language Row */}
              {isCollapsed ? (
                <button
                  type="button"
                  onClick={() => onChangeLang(lang === 'fr' ? 'en' : lang === 'en' ? 'ar' : 'fr')}
                  title="Langue"
                  className="flex h-9 w-full items-center justify-center rounded-xl font-mono text-[11px] font-semibold uppercase text-ink-secondary transition-colors hover:text-ink"
                >
                  {lang}
                </button>
              ) : (
                <div className="mx-0.5 mt-1 flex h-8 items-center gap-1 rounded-xl border border-line bg-surface-muted p-0.5">
                  <Globe className="mx-1.5 h-3.5 w-3.5 shrink-0 text-ink-subtle" />
                  {(['fr', 'en', 'ar'] as Language[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      id={`lang-${code}`}
                      onClick={() => onChangeLang(code)}
                      className={`flex-1 rounded-lg py-1 text-[11px] font-semibold uppercase tracking-wide transition-all ${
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
              )}

              {/* Collapsed Quick Switch Profile Icon Row (expanded uses bottom profile card pill) */}
              {isCollapsed && (
                <button
                  type="button"
                  id="btn-role-switcher"
                  onClick={() => setRoleModalOpen(true)}
                  title={t.topbar.switchUser}
                  className="group flex h-9 w-full items-center justify-center rounded-xl text-ink-secondary transition-colors hover:text-ink"
                >
                  <LogOut className="h-[18px] w-[18px] shrink-0 text-ink-muted group-hover:text-ink" />
                </button>
              )}
            </div>
          </div>
        </nav>

        {/* Tactile Bottom Profile Card (inspired by reference card; mineral-teal glass palette) */}
        <div className="p-2.5 pt-1">
          {isCollapsed ? (
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title={`${currentUser.name} — ${t.topbar.switchUser}`}
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white shadow-md transition-transform hover:scale-105"
              style={{
                background:
                  theme === 'dark'
                    ? 'linear-gradient(145deg, #0f766e 0%, #115e59 55%, #042f2e 100%)'
                    : 'linear-gradient(145deg, #14b8a6 0%, #0f766e 60%, #115e59 100%)',
                boxShadow:
                  theme === 'dark'
                    ? '0 8px 24px -6px rgba(45, 212, 191, 0.35), inset 0 1px 0 rgba(255,255,255,0.22)'
                    : '0 8px 24px -8px rgba(15, 118, 110, 0.45), inset 0 1px 0 rgba(255,255,255,0.35)',
              }}
            >
              {currentUser.avatarInitials}
            </button>
          ) : (
            <div
              className="rounded-[14px] p-4 shadow-sm"
              style={{
                background:
                  theme === 'dark'
                    ? 'linear-gradient(155deg, rgba(20, 184, 166, 0.24) 0%, rgba(15, 118, 110, 0.16) 55%, rgba(15, 22, 29, 0.94) 100%)'
                    : 'linear-gradient(155deg, #0f766e 0%, #0e655f 55%, #0a423e 100%)',
                border:
                  theme === 'dark'
                    ? '1px solid rgba(45, 212, 191, 0.24)'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow:
                  theme === 'dark'
                    ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08)'
                    : '0 10px 26px -12px rgba(15, 118, 110, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/35 text-xs font-semibold text-white"
                  style={{
                    backgroundColor:
                      theme === 'dark' ? 'rgba(15, 118, 110, 0.72)' : 'rgba(255, 255, 255, 0.16)',
                  }}
                >
                  {currentUser.avatarInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: theme === 'dark' ? '#99f6e4' : '#ccfbf1' }}
                  >
                    {activeProfileLabel}
                  </p>
                  <p
                    className="truncate text-[14px] font-semibold leading-tight"
                    style={{ color: theme === 'dark' ? '#f2f4f7' : '#ffffff' }}
                  >
                    {currentUser.role === 'doctor' ? t.topbar.doctorRole : t.topbar.secretaryRole}
                  </p>
                </div>
              </div>

              <p
                className="mt-2.5 truncate text-[12px] font-medium"
                style={{ color: theme === 'dark' ? '#cbd5e1' : 'rgba(255, 255, 255, 0.9)' }}
              >
                {currentUser.name}
                {currentUser.role === 'doctor' && clinic.orderNumber
                  ? ` · ${clinic.orderNumber}`
                  : ''}
              </p>

              <button
                type="button"
                id="btn-role-switcher"
                onClick={() => setRoleModalOpen(true)}
                className="mt-3.5 flex h-9 w-full items-center justify-center rounded-full bg-white text-[13px] font-semibold text-[#0f1419] shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.98]"
                style={{ backgroundColor: '#ffffff', color: '#0f1419' }}
              >
                {t.topbar.switchUser}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const isDashboard = activeNav === 'dashboard';

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink">
      {/* Unified Crisp Architectural Shell — Desktop Sidebar */}
      <aside
        className={`no-print sticky top-0 z-30 hidden h-screen shrink-0 transition-all duration-200 lg:block lg:py-2.5 lg:ps-2.5 ${
          collapsed ? 'w-[86px]' : 'w-[270px]'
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
          <aside className="h-full w-[272px] shadow-modal" onClick={(e) => e.stopPropagation()}>
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content — Flush against the single sidebar hairline */}
      <div className="flex min-w-0 flex-1 flex-col lg:py-2.5 lg:pe-2.5">
        {/* Minimal Mobile-Only Drawer Trigger Bar */}
        <header className="glass-topbar no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-ink-secondary hover:bg-white/[0.05]"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <img
            src={logoSrc}
            alt={clinic.name}
            className="h-7 w-7 shrink-0 rounded-lg object-contain"
          />
          <span className="truncate text-sm font-semibold text-ink">{t.appName}</span>
        </header>

        {/* Secretary Restricted Mode Notice */}
        {currentUser.role === 'secretary' && (
          <div className="no-print flex items-center justify-between gap-2 border-b border-line bg-surface-muted px-4 py-2 text-xs text-ink-secondary lg:rounded-se-xl lg:border-e lg:border-t lg:px-8">
            <span>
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

        {/* Active View */}
        {isDashboard ? (
          <main
            className={`w-full flex-1 overflow-hidden lg:border-b lg:border-e lg:border-line ${
              currentUser.role === 'secretary'
                ? 'lg:rounded-ee-xl'
                : 'lg:rounded-e-xl lg:border-t'
            }`}
          >
            {children}
          </main>
        ) : (
          <main
            className={`w-full flex-1 bg-canvas lg:border-b lg:border-e lg:border-line ${
              currentUser.role === 'secretary'
                ? 'lg:rounded-ee-xl'
                : 'lg:rounded-e-xl lg:border-t'
            }`}
          >
            <div className="mx-auto w-full max-w-[1440px] p-6 lg:p-8">{children}</div>
          </main>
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

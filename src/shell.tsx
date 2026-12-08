import React from 'react';
import { NavLink } from './router';
import { longToday, money, useAgency } from './store';

export const NAV: { group: string; items: { to: string; label: string; end?: boolean }[] }[] = [
    { group: 'نظرة عامة', items: [{ to: '/', label: 'لوحة التحكم', end: true }] },
    { group: 'خدمة العملاء', items: [{ to: '/conversations', label: 'المحادثات' }] },
    {
        group: 'المبيعات',
        items: [
            { to: '/pipeline', label: 'القمع' },
            { to: '/offers', label: 'العروض' },
            { to: '/clients', label: 'العملاء' },
            { to: '/tracking', label: 'التتبع' },
        ],
    },
    { group: 'المالية', items: [{ to: '/finance', label: 'المالية' }] },
    {
        group: 'التشغيل',
        items: [
            { to: '/catalog', label: 'الكتالوج' },
            { to: '/appointments', label: 'المواعيد' },
            { to: '/agents', label: 'الوكلاء' },
            { to: '/workspace', label: 'مساحة عملك' },
        ],
    },
    {
        group: 'النظام',
        items: [
            { to: '/inquiry', label: 'الاستعلام' },
            { to: '/settings', label: 'الإعدادات' },
            { to: '/developer', label: 'المطوّر' },
        ],
    },
];

export function Btn({
    children,
    onClick,
    variant = 'ghost',
    small,
    disabled,
    type = 'button',
}: {
    children: React.ReactNode;
    onClick?: () => void;
    variant?: 'primary' | 'ghost' | 'soft' | 'danger';
    small?: boolean;
    disabled?: boolean;
    type?: 'button' | 'submit';
}) {
    return (
        <button type={type} className={'agx-btn agx-btn-' + variant + (small ? ' agx-btn-sm' : '')} onClick={onClick} disabled={disabled}>
            {children}
        </button>
    );
}

export function Card({
    title,
    hint,
    action,
    children,
    pad,
}: {
    title?: string;
    hint?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    pad?: boolean;
}) {
    return (
        <section className={'agx-card' + (pad ? ' agx-card-pad' : '')}>
            {(title || action) && (
                <header className="agx-card-head">
                    <div>
                        {title && <h3 className="agx-card-title">{title}</h3>}
                        {hint && <p className="agx-hint">{hint}</p>}
                    </div>
                    {action}
                </header>
            )}
            {children}
        </section>
    );
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
    return (
        <div className="agx-stat" data-tone={tone || 'plain'}>
            <span className="agx-stat-label">{label}</span>
            <strong className="agx-stat-value">{value}</strong>
            {hint && <span className="agx-stat-hint">{hint}</span>}
        </div>
    );
}

export function Chip({ children, tone }: { children: React.ReactNode; tone?: string }) {
    return (
        <span className="agx-chip" data-tone={tone || 'plain'}>
            {children}
        </span>
    );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
    return (
        <label className="agx-field">
            <span className="agx-field-label">{label}</span>
            {children}
            {hint && <span className="agx-field-hint">{hint}</span>}
        </label>
    );
}

export function Txt({
    value,
    onChange,
    placeholder,
    area,
    type,
    dir,
}: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    area?: boolean;
    type?: string;
    dir?: 'ltr' | 'rtl';
}) {
    if (area)
        return (
            <textarea
                className="agx-input agx-area"
                value={value}
                dir={dir}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value)}
                rows={4}
            />
        );
    return (
        <input
            className="agx-input"
            value={value}
            dir={dir}
            type={type || 'text'}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
        />
    );
}

export function Pick({
    value,
    onChange,
    options,
}: {
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string }[];
}) {
    return (
        <select className="agx-input" value={value} onChange={(e) => onChange(e.target.value)}>
            {options.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.label}
                </option>
            ))}
        </select>
    );
}

export function Empty({ children }: { children: React.ReactNode }) {
    return <p className="agx-empty">{children}</p>;
}

export function Screen({
    title,
    sub,
    actions,
    children,
}: {
    title: string;
    sub?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="agx-screen">
            <header className="agx-screen-head">
                <div>
                    <h1 className="agx-title">{title}</h1>
                    {sub && <p className="agx-sub">{sub}</p>}
                </div>
                {actions && <div className="agx-actions">{actions}</div>}
            </header>
            {children}
        </div>
    );
}

export function Shell({ children }: { children: React.ReactNode }) {
    const { core, crm, ops, money: m, ready, note } = useAgency();
    const waiting =
        crm.convs.filter((c) => !c.closed && c.unread > 0).length +
        ops.offers.filter((o) => o.status === 'sent').length +
        m.entries.filter((e) => !e.paid && e.due <= new Date().toISOString().slice(0, 10)).length;
    const runs = m.acts.length;
    const today = longToday();

    return (
        <div className="agx" dir="rtl" lang="ar">
            <aside className="agx-side">
                <div className="agx-brand">
                    <span className="agx-logo" aria-hidden="true" />
                    <div>
                        <strong>{core.brand}</strong>
                        <span className="agx-brand-sub">غرفة العمليات</span>
                    </div>
                </div>
                <nav className="agx-nav" aria-label="أقسام النظام">
                    {NAV.map((group) => (
                        <div key={group.group} className="agx-nav-group">
                            <span className="agx-nav-label">{group.group}</span>
                            {group.items.map((item) => (
                                <NavLink key={item.to} to={item.to} end={item.end} className="agx-nav-link">
                                    {item.label}
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </nav>
                <div className="agx-side-foot">
                    <span className={'agx-dot ' + (ready ? 'is-ok' : 'is-wait')} aria-hidden="true" />
                    {ready ? 'الحفظ شغّال على الجهاز ده' : 'بيتحضّر الحفظ'}
                    {note ? <span className="agx-note">{note}</span> : null}
                </div>
            </aside>

            <div className="agx-main">
                <header className="agx-top">
                    <div className="agx-top-meta">
                        <span className="agx-top-date">{today}</span>
                        <span className="agx-top-company">{core.company.name}</span>
                    </div>
                    <div className="agx-counters">
                        <span className="agx-counter">
                            <b>{runs}</b> تشغيلات
                        </span>
                        <span className="agx-counter is-warn">
                            <b>{waiting}</b> تحتاج إلى متابعة
                        </span>
                        <span className="agx-counter">
                            <b>{money(
                                m.entries.filter((e) => e.kind === 'in' && !e.paid).reduce((s, e) => s + e.amount, 0),
                                core.currency,
                            )}</b> مستحق
                        </span>
                    </div>
                </header>
                <div className="agx-body">{children}</div>
            </div>
        </div>
    );
}

import React, { useEffect, useState } from 'react';

const listeners = new Set<() => void>();
export const navigate = (to: string) => {
    if (window.location.pathname === to) return;
    window.history.pushState({}, '', to);
    listeners.forEach((l) => l());
};
export function usePath() {
    const [path, setPath] = useState(window.location.pathname || '/');
    useEffect(() => {
        const fn = () => setPath(window.location.pathname || '/');
        listeners.add(fn);
        window.addEventListener('popstate', fn);
        return () => {
            listeners.delete(fn);
            window.removeEventListener('popstate', fn);
        };
    }, []);
    return path;
}
export function Link({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) {
    return (
        <a
            href={to}
            className={className}
            onClick={(e) => {
                e.preventDefault();
                navigate(to);
            }}
        >
            {children}
        </a>
    );
}
export function NavLink({ to, end, className, children }: { to: string; end?: boolean; className?: string; children: React.ReactNode }) {
    const path = usePath();
    const active = end ? path === to : path === to || path.startsWith(to + '/');
    return (
        <a
            href={to}
            className={(className || '') + (active ? ' active' : '')}
            aria-current={active ? 'page' : undefined}
            onClick={(e) => {
                e.preventDefault();
                navigate(to);
            }}
        >
            {children}
        </a>
    );
}
export function Route(_props: { path: string; element: React.ReactNode }) {
    return null;
}
export function Routes({ children }: { children: React.ReactNode }) {
    const path = usePath();
    const items = React.Children.toArray(children) as React.ReactElement<{ path: string; element: React.ReactNode }>[];
    const hit = items.find((c) => c.props.path === path) || items.find((c) => c.props.path === '/');
    return <>{hit ? hit.props.element : null}</>;
}

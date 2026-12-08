import React, { useEffect, useState } from 'react';
import { AgencyProvider } from './store';
import { Shell } from './shell';
import { Route, Routes } from './router';
import { Conversations, Dashboard, Offers, Pipeline } from './screens1';
import { Catalog, Clients, Finance, Tracking } from './screens2';
import { Agents, Appointments, Developer, Inquiry, Settings, Workspace } from './screens3';

type Me = { user: { email: string } | null; needsSetup: boolean; setup?: { open: boolean; reason: string | null; endsAt: string | null } };

function AuthCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
    return (
        <div className="agx-auth" dir="rtl" lang="ar">
            <div className="agx-auth-card">
                <div className="agx-auth-brand">
                    <span className="agx-logo" aria-hidden="true" />
                    <strong>غرفة العمليات</strong>
                </div>
                <h1>{title}</h1>
                <p>{sub}</p>
                {children}
            </div>
        </div>
    );
}

function Login({ onDone }: { onDone: () => void }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        setBusy(true);
        setErr('');
        const r = await fetch('/api/login', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        setBusy(false);
        if (r.ok) onDone();
        else setErr('البريد أو كلمة المرور غير صحيحة.');
    };
    return (
        <AuthCard title="تسجيل الدخول" sub="ادخل ببريدك وكلمة المرور للوصول للنظام.">
            <label className="agx-field">
                <span className="agx-field-label">البريد الإلكتروني</span>
                <input className="agx-input" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="agx-field">
                <span className="agx-field-label">كلمة المرور</span>
                <input className="agx-input" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {err && <p className="agx-auth-err">{err}</p>}
            <button type="button" className="agx-btn agx-btn-primary" onClick={submit} disabled={busy || !email || !password}>
                {busy ? 'بيتحقق…' : 'دخول'}
            </button>
        </AuthCard>
    );
}

function Setup({ onDone, deadline }: { onDone: () => void; deadline?: string | null }) {
    const params = new URLSearchParams(window.location.search);
    const [token, setToken] = useState(params.get('token') || '');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        if (password.length < 8) return setErr('كلمة المرور 8 أحرف على الأقل.');
        if (password !== confirm) return setErr('كلمتا المرور غير متطابقتين.');
        setBusy(true);
        setErr('');
        const r = await fetch('/api/setup', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, token }),
        });
        setBusy(false);
        if (r.ok) onDone();
        else if (r.status === 403) setErr('كود التهيئة غير صحيح.');
        else if (r.status === 409) setErr('فيه حساب مسؤول بالفعل.');
        else if (r.status === 410) setErr('مدة التهيئة انتهت أو اتقفلت. لازم تتفتح من جديد قبل إنشاء الحساب.');
        else setErr('تعذّر إنشاء الحساب.');
    };
    return (
        <AuthCard title="إنشاء حساب المسؤول" sub="مرة واحدة بس. بعد كده الدخول بيبقى ببريدك وكلمة المرور.">
            {deadline && (
                <p className="agx-auth-note">
                    الكود شغال لحد {new Date(deadline).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}، وبعد ما الحساب يتعمل بيقفل خالص.
                </p>
            )}
            <label className="agx-field">
                <span className="agx-field-label">كود التهيئة</span>
                <input className="agx-input" dir="ltr" value={token} onChange={(e) => setToken(e.target.value)} />
            </label>
            <label className="agx-field">
                <span className="agx-field-label">البريد الإلكتروني</span>
                <input className="agx-input" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="agx-field">
                <span className="agx-field-label">كلمة المرور (8 أحرف على الأقل)</span>
                <input className="agx-input" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <label className="agx-field">
                <span className="agx-field-label">تأكيد كلمة المرور</span>
                <input className="agx-input" type="password" dir="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </label>
            {err && <p className="agx-auth-err">{err}</p>}
            <button type="button" className="agx-btn agx-btn-primary" onClick={submit} disabled={busy || !email || !password || !token}>
                {busy ? 'بيتحفظ…' : 'إنشاء الحساب والدخول'}
            </button>
        </AuthCard>
    );
}

function SetupClosed() {
    return (
        <AuthCard title="التهيئة مقفولة" sub="باب إنشاء حساب المسؤول اتقفل. مفيش حساب على النظام حاليًا.">
            <p className="agx-auth-note">لو محتاج تفتحه تاني، اطلب من اللي بنى النظام يفتح نافذة تهيئة جديدة بكود جديد.</p>
        </AuthCard>
    );
}

export function App() {
    const [me, setMe] = useState<Me | null>(null);
    const load = () =>
        fetch('/api/me', { credentials: 'include' })
            .then((r) => r.json())
            .then(setMe)
            .catch(() => setMe({ user: null, needsSetup: false }));
    useEffect(() => {
        load();
    }, []);
    if (!me) return <div className="agx-auth"><p>بنحمّل…</p></div>;
    if (me.needsSetup) return <Setup onDone={load} deadline={me.setup?.endsAt || null} />;
    if (!me.user && me.setup && me.setup.reason) return <SetupClosed />;
    if (!me.user) return <Login onDone={load} />;
    return (
        <AgencyProvider>
            <Shell>
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/conversations" element={<Conversations />} />
                    <Route path="/pipeline" element={<Pipeline />} />
                    <Route path="/offers" element={<Offers />} />
                    <Route path="/clients" element={<Clients />} />
                    <Route path="/tracking" element={<Tracking />} />
                    <Route path="/finance" element={<Finance />} />
                    <Route path="/catalog" element={<Catalog />} />
                    <Route path="/appointments" element={<Appointments />} />
                    <Route path="/agents" element={<Agents />} />
                    <Route path="/workspace" element={<Workspace />} />
                    <Route path="/inquiry" element={<Inquiry />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/developer" element={<Developer />} />
                </Routes>
            </Shell>
        </AgencyProvider>
    );
}

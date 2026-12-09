import React, { useState } from 'react';
import { Btn, Card, Chip, Field, Pick, Screen, Txt } from './shell';
import { money, shortDate, uid, useAgency } from './store';
import type { Agent } from './store';

export function Appointments() {
    const { core, ops, setOps, log } = useAgency();
    const [name, setName] = useState('');
    const days = Array.from(new Set(ops.appts.map((a) => a.day))).sort();

    const book = (id: string) => {
        if (!name.trim()) return;
        setOps({ ...ops, appts: ops.appts.map((a) => (a.id === id ? { ...a, name: name.trim(), status: 'booked' } : a)) });
        log('أنت', 'حجزت موعد لـ ' + name.trim());
        setName('');
    };

    const finish = (id: string) => {
        setOps({ ...ops, appts: ops.appts.map((a) => (a.id === id ? { ...a, status: 'done' } : a)) });
    };

    return (
        <Screen title="المواعيد" sub="الأجندة محلية — مفيش ربط بتقويم جوجل في النسخة دي.">
            <Card title="حجز سريع" hint="اكتب الاسم واختار الوقت المتاح">
                <div className="agx-grid-2">
                    <Field label="الاسم">
                        <Txt value={name} onChange={setName} placeholder="اسم العميل أو موضوع الزيارة" />
                    </Field>
                </div>
            </Card>

            <div className="agx-days">
                {days.map((d) => (
                    <Card key={d} title={shortDate(d)} hint={ops.appts.filter((a) => a.day === d).length + ' موعد'}>
                        <ul className="agx-slots">
                            {ops.appts
                                .filter((a) => a.day === d)
                                .map((a) => (
                                    <li key={a.id} className={'agx-slot is-' + a.status}>
                                        <span className="agx-slot-time" dir="ltr">
                                            {a.time}
                                        </span>
                                        <span className="agx-slot-name">{a.name || 'متاح'}</span>
                                        {a.status === 'free' && (
                                            <Btn small variant="soft" onClick={() => book(a.id)} disabled={!name.trim()}>
                                                احجز
                                            </Btn>
                                        )}
                                        {a.status === 'booked' && (
                                            <Btn small onClick={() => finish(a.id)}>
                                                تم
                                            </Btn>
                                        )}
                                        {a.status === 'done' && <Chip tone="mint">مكتمل</Chip>}
                                    </li>
                                ))}
                        </ul>
                    </Card>
                ))}
            </div>
            <Card title="إجمالي" hint={ops.appts.filter((a) => a.status === 'booked').length + ' محجوز · ' + ops.appts.filter((a) => a.status === 'free').length + ' متاح'}>
                <p className="agx-hint">
                    المواعيد المرتبطة بعميل بتتسجل في سجله. القيمة الافتراضية للزيارة {money(ops.catalog[1]?.price || 0, core.currency)}.
                </p>
            </Card>
        </Screen>
    );
}

export function Agents() {
    const { core, ops, setCore, log } = useAgency();
    const [name, setName] = useState('');
    const [role, setRole] = useState('خدمة العملاء');

    const toggle = (id: string) => {
        setCore({ ...core, agents: core.agents.map((a) => (a.id === id ? { ...a, active: !a.active } : a)) });
    };

    const move = (id: string, room: string) => {
        setCore({ ...core, agents: core.agents.map((a) => (a.id === id ? { ...a, room } : a)) });
        const agent = core.agents.find((a) => a.id === id);
        const r = core.rooms.find((x) => x.id === room);
        if (agent && r) log('أنت', 'نقلت ' + agent.name + ' إلى ' + r.name);
    };

    const add = () => {
        if (!name.trim()) return;
        const agent: Agent = {
            id: uid('ag'),
            name: name.trim(),
            role,
            room: core.rooms[0]?.id || 'reception',
            active: true,
            skills: [],
            hue: '#4f6bff',
        };
        setCore({ ...core, agents: [...core.agents, agent] });
        log('أنت', 'أضفت وكيل ' + agent.name);
        setName('');
    };

    return (
        <Screen title="الوكلاء" sub={core.agents.filter((a) => a.active).length + ' شغّالين من ' + core.agents.length}>
            <Card title="وكيل جديد">
                <div className="agx-grid-2">
                    <Field label="الاسم">
                        <Txt value={name} onChange={setName} />
                    </Field>
                    <Field label="الدور">
                        <Pick
                            value={role}
                            onChange={setRole}
                            options={['خدمة العملاء', 'المبيعات', 'التشغيل', 'المالية', 'الاستعلام'].map((v) => ({ value: v, label: v }))}
                        />
                    </Field>
                </div>
                <div className="agx-row-actions">
                    <Btn variant="primary" onClick={add} disabled={!name.trim()}>
                        إضافة وكيل
                    </Btn>
                </div>
            </Card>

            <div className="agx-cards-grid">
                {core.agents.map((a) => (
                    <article key={a.id} className="agx-agent">
                        <header>
                            <span className="agx-avatar" style={{ background: a.hue }}>
                                {a.name.slice(0, 1)}
                            </span>
                            <div>
                                <strong>{a.name}</strong>
                                <span className="agx-muted">{a.role}</span>
                            </div>
                            <Chip tone={a.active ? 'mint' : 'plain'}>{a.active ? 'نشط' : 'متوقف'}</Chip>
                        </header>
                        <div className="agx-item-row">
                            <span>الغرفة</span>
                            <b>{core.rooms.find((r) => r.id === a.room)?.name || '—'}</b>
                        </div>
                        <div className="agx-item-row">
                            <span>المهارات</span>
                            <b>{a.skills.length ? a.skills.join(' · ') : 'بدون مهارات'}</b>
                        </div>
                        <div className="agx-row-actions">
                            <Btn small onClick={() => toggle(a.id)}>
                                {a.active ? 'إيقاف' : 'تشغيل'}
                            </Btn>
                            <Pick
                                value={a.room}
                                onChange={(v) => move(a.id, v)}
                                options={core.rooms.map((r) => ({ value: r.id, label: 'نقل إلى ' + r.name }))}
                            />
                        </div>
                    </article>
                ))}
            </div>
            <p className="agx-hint">الوكلاء بيشتغلوا بمحرك قواعد محلي افتراضيًا. لما تضيف مفتاح موديل من الإعدادات، بيقترحوا الردود بالموديل ونفس القواعد والمحظورات بتتحكم فيهم.</p>
        </Screen>
    );
}

export function Workspace() {
    const { core, setCore, log } = useAgency();
    const [tab, setTab] = useState<'map' | 'identity'>('map');
    const [selected, setSelected] = useState<string | null>(null);
    const [paused, setPaused] = useState(false);
    const [form, setForm] = useState(core.company);
    const [saved, setSaved] = useState('');
    const [forbidden, setForbidden] = useState(core.company.forbidden.join('، '));
    const [terms, setTerms] = useState(core.company.terms.join('، '));

    const agent = core.agents.find((a) => a.id === selected) || null;
    const inRoom = (roomId: string) => core.agents.filter((a) => a.room === roomId);

    const save = () => {
        const company = {
            ...form,
            forbidden: forbidden.split(/[،,\n]/).map((s) => s.trim()).filter(Boolean),
            terms: terms.split(/[،,\n]/).map((s) => s.trim()).filter(Boolean),
        };
        setCore({ ...core, company, brand: form.name || core.brand });
        setSaved('تم حفظ ملف الشركة وتطبيقه على الوكلاء');
        log('أنت', 'حدّثت ملف الشركة والقواعد');
    };

    return (
        <Screen
            title="مساحة عملك"
            sub="مكتب افتراضي بوكلاء متحركين، وملف الشركة اللي بيوجّه شغلهم."
            actions={
                <div className="agx-tabs">
                    <button type="button" className={'agx-tab' + (tab === 'map' ? ' is-on' : '')} onClick={() => setTab('map')}>
                        المخطط الحي
                    </button>
                    <button type="button" className={'agx-tab' + (tab === 'identity' ? ' is-on' : '')} onClick={() => setTab('identity')}>
                        هوية الشركة
                    </button>
                </div>
            }
        >
            {tab === 'map' ? (
                <div className="agx-cols agx-cols-map">
                    <Card
                        title="المخطط الحي"
                        hint={core.rooms.length + ' غرف متصلة · ' + core.agents.filter((a) => a.active).length + ' وكيل شغّال'}
                        action={
                            <Btn small onClick={() => setPaused((v) => !v)}>
                                {paused ? 'استئناف حركة الوكلاء' : 'إيقاف حركة الوكلاء'}
                            </Btn>
                        }
                    >
                        <div className={'agx-map' + (paused ? ' is-paused' : '')}>
                            <svg viewBox="0 0 476 442" role="img" aria-label="مخطط مساحة العمل">
                                {core.rooms.map((r) => (
                                    <g key={r.id}>
                                        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="16" className="agx-room" style={{ stroke: r.hue }} />
                                        <text x={r.x + r.w / 2} y={r.y + 22} textAnchor="middle" className="agx-room-label">
                                            {r.name}
                                        </text>
                                        <text x={r.x + r.w / 2} y={r.y + 38} textAnchor="middle" className="agx-room-count">
                                            {inRoom(r.id).length + ' وكيل'}
                                        </text>
                                    </g>
                                ))}
                                {core.agents.map((a) => {
                                    const room = core.rooms.find((r) => r.id === a.room);
                                    if (!room) return null;
                                    const idx = inRoom(a.room).findIndex((x) => x.id === a.id);
                                    const cx = room.x + 34 + (idx % 3) * 62;
                                    const cy = room.y + room.h - 44 - Math.floor(idx / 3) * 40;
                                    return (
                                        <g
                                            key={a.id}
                                            className={'agx-agent-dot' + (a.active ? '' : ' is-off')}
                                            role="button"
                                            tabIndex={0}
                                            aria-label={'فتح ملف الوكيل ' + a.name}
                                            onClick={() => setSelected(a.id)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') setSelected(a.id);
                                            }}
                                        >
                                            <circle cx={cx} cy={cy} r="15" fill={a.hue} opacity={a.active ? 1 : 0.35} />
                                            <text x={cx} y={cy + 5} textAnchor="middle" className="agx-agent-initial">
                                                {a.name.slice(0, 1)}
                                            </text>
                                            <text x={cx} y={cy + 30} textAnchor="middle" className="agx-agent-name">
                                                {a.name}
                                            </text>
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>
                        <p className="agx-hint">دوس على وكيل تشوف مهاراته وتنقله لغرفة تانية.</p>
                    </Card>

                    <Card title={agent ? 'ملف الوكيل' : 'مستكشف مساحة التشغيل'} hint={agent ? agent.role : 'اختار وكيل من المخطط'}>
                        {agent ? (
                            <div className="agx-explorer">
                                <div className="agx-item-row">
                                    <span>الحالة</span>
                                    <b>{agent.active ? 'قيد التشغيل' : 'متوقف مؤقتاً'}</b>
                                </div>
                                <div className="agx-item-row">
                                    <span>الغرفة الحالية</span>
                                    <b>{core.rooms.find((r) => r.id === agent.room)?.name}</b>
                                </div>
                                <Field label="نقل الوكيل إلى غرفة">
                                    <Pick
                                        value={agent.room}
                                        onChange={(v) => {
                                            setCore({ ...core, agents: core.agents.map((a) => (a.id === agent.id ? { ...a, room: v } : a)) });
                                            log('أنت', 'نقلت ' + agent.name + ' إلى ' + (core.rooms.find((r) => r.id === v)?.name || ''));
                                        }}
                                        options={core.rooms.map((r) => ({ value: r.id, label: r.name }))}
                                    />
                                </Field>
                                <div className="agx-item-row">
                                    <span>المهارات</span>
                                    <b>{agent.skills.length ? agent.skills.join(' · ') : 'بدون مهارات مرتبطة'}</b>
                                </div>
                                <div className="agx-item-row">
                                    <span>الوكلاء في الغرفة</span>
                                    <b>{inRoom(agent.room).map((a) => a.name).join(' · ')}</b>
                                </div>
                                <Btn small onClick={() => setSelected(null)}>
                                    إغلاق المستكشف
                                </Btn>
                            </div>
                        ) : (
                            <ul className="agx-list">
                                {core.rooms.map((r) => (
                                    <li key={r.id}>
                                        <div className="agx-list-item">
                                            <Chip tone="blue">{inRoom(r.id).length}</Chip>
                                            <span className="agx-list-main">
                                                <strong>{r.name}</strong>
                                                <span>{inRoom(r.id).map((a) => a.name).join(' · ') || 'الغرفة فاضية'}</span>
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>
            ) : (
                <div className="agx-cols">
                    <Card title="هوية الشركة" hint="الاسم والقطاع بيوجّهوا كل رد يقترحه الوكلاء.">
                        <div className="agx-grid-2">
                            <Field label="اسم الشركة">
                                <Txt value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
                            </Field>
                            <Field label="القطاع / المجال">
                                <Txt value={form.sector} onChange={(v) => setForm({ ...form, sector: v })} />
                            </Field>
                            <Field label="ماذا تقدم الشركة">
                                <Txt value={form.services} onChange={(v) => setForm({ ...form, services: v })} area />
                            </Field>
                            <Field label="من تخدم الشركة">
                                <Txt value={form.audience} onChange={(v) => setForm({ ...form, audience: v })} area />
                            </Field>
                            <Field label="أسلوب التواصل">
                                <Txt value={form.tone} onChange={(v) => setForm({ ...form, tone: v })} />
                            </Field>
                            <Field label="ساعات العمل">
                                <Txt value={form.hours} onChange={(v) => setForm({ ...form, hours: v })} />
                            </Field>
                        </div>
                    </Card>

                    <Card title="قائمة المحظورات والقواعد" hint="كل ما يُمنع على الوكلاء قوله أو الوعد به.">
                        <Field label="قائمة المحظورات (افصل بفاصلة)">
                            <Txt value={forbidden} onChange={setForbidden} area />
                        </Field>
                        <Field label="المصطلحات والكلمات غير المفضّلة">
                            <Txt value={terms} onChange={setTerms} area />
                        </Field>
                        <Field label="القواعد العامة لخدمة العملاء">
                            <Txt value={form.rules} onChange={(v) => setForm({ ...form, rules: v })} area />
                        </Field>
                        <div className="agx-row-actions">
                            <Btn variant="primary" onClick={save}>
                                حفظ ملف الشركة
                            </Btn>
                            {saved && <span className="agx-ok">{saved}</span>}
                        </div>
                    </Card>
                </div>
            )}
        </Screen>
    );
}

export function Inquiry() {
    const { core, crm, ops, money: m } = useAgency();
    const [q, setQ] = useState('');
    const [answer, setAnswer] = useState<{ text: string; rows: { label: string; value: string }[] } | null>(null);

    const today = new Date().toISOString().slice(0, 10);

    const ask = (text: string) => {
        const t = text.trim();
        if (!t) return;
        const due = m.entries.filter((e) => e.kind === 'in' && !e.paid);
        const overdue = due.filter((e) => e.due < today);
        const low = ops.catalog.filter((i) => i.stock >= 0 && i.stock <= 1);
        const accepted = ops.offers.filter((o) => o.status === 'accepted');
        const revenue = accepted.reduce((s, o) => s + (ops.catalog.find((i) => i.id === o.itemId)?.price || 0) * o.qty, 0);

        if (t.includes('متأخر') || t.includes('تحصيل')) {
            setAnswer({
                text: overdue.length
                    ? 'في ' + overdue.length + ' فاتورة متأخرة بإجمالي ' + money(overdue.reduce((s, e) => s + e.amount, 0), core.currency) + '.'
                    : 'مفيش فواتير متأخرة النهاردة.',
                rows: overdue.map((e) => ({ label: e.label, value: money(e.amount, core.currency) + ' · استحقت ' + shortDate(e.due) })),
            });
            return;
        }
        if (t.includes('مخزون')) {
            setAnswer({
                text: low.length ? 'في ' + low.length + ' بند تحت التنبيه في المخزون.' : 'كل بنود المخزون فوق الحد.',
                rows: low.map((i) => ({ label: i.name, value: 'متاح ' + i.stock })),
            });
            return;
        }
        if (t.includes('مصدر') || t.includes('حملة') || t.includes('إعلان')) {
            const best = [...ops.campaigns].sort((a, b) => b.revenue - a.revenue)[0];
            setAnswer({
                text: best ? 'أحسن مصدر إيراد حالياً: ' + best.name + ' بـ ' + money(best.revenue, core.currency) + '.' : 'مفيش حملات مسجلة.',
                rows: ops.campaigns.map((c) => ({ label: c.name, value: 'عملاء ' + c.leads + ' · إيراد ' + money(c.revenue, core.currency) })),
            });
            return;
        }
        if (t.includes('عميل') || t.includes('عملاء')) {
            setAnswer({
                text: 'في القاعدة ' + crm.clients.length + ' عميل و' + crm.leads.filter((l) => l.stage !== 'closed').length + ' فرصة مفتوحة في القمع.',
                rows: crm.clients.slice(0, 5).map((c) => ({ label: c.name, value: c.city || '—' })),
            });
            return;
        }
        if (t.includes('إيراد') || t.includes('فلوس') || t.includes('مبيعات')) {
            setAnswer({
                text: 'العروض المقبولة بإجمالي ' + money(revenue, core.currency) + '، والمحصّل فعلياً ' + money(m.entries.filter((e) => e.kind === 'in' && e.paid).reduce((s, e) => s + e.amount, 0), core.currency) + '.',
                rows: accepted.map((o) => ({
                    label: crm.clients.find((c) => c.id === o.clientId)?.name || '—',
                    value: money((ops.catalog.find((i) => i.id === o.itemId)?.price || 0) * o.qty, core.currency),
                })),
            });
            return;
        }
        setAnswer({
            text: 'مش لاقي إجابة للسؤال ده في البيانات المحفوظة. جرّب تسأل عن المستحقات، المخزون، الحملات، العملاء، أو الإيرادات.',
            rows: [],
        });
    };

    const samples = ['إيه المتأخر في التحصيل؟', 'المخزون الناقص إيه؟', 'أحسن مصدر عملاء؟', 'كام عميل عندنا؟', 'إجمالي الإيرادات؟'];

    return (
        <Screen title="الاستعلام" sub="يسأل على بياناتك المحفوظة ويرد بالأرقام والسجلات.">
            <Card title="اسأل النظام">
                <div className="agx-ask">
                    <Txt value={q} onChange={setQ} placeholder="مثال: إيه المتأخر في التحصيل؟" />
                    <Btn variant="primary" onClick={() => ask(q)}>
                        اسأل
                    </Btn>
                </div>
                <div className="agx-samples">
                    {samples.map((s) => (
                        <button
                            key={s}
                            type="button"
                            className="agx-sample"
                            onClick={() => {
                                setQ(s);
                                ask(s);
                            }}
                        >
                            {s}
                        </button>
                    ))}
                </div>
            </Card>

            {answer && (
                <Card title="الإجابة">
                    <p className="agx-answer">{answer.text}</p>
                    {answer.rows.length > 0 && (
                        <ul className="agx-evidence">
                            {answer.rows.map((r) => (
                                <li key={r.label}>
                                    <strong>{r.label}</strong>
                                    <span>{r.value}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <p className="agx-hint">المصدر: البيانات المحفوظة في النظام على الجهاز ده.</p>
                </Card>
            )}
        </Screen>
    );
}

export function Settings() {
    const { core, crm, ops, money: m, setCore, reset } = useAgency();
    const [brand, setBrand] = useState(core.brand);
    const [currency, setCurrency] = useState(core.currency);
    const [showData, setShowData] = useState(false);

    const dump = JSON.stringify({ core, crm, ops, money: m }, null, 2);

    return (
        <Screen title="الإعدادات" sub="اسم النظام والعملة والبيانات المحفوظة على سيرفر الشركة.">
            <Card title="الهوية">
                <div className="agx-grid-2">
                    <Field label="اسم النظام" hint="يظهر في الشريط الجانبي">
                        <Txt value={brand} onChange={setBrand} />
                    </Field>
                    <Field label="العملة">
                        <Txt value={currency} onChange={setCurrency} />
                    </Field>
                </div>
                <div className="agx-row-actions">
                    <Btn
                        variant="primary"
                        onClick={() => {
                            setCore({ ...core, brand: brand.trim() || core.brand, currency: currency.trim() || core.currency });
                        }}
                    >
                        حفظ
                    </Btn>
                </div>
            </Card>

            <Card title="محرك الوكلاء" hint="إزاي بيشتغلوا دلوقتي، وإيه الناقص.">
                <p className="agx-answer">الوكلاء بيشتغلوا بمحرك قواعد محلي: بيقراوا آخر رسالة، ويستنتجوا النية، ويقترحوا رد من ملف الشركة والمحظورات والقواعد.</p>
                <p className="agx-hint">
                    المفتاح بيتحفظ في قاعدة البيانات على السيرفر، والطلب بيتبعت من السيرفر مش من المتصفح. من غير مفتاح، الوكلاء
                    بيكملوا بمحرك القواعد المحلي وكل حاجة شغّالة عادي.
                </p>
            </Card>

            <Card title="موديل الوكلاء" hint="مفتاح مجاني من Gemini أو Groq. من غير مفتاح، الوكلاء بيشتغلوا بمحرك القواعد المحلي.">
                <div className="agx-grid-3">
                    <Field label="المزود">
                        <Pick
                            value={core.ai.provider}
                            onChange={(v) => setCore({ ...core, ai: { ...core.ai, provider: v } })}
                            options={[
                                { value: '', label: 'بدون موديل' },
                                { value: 'gemini', label: 'Gemini' },
                                { value: 'groq', label: 'Groq' },
                                { value: 'openrouter', label: 'OpenRouter' },
                            ]}
                        />
                    </Field>
                    <Field label="الموديل" hint="اتركه فاضي للافتراضي">
                        <Txt value={core.ai.model} onChange={(v) => setCore({ ...core, ai: { ...core.ai, model: v } })} dir="ltr" placeholder="gemini-2.0-flash" />
                    </Field>
                    <Field label="المفتاح" hint="بيتحفظ في قاعدة البيانات على السيرفر">
                        <Txt value={core.ai.key} onChange={(v) => setCore({ ...core, ai: { ...core.ai, key: v } })} dir="ltr" />
                    </Field>
                </div>
                <p className="agx-hint">
                    المفتاح مش بيظهر في كود الصفحة ولا بيتبعت للمتصفح. أول ما تحطه، زر «قراءة الذكاء الاصطناعي + اقتراح رد» هيستخدم الموديل
                    بدل القواعد، ولو الموديل رجع خطأ النظام بيرجع للقواعد تلقائياً.
                </p>
            </Card>

            <Card title="البيانات" hint="نسخة من بياناتك على السيرفر، وتصفيرها لو حبيت تبدأ من الأول.">
                <p className="agx-hint">
                    الحفظ بيتم على السيرفر تحت حسابك، فأي متصفح تدخل منه بتلاقي نفس البيانات. خد نسخة من الزرار اللي تحت قبل أي
                    تحديث للنظام.
                </p>
                <div className="agx-row-actions">
                    <Btn
                        variant="danger"
                        onClick={() => {
                            reset();
                            setBrand('وكالتي');
                        }}
                    >
                        تصفير البيانات والبدء من جديد
                    </Btn>
                    <Btn onClick={() => setShowData((v) => !v)}>{showData ? 'إخفاء البيانات' : 'عرض البيانات كـ JSON'}</Btn>
                    <Btn onClick={() => fetch('/api/logout', { method: 'POST', credentials: 'include' }).then(() => window.location.reload())}>
                        تسجيل الخروج
                    </Btn>
                </div>
                {showData && <pre className="agx-pre" dir="ltr">{dump}</pre>}
            </Card>

            <Card title="حساب المسؤول" hint="أهم حاجة تعرفها قبل ما تبدأ.">
                <p className="agx-answer">حساب المسؤول هو الطريقة الوحيدة للدخول، وكل بياناتك محفوظة على السيرفر تحت الحساب ده.</p>
                <p className="agx-hint">
                    لو كلمة مرور الحساب ضاعت أو الحساب اتمسح، مفيش حاجة من جوه النظام ترجّعه، وشاشة التهيئة مش هتفتح تاني لوحدها.
                    أي تعديل على حساب المسؤول بيتم عن طريق الدعم.
                </p>
            </Card>
        </Screen>
    );
}

export function Developer() {
    const { core, crm, ops, money: m } = useAgency();
    const rows = [
        { name: 'واتساب', state: 'غير متصل', note: 'محتاج سيرفر ورقم واتساب أعمال' },
        { name: 'تقويم جوجل', state: 'غير متصل', note: 'محتاج ربط حساب' },
        { name: 'بوابة دفع', state: 'غير متصل', note: 'محتاج حساب تاجر' },
        { name: 'محرك الذكاء الاصطناعي', state: 'متاح', note: 'قواعد محلي، وموديل لغوي لو حطيت مفتاح في الإعدادات' },
        { name: 'قاعدة بيانات على السيرفر', state: 'متاحة', note: 'بيانات مشتركة بين أي متصفح تدخل منه' },
    ];
    return (
        <Screen title="المطوّر" sub="حالة التكاملات بصراحة، من غير وعود.">
            <Card title="حالة التكاملات">
                <ul className="agx-feed">
                    {rows.map((r) => (
                        <li key={r.name}>
                            <span className="agx-feed-who">{r.name}</span>
                            <span className="agx-feed-what">{r.note}</span>
                            <Chip tone={r.state.includes('غير') ? 'plain' : 'mint'}>{r.state}</Chip>
                        </li>
                    ))}
                </ul>
            </Card>
            <Card title="البيانات في النظام">
                <div className="agx-stats">
                    <div className="agx-stat">
                        <span className="agx-stat-label">عملاء</span>
                        <strong className="agx-stat-value">{crm.clients.length}</strong>
                    </div>
                    <div className="agx-stat">
                        <span className="agx-stat-label">عروض</span>
                        <strong className="agx-stat-value">{ops.offers.length}</strong>
                    </div>
                    <div className="agx-stat">
                        <span className="agx-stat-label">بنود</span>
                        <strong className="agx-stat-value">{ops.catalog.length}</strong>
                    </div>
                    <div className="agx-stat">
                        <span className="agx-stat-label">قيود مالية</span>
                        <strong className="agx-stat-value">{m.entries.length}</strong>
                    </div>
                    <div className="agx-stat">
                        <span className="agx-stat-label">وكلاء</span>
                        <strong className="agx-stat-value">{core.agents.length}</strong>
                    </div>
                </div>
                <p className="agx-hint">
                    فيه واجهة API داخلية بين الصفحة والسيرفر: تسجيل الدخول، حفظ البيانات، واقتراح الردود. كل العمليات بتتنفذ على
                    السيرفر تحت حسابك.
                </p>
            </Card>
        </Screen>
    );
}

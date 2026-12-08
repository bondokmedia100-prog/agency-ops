import React, { useState } from 'react';
import { Link } from './router';
import { Btn, Card, Chip, Empty, Field, Pick, Screen, Stat, Txt } from './shell';
import { draft, guard, read } from './engine';
import { aiDraft, money, offerLabel, shortDate, stageLabel, uid, useAgency } from './store';
import type { OfferStatus, Stage } from './store';

export function Dashboard() {
    const { core, crm, ops, money: m, setCrm, setOps, log } = useAgency();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [value, setValue] = useState('5000');
    const [source, setSource] = useState('واتساب');

    const today = new Date().toISOString().slice(0, 10);
    const due = m.entries.filter((e) => e.kind === 'in' && !e.paid);
    const received = m.entries.filter((e) => e.kind === 'in' && e.paid).reduce((s, e) => s + e.amount, 0);
    const spent = m.entries.filter((e) => e.kind === 'out' && e.paid).reduce((s, e) => s + e.amount, 0);
    const lowStock = ops.catalog.filter((i) => i.stock >= 0 && i.stock <= 1);
    const unread = crm.convs.filter((c) => !c.closed && c.unread > 0);
    const sentOffers = ops.offers.filter((o) => o.status === 'sent');
    const overdue = due.filter((e) => e.due < today);

    const follow: { id: string; label: string; detail: string; to: string; tone: string }[] = [
        ...unread.map((c) => ({
            id: c.id,
            label: c.name,
            detail: 'محادثة بانتظار الرد',
            to: '/conversations',
            tone: 'blue',
        })),
        ...sentOffers.map((o) => ({
            id: o.id,
            label: crm.clients.find((c) => c.id === o.clientId)?.name || 'عميل',
            detail: 'عرض سعر مرسل بدون رد',
            to: '/offers',
            tone: 'lilac',
        })),
        ...overdue.map((e) => ({
            id: e.id,
            label: e.label,
            detail: 'فاتورة متأخرة ' + money(e.amount, core.currency),
            to: '/finance',
            tone: 'coral',
        })),
        ...lowStock.map((i) => ({
            id: i.id,
            label: i.name,
            detail: 'مخزون منخفض (' + i.stock + ')',
            to: '/catalog',
            tone: 'sun',
        })),
    ];

    const addRequest = () => {
        if (!name.trim()) return;
        const id = uid('cl');
        setCrm({
            ...crm,
            clients: [
                ...crm.clients,
                { id, name: name.trim(), phone: phone.trim(), city: '', since: today, note: 'طلب جديد' },
            ],
            leads: [
                {
                    id: uid('ld'),
                    name: name.trim(),
                    stage: 'new',
                    value: Number(value) || 0,
                    source,
                    last: today,
                    clientId: id,
                },
                ...crm.leads,
            ],
            convs: [
                {
                    id: uid('cv'),
                    clientId: id,
                    name: name.trim(),
                    unread: 1,
                    aiOn: true,
                    closed: false,
                    messages: [
                        {
                            id: uid('m'),
                            from: 'client',
                            text: 'طلب جديد من ' + source,
                            at: today + ' ' + new Date().toTimeString().slice(0, 5),
                        },
                    ],
                },
                ...crm.convs,
            ],
        });
        log('أنت', 'سجّلت طلب جديد لـ ' + name.trim());
        setName('');
        setPhone('');
        setOpen(false);
    };

    return (
        <Screen
            title="لوحة التحكم"
            sub="نظرة سريعة على التشغيل: مين محتاج متابعة، والفلوس فين."
            actions={
                <>
                    <Btn variant="primary" onClick={() => setOpen((v) => !v)}>
                        طلب جديد +
                    </Btn>
                    <Link className="file-button is-compact" data-variant="secondary" to="/conversations">
                        فتح المحادثات
                    </Link>
                </>
            }
        >
            {open && (
                <Card title="طلب جديد" hint="يسجّل عميل ومحادثة وقيمة مبدئية.">
                    <div className="agx-grid-3">
                        <Field label="الاسم">
                            <Txt value={name} onChange={setName} placeholder="اسم العميل" />
                        </Field>
                        <Field label="الهاتف">
                            <Txt value={phone} onChange={setPhone} placeholder="01xxxxxxxxx" dir="ltr" />
                        </Field>
                        <Field label="القيمة المتوقعة">
                            <Txt value={value} onChange={setValue} type="number" />
                        </Field>
                        <Field label="المصدر">
                            <Pick
                                value={source}
                                onChange={setSource}
                                options={['واتساب', 'فيسبوك', 'جوجل', 'إحالة', 'زيارة'].map((v) => ({ value: v, label: v }))}
                            />
                        </Field>
                    </div>
                    <div className="agx-row-actions">
                        <Btn variant="primary" onClick={addRequest} disabled={!name.trim()}>
                            حفظ الطلب
                        </Btn>
                        <Btn onClick={() => setOpen(false)}>إلغاء</Btn>
                    </div>
                </Card>
            )}

            <div className="agx-stats">
                <Stat label="عملاء محتملون مفتوحون" value={String(crm.leads.filter((l) => l.stage !== 'closed').length)} hint="في القمع" tone="blue" />
                <Stat label="محادثات بانتظار الرد" value={String(unread.length)} hint="واتساب" tone="coral" />
                <Stat label="عروض مرسلة" value={String(sentOffers.length)} hint="بدون رد" tone="lilac" />
                <Stat label="إيراد مستلم" value={money(received, core.currency)} hint={'مصروف ' + money(spent, core.currency)} tone="mint" />
                <Stat label="مستحقات للتحصيل" value={money(due.reduce((s, e) => s + e.amount, 0), core.currency)} hint={overdue.length + ' متأخرة'} tone="sun" />
            </div>

            <div className="agx-cols">
                <Card title="تحتاج إلى متابعة" hint="مرتّبة من الأحدث" action={<Chip tone="coral">{follow.length} عنصر</Chip>}>
                    {follow.length === 0 ? (
                        <Empty>مفيش حاجة محتاجة متابعة دلوقتي.</Empty>
                    ) : (
                        <ul className="agx-list">
                            {follow.slice(0, 8).map((f) => (
                                <li key={f.id}>
                                    <Link to={f.to} className="agx-list-item">
                                        <Chip tone={f.tone}>•</Chip>
                                        <span className="agx-list-main">
                                            <strong>{f.label}</strong>
                                            <span>{f.detail}</span>
                                        </span>
                                        <span className="agx-chev">‹</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card title="تشغيلات" hint="آخر اللي حصل في النظام">
                    {m.acts.length === 0 ? (
                        <Empty>لسه مفيش تشغيلات.</Empty>
                    ) : (
                        <ul className="agx-feed">
                            {m.acts.slice(0, 7).map((a) => (
                                <li key={a.id}>
                                    <span className="agx-feed-who">{a.who}</span>
                                    <span className="agx-feed-what">{a.what}</span>
                                    <span className="agx-feed-at">{shortDate(a.at)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            <Card title="المسار" hint="قيمة كل مرحلة في القمع">
                <div className="agx-stages">
                    {(['new', 'review', 'quote', 'meeting', 'closed'] as Stage[]).map((s) => {
                        const rows = crm.leads.filter((l) => l.stage === s);
                        return (
                            <div key={s} className="agx-stage">
                                <span className="agx-stage-name">{stageLabel[s]}</span>
                                <strong>{rows.length}</strong>
                                <span className="agx-stage-value">{money(rows.reduce((x, l) => x + l.value, 0), core.currency)}</span>
                            </div>
                        );
                    })}
                </div>
            </Card>
        </Screen>
    );
}

export function Conversations() {
    const { core, crm, ops, setCrm, log } = useAgency();
    const [activeId, setActiveId] = useState(crm.convs[0]?.id || '');
    const [composer, setComposer] = useState('');
    const active = crm.convs.find((c) => c.id === activeId) || crm.convs[0];
    const [flags, setFlags] = useState<string[]>([]);
    const [reading, setReading] = useState<ReturnType<typeof read> | null>(null);
    const [engine, setEngine] = useState('');

    if (!active) return <Screen title="المحادثات"><Empty>مفيش محادثات.</Empty></Screen>;

    const patch = (next: typeof crm.convs[0]) => setCrm({ ...crm, convs: crm.convs.map((c) => (c.id === next.id ? next : c)) });

    const suggest = async () => {
        const lastText = [...active.messages].reverse().find((x) => x.from === 'client')?.text || '';
        setReading(read(lastText, core.company));
        const local = draft(active, core.company, ops.catalog, core.currency);
        setComposer(local.text);
        setFlags(local.flags);
        setEngine('قواعد محلية');
        try {
            const remote = await aiDraft(active, core.company, core.currency);
            if (remote.engine === 'model' && remote.text) {
                setComposer(remote.text);
                setFlags(guard(remote.text, core.company));
                setEngine('موديل ' + (remote.provider || ''));
            }
        } catch {
            setEngine('قواعد محلية');
        }
    };

    const send = () => {
        if (!composer.trim()) return;
        const at = new Date().toISOString().slice(0, 16).replace('T', ' ');
        patch({
            ...active,
            unread: 0,
            messages: [...active.messages, { id: uid('m'), from: 'agent', text: composer.trim(), at }],
        });
        log('أنت', 'ردّيت على محادثة ' + active.name);
        setComposer('');
        setFlags([]);
    };

    return (
        <Screen title="المحادثات" sub="صندوق الوارد ومعه قراءة الوكلاء للرسائل وقواعد الشركة.">
            <div className="agx-inbox">
                <Card title="صندوق الوارد" hint={crm.convs.filter((c) => !c.closed).length + ' محادثة مفتوحة'}>
                    <ul className="agx-conv-list">
                        {crm.convs.map((c) => (
                            <li key={c.id}>
                                <button
                                    type="button"
                                    className={'agx-conv' + (c.id === active.id ? ' is-active' : '')}
                                    onClick={() => {
                                        setActiveId(c.id);
                                        setComposer('');
                                        setFlags([]);
                                        setReading(null);
                                    }}
                                >
                                    <span className="agx-avatar">{(c.name || '؟').slice(0, 1)}</span>
                                    <span className="agx-conv-main">
                                        <strong>{c.name}</strong>
                                        <span>{c.messages[c.messages.length - 1]?.text.slice(0, 40)}</span>
                                    </span>
                                    {c.unread > 0 && <span className="agx-badge">{c.unread}</span>}
                                    {c.closed && <Chip tone="mint">مغلقة</Chip>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card
                    title={active.name}
                    hint={active.aiOn ? 'الوكيل شغّال على المحادثة' : 'الوكيل متوقف على المحادثة'}
                    action={
                        <div className="agx-row-actions">
                            <Btn small onClick={() => patch({ ...active, aiOn: !active.aiOn })}>
                                {active.aiOn ? 'إيقاف الذكاء الاصطناعي' : 'تشغيل الذكاء الاصطناعي'}
                            </Btn>
                            <Btn small onClick={() => patch({ ...active, closed: !active.closed, unread: 0 })}>
                                {active.closed ? 'إعادة فتح' : 'نقل إلى مغلق'}
                            </Btn>
                        </div>
                    }
                >
                    <div className="agx-thread">
                        {active.messages.map((msg) => (
                            <div key={msg.id} className={'agx-bubble ' + (msg.from === 'agent' ? 'is-agent' : 'is-client')}>
                                <p>{msg.text}</p>
                                <span>{shortDate(msg.at)}</span>
                            </div>
                        ))}
                    </div>

                    {reading && (
                        <div className="agx-read">
                            <span className="agx-read-title">قراءة الوكيل{engine ? ' · ' + engine : ''}</span>
                            <div className="agx-read-grid">
                                <span>النية: {reading.intent === 'price' ? 'سعر' : reading.intent === 'complaint' ? 'شكوى' : reading.intent === 'order' ? 'طلب' : reading.intent === 'info' ? 'استفسار' : 'غير واضح'}</span>
                                <span>الأولوية: {reading.urgency === 'high' ? 'عالية' : 'عادية'}</span>
                                <span>المشاعر: {reading.sentiment === 'upset' ? 'متضايق' : reading.sentiment === 'positive' ? 'مهتم' : 'هادي'}</span>
                            </div>
                            <p>{reading.next}</p>
                            <p className="agx-read-rule">{reading.rule}</p>
                        </div>
                    )}

                    {flags.length > 0 && (
                        <div className="agx-flags">
                            <strong>تحذير قبل الإرسال</strong>
                            <ul>
                                {flags.map((f) => (
                                    <li key={f}>{f}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="agx-composer">
                        <Txt value={composer} onChange={setComposer} area placeholder="اكتب الرد أو خلي الوكيل يقترح…" />
                        <div className="agx-row-actions">
                            <Btn variant="primary" onClick={send} disabled={!composer.trim()}>
                                إرسال
                            </Btn>
                            <Btn variant="soft" onClick={suggest}>
                                قراءة الذكاء الاصطناعي + اقتراح رد
                            </Btn>
                        </div>
                    </div>
                </Card>
            </div>
        </Screen>
    );
}

export function Pipeline() {
    const { core, crm, setCrm, log } = useAgency();
    const stages: Stage[] = ['new', 'review', 'quote', 'meeting', 'closed'];
    const move = (id: string, dir: 1 | -1) => {
        const lead = crm.leads.find((l) => l.id === id);
        if (!lead) return;
        const i = stages.indexOf(lead.stage);
        const next = stages[Math.min(stages.length - 1, Math.max(0, i + dir))];
        if (next === lead.stage) return;
        setCrm({ ...crm, leads: crm.leads.map((l) => (l.id === id ? { ...l, stage: next, last: new Date().toISOString().slice(0, 10) } : l)) });
        log('أنت', 'نقلت ' + lead.name + ' إلى ' + stageLabel[next]);
    };

    return (
        <Screen title="القمع" sub="كل عميل محتمل ومرحلته وقيمته. الانقل بالأسهم.">
            <div className="agx-board">
                {stages.map((s) => {
                    const rows = crm.leads.filter((l) => l.stage === s);
                    return (
                        <div key={s} className="agx-board-col">
                            <header>
                                <span>{stageLabel[s]}</span>
                                <Chip tone={s === 'closed' ? 'mint' : 'blue'}>{rows.length}</Chip>
                            </header>
                            {rows.length === 0 && <Empty>فاضي</Empty>}
                            {rows.map((l) => (
                                <article key={l.id} className="agx-lead">
                                    <strong>{l.name}</strong>
                                    <span className="agx-lead-value">{money(l.value, core.currency)}</span>
                                    <span className="agx-lead-meta">
                                        {l.source} · {shortDate(l.last)}
                                    </span>
                                    <div className="agx-lead-actions">
                                        <Btn small onClick={() => move(l.id, -1)} disabled={s === 'new'}>
                                            →
                                        </Btn>
                                        <Btn small onClick={() => move(l.id, 1)} disabled={s === 'closed'}>
                                            ←
                                        </Btn>
                                    </div>
                                </article>
                            ))}
                        </div>
                    );
                })}
            </div>
        </Screen>
    );
}

export function Offers() {
    const { core, crm, ops, setOps, log } = useAgency();
    const [clientId, setClientId] = useState(crm.clients[0]?.id || '');
    const [itemId, setItemId] = useState(ops.catalog[0]?.id || '');
    const [qty, setQty] = useState('1');

    const priceOf = (id: string) => ops.catalog.find((i) => i.id === id)?.price || 0;
    const total = ops.offers.reduce((s, o) => s + priceOf(o.itemId) * o.qty, 0);

    const add = () => {
        if (!clientId || !itemId) return;
        setOps({
            ...ops,
            offers: [
                { id: uid('of'), clientId, itemId, qty: Math.max(1, Number(qty) || 1), status: 'draft', at: new Date().toISOString().slice(0, 10) },
                ...ops.offers,
            ],
        });
        log('أنت', 'أنشأت عرض سعر جديد');
    };

    const setStatus = (id: string, status: OfferStatus) => {
        setOps({ ...ops, offers: ops.offers.map((o) => (o.id === id ? { ...o, status } : o)) });
        log('أنت', 'غيّرت حالة عرض سعر إلى ' + offerLabel[status]);
    };

    return (
        <Screen title="العروض" sub={'إجمالي قيمة العروض ' + money(total, core.currency)}>
            <Card title="عرض جديد">
                <div className="agx-grid-3">
                    <Field label="العميل">
                        <Pick value={clientId} onChange={setClientId} options={crm.clients.map((c) => ({ value: c.id, label: c.name }))} />
                    </Field>
                    <Field label="البند">
                        <Pick
                            value={itemId}
                            onChange={setItemId}
                            options={ops.catalog.map((i) => ({ value: i.id, label: i.name + ' — ' + money(i.price, core.currency) }))}
                        />
                    </Field>
                    <Field label="الكمية">
                        <Txt value={qty} onChange={setQty} type="number" />
                    </Field>
                </div>
                <div className="agx-row-actions">
                    <Btn variant="primary" onClick={add}>
                        إنشاء عرض سعر
                    </Btn>
                    <span className="agx-hint">الإجمالي: {money(priceOf(itemId) * (Number(qty) || 1), core.currency)}</span>
                </div>
            </Card>

            <Card title="العروض" hint={ops.offers.length + ' عرض'}>
                {ops.offers.length === 0 ? (
                    <Empty>مفيش عروض لسه.</Empty>
                ) : (
                    <table className="agx-table">
                        <thead>
                            <tr>
                                <th>العميل</th>
                                <th>البند</th>
                                <th>الإجمالي</th>
                                <th>التاريخ</th>
                                <th>الحالة</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {ops.offers.map((o) => (
                                <tr key={o.id}>
                                    <td>{crm.clients.find((c) => c.id === o.clientId)?.name || '—'}</td>
                                    <td>{ops.catalog.find((i) => i.id === o.itemId)?.name || '—'}</td>
                                    <td className="agx-num">{money(priceOf(o.itemId) * o.qty, core.currency)}</td>
                                    <td>{shortDate(o.at)}</td>
                                    <td>
                                        <Chip tone={o.status === 'accepted' ? 'mint' : o.status === 'sent' ? 'blue' : o.status === 'rejected' ? 'coral' : 'plain'}>
                                            {offerLabel[o.status]}
                                        </Chip>
                                    </td>
                                    <td className="agx-td-actions">
                                        <Btn small onClick={() => setStatus(o.id, 'sent')}>
                                            إرسال
                                        </Btn>
                                        <Btn small onClick={() => setStatus(o.id, 'accepted')}>
                                            قبول
                                        </Btn>
                                        <Btn small onClick={() => setStatus(o.id, 'rejected')}>
                                            رفض
                                        </Btn>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>
        </Screen>
    );
}

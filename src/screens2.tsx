import React, { useState } from 'react';
import { Btn, Card, Chip, Empty, Field, Pick, Screen, Stat, Txt } from './shell';
import { money, shortDate, uid, useAgency } from './store';

export function Clients() {
    const { core, crm, ops, setCrm, log } = useAgency();
    const [q, setQ] = useState('');
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [city, setCity] = useState('');

    const rows = crm.clients.filter((c) => !q || c.name.includes(q) || c.phone.includes(q));
    const spendOf = (id: string) =>
        ops.offers
            .filter((o) => o.clientId === id && o.status === 'accepted')
            .reduce((s, o) => s + (ops.catalog.find((i) => i.id === o.itemId)?.price || 0) * o.qty, 0);

    const add = () => {
        if (!name.trim()) return;
        setCrm({
            ...crm,
            clients: [
                ...crm.clients,
                { id: uid('cl'), name: name.trim(), phone: phone.trim(), city: city.trim(), since: new Date().toISOString().slice(0, 10), note: '' },
            ],
        });
        log('أنت', 'أضفت عميل ' + name.trim());
        setName('');
        setPhone('');
        setCity('');
    };

    return (
        <Screen title="العملاء" sub={crm.clients.length + ' عميل في القاعدة'}>
            <Card title="عميل جديد">
                <div className="agx-grid-3">
                    <Field label="الاسم">
                        <Txt value={name} onChange={setName} />
                    </Field>
                    <Field label="الهاتف">
                        <Txt value={phone} onChange={setPhone} dir="ltr" />
                    </Field>
                    <Field label="المدينة">
                        <Txt value={city} onChange={setCity} />
                    </Field>
                </div>
                <div className="agx-row-actions">
                    <Btn variant="primary" onClick={add} disabled={!name.trim()}>
                        إضافة عميل
                    </Btn>
                </div>
            </Card>

            <Card
                title="قاعدة العملاء"
                action={
                    <div className="agx-search">
                        <Txt value={q} onChange={setQ} placeholder="بحث بالاسم أو الهاتف" />
                    </div>
                }
            >
                {rows.length === 0 ? (
                    <Empty>مفيش نتائج.</Empty>
                ) : (
                    <table className="agx-table">
                        <thead>
                            <tr>
                                <th>العميل</th>
                                <th>الهاتف</th>
                                <th>المدينة</th>
                                <th>عميل من</th>
                                <th>إجمالي المشتريات</th>
                                <th>ملاحظة</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((c) => (
                                <tr key={c.id}>
                                    <td>
                                        <strong>{c.name}</strong>
                                    </td>
                                    <td dir="ltr" className="agx-num">
                                        {c.phone || '—'}
                                    </td>
                                    <td>{c.city || '—'}</td>
                                    <td>{shortDate(c.since)}</td>
                                    <td className="agx-num">{money(spendOf(c.id), core.currency)}</td>
                                    <td className="agx-muted">{c.note || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>
        </Screen>
    );
}

export function Tracking() {
    const { core, ops, setOps, log } = useAgency();
    const [name, setName] = useState('');
    const [source, setSource] = useState('فيسبوك');
    const [spend, setSpend] = useState('0');
    const [leads, setLeads] = useState('0');

    const add = () => {
        if (!name.trim()) return;
        setOps({
            ...ops,
            campaigns: [
                ...ops.campaigns,
                { id: uid('cm'), name: name.trim(), source, spend: Number(spend) || 0, leads: Number(leads) || 0, revenue: 0 },
            ],
        });
        log('أنت', 'أضفت حملة ' + name.trim());
        setName('');
    };

    const totalSpend = ops.campaigns.reduce((s, c) => s + c.spend, 0);
    const totalLeads = ops.campaigns.reduce((s, c) => s + c.leads, 0);
    const totalRev = ops.campaigns.reduce((s, c) => s + c.revenue, 0);

    return (
        <Screen title="التتبع" sub="من فين بييجي العملاء، وبكام، وبيرجعوا كام.">
            <div className="agx-stats">
                <Stat label="إنفاق" value={money(totalSpend, core.currency)} tone="coral" />
                <Stat label="عملاء محتملون" value={String(totalLeads)} tone="blue" />
                <Stat label="إيراد مسند" value={money(totalRev, core.currency)} tone="mint" />
                <Stat
                    label="تكلفة العميل المحتمل"
                    value={totalLeads ? money(totalSpend / totalLeads, core.currency) : '—'}
                    tone="lilac"
                />
            </div>

            <Card title="حملة جديدة">
                <div className="agx-grid-3">
                    <Field label="اسم الحملة">
                        <Txt value={name} onChange={setName} />
                    </Field>
                    <Field label="المصدر">
                        <Pick value={source} onChange={setSource} options={['فيسبوك', 'جوجل', 'واتساب', 'إحالة'].map((v) => ({ value: v, label: v }))} />
                    </Field>
                    <Field label="الإنفاق">
                        <Txt value={spend} onChange={setSpend} type="number" />
                    </Field>
                    <Field label="عدد العملاء المحتملين">
                        <Txt value={leads} onChange={setLeads} type="number" />
                    </Field>
                </div>
                <div className="agx-row-actions">
                    <Btn variant="primary" onClick={add} disabled={!name.trim()}>
                        إضافة حملة
                    </Btn>
                </div>
            </Card>

            <Card title="الحملات">
                {ops.campaigns.length === 0 ? (
                    <Empty>مفيش حملات.</Empty>
                ) : (
                    <table className="agx-table">
                        <thead>
                            <tr>
                                <th>الحملة</th>
                                <th>المصدر</th>
                                <th>الإنفاق</th>
                                <th>عملاء</th>
                                <th>إيراد</th>
                                <th>العائد</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ops.campaigns.map((c) => (
                                <tr key={c.id}>
                                    <td>
                                        <strong>{c.name}</strong>
                                    </td>
                                    <td>{c.source}</td>
                                    <td className="agx-num">{money(c.spend, core.currency)}</td>
                                    <td className="agx-num">{c.leads}</td>
                                    <td className="agx-num">{money(c.revenue, core.currency)}</td>
                                    <td>
                                        <Chip tone={c.spend > 0 && c.revenue / c.spend >= 2 ? 'mint' : 'plain'}>
                                            {c.spend > 0 ? (c.revenue / c.spend).toFixed(1) + '×' : '—'}
                                        </Chip>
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

export function Finance() {
    const { core, money: m, setMoney, log } = useAgency();
    const [kind, setKind] = useState<'in' | 'out'>('in');
    const [label, setLabel] = useState('');
    const [amount, setAmount] = useState('');
    const [due, setDue] = useState(new Date().toISOString().slice(0, 10));

    const today = new Date().toISOString().slice(0, 10);
    const received = m.entries.filter((e) => e.kind === 'in' && e.paid).reduce((s, e) => s + e.amount, 0);
    const owed = m.entries.filter((e) => e.kind === 'in' && !e.paid).reduce((s, e) => s + e.amount, 0);
    const paidOut = m.entries.filter((e) => e.kind === 'out' && e.paid).reduce((s, e) => s + e.amount, 0);
    const overdue = m.entries.filter((e) => !e.paid && e.due < today);

    const add = () => {
        if (!label.trim() || !Number(amount)) return;
        setMoney({
            ...m,
            entries: [
                { id: uid('en'), kind, label: label.trim(), amount: Number(amount), paid: false, due, category: kind === 'in' ? 'مبيعات' : 'مصروفات' },
                ...m.entries,
            ],
        });
        log('أنت', 'أضفت قيد مالي: ' + label.trim());
        setLabel('');
        setAmount('');
    };

    const toggle = (id: string) => {
        setMoney({ ...m, entries: m.entries.map((e) => (e.id === id ? { ...e, paid: !e.paid } : e)) });
    };

    const cats = Array.from(new Set(m.entries.map((e) => e.category)));
    const maxCat = Math.max(1, ...cats.map((c) => m.entries.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0)));

    return (
        <Screen title="المالية" sub="الصندوق والمستحقات، بدون أرقام وهمية.">
            <div className="agx-stats">
                <Stat label="إيرادات مستلمة" value={money(received, core.currency)} tone="mint" />
                <Stat label="مستحقات للتحصيل" value={money(owed, core.currency)} hint={overdue.length + ' متأخرة'} tone="sun" />
                <Stat label="مصروفات مدفوعة" value={money(paidOut, core.currency)} tone="coral" />
                <Stat label="الصافي" value={money(received - paidOut, core.currency)} tone="blue" />
            </div>

            <div className="agx-cols">
                <Card title="قيد جديد">
                    <div className="agx-grid-2">
                        <Field label="النوع">
                            <Pick
                                value={kind}
                                onChange={(v) => setKind(v as 'in' | 'out')}
                                options={[
                                    { value: 'in', label: 'إيراد' },
                                    { value: 'out', label: 'مصروف' },
                                ]}
                            />
                        </Field>
                        <Field label="المبلغ">
                            <Txt value={amount} onChange={setAmount} type="number" />
                        </Field>
                        <Field label="البيان">
                            <Txt value={label} onChange={setLabel} />
                        </Field>
                        <Field label="تاريخ الاستحقاق">
                            <Txt value={due} onChange={setDue} type="date" />
                        </Field>
                    </div>
                    <div className="agx-row-actions">
                        <Btn variant="primary" onClick={add} disabled={!label.trim() || !Number(amount)}>
                            حفظ القيد
                        </Btn>
                    </div>
                </Card>

                <Card title="التوزيع" hint="إجمالي كل فئة">
                    <div className="agx-bars">
                        {cats.map((c) => {
                            const v = m.entries.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0);
                            return (
                                <div key={c} className="agx-bar-row">
                                    <span className="agx-bar-label">{c}</span>
                                    <span className="agx-bar-track">
                                        <span className="agx-bar-fill" style={{ width: Math.round((v / maxCat) * 100) + '%' }} />
                                    </span>
                                    <span className="agx-bar-value">{money(v, core.currency)}</span>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            </div>

            <Card title="القيود" hint={m.entries.length + ' قيد'}>
                {m.entries.length === 0 ? (
                    <Empty>مفيش قيود.</Empty>
                ) : (
                    <table className="agx-table">
                        <thead>
                            <tr>
                                <th>البيان</th>
                                <th>النوع</th>
                                <th>المبلغ</th>
                                <th>الاستحقاق</th>
                                <th>الحالة</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {m.entries.map((e) => (
                                <tr key={e.id}>
                                    <td>
                                        <strong>{e.label}</strong>
                                        <span className="agx-muted"> · {e.category}</span>
                                    </td>
                                    <td>{e.kind === 'in' ? 'إيراد' : 'مصروف'}</td>
                                    <td className="agx-num">{money(e.amount, core.currency)}</td>
                                    <td>{shortDate(e.due)}</td>
                                    <td>
                                        <Chip tone={e.paid ? 'mint' : e.due < today ? 'coral' : 'sun'}>{e.paid ? 'مدفوع' : e.due < today ? 'متأخر' : 'مستحق'}</Chip>
                                    </td>
                                    <td className="agx-td-actions">
                                        <Btn small onClick={() => toggle(e.id)}>
                                            {e.paid ? 'إلغاء الدفع' : 'تأكيد الدفع'}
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

export function Catalog() {
    const { core, ops, setOps, log } = useAgency();
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [cost, setCost] = useState('');
    const [stock, setStock] = useState('0');
    const [category, setCategory] = useState('خدمة');

    const add = () => {
        if (!name.trim()) return;
        setOps({
            ...ops,
            catalog: [
                ...ops.catalog,
                { id: uid('it'), name: name.trim(), category, price: Number(price) || 0, cost: Number(cost) || 0, stock: Number(stock) || 0 },
            ],
        });
        log('أنت', 'أضفت بند للكتالوج: ' + name.trim());
        setName('');
        setPrice('');
        setCost('');
    };

    const bump = (id: string, delta: number) => {
        setOps({
            ...ops,
            catalog: ops.catalog.map((i) => (i.id === id ? { ...i, stock: Math.max(0, i.stock + delta) } : i)),
        });
    };

    return (
        <Screen title="الكتالوج" sub={ops.catalog.length + ' بند · ' + ops.catalog.filter((i) => i.stock >= 0 && i.stock <= 1).length + ' تحت التنبيه'}>
            <Card title="بند جديد">
                <div className="agx-grid-3">
                    <Field label="الاسم">
                        <Txt value={name} onChange={setName} />
                    </Field>
                    <Field label="الفئة">
                        <Pick
                            value={category}
                            onChange={setCategory}
                            options={['خدمة', 'منتج', 'مستلزم'].map((v) => ({ value: v, label: v }))}
                        />
                    </Field>
                    <Field label="السعر">
                        <Txt value={price} onChange={setPrice} type="number" />
                    </Field>
                    <Field label="التكلفة">
                        <Txt value={cost} onChange={setCost} type="number" />
                    </Field>
                    <Field label="المخزون" hint="-1 يعني غير محدود">
                        <Txt value={stock} onChange={setStock} type="number" />
                    </Field>
                </div>
                <div className="agx-row-actions">
                    <Btn variant="primary" onClick={add} disabled={!name.trim()}>
                        إضافة بند
                    </Btn>
                </div>
            </Card>

            <div className="agx-cards-grid">
                {ops.catalog.map((i) => (
                    <article key={i.id} className="agx-item">
                        <header>
                            <strong>{i.name}</strong>
                            <Chip tone={i.stock >= 0 && i.stock <= 1 ? 'coral' : 'plain'}>{i.category}</Chip>
                        </header>
                        <div className="agx-item-row">
                            <span>السعر</span>
                            <b>{money(i.price, core.currency)}</b>
                        </div>
                        <div className="agx-item-row">
                            <span>التكلفة</span>
                            <b>{money(i.cost, core.currency)}</b>
                        </div>
                        <div className="agx-item-row">
                            <span>الهامش</span>
                            <b>{i.price ? Math.round(((i.price - i.cost) / i.price) * 100) + '%' : '—'}</b>
                        </div>
                        <div className="agx-item-row">
                            <span>المخزون</span>
                            <b>{i.stock < 0 ? 'غير محدود' : i.stock}</b>
                        </div>
                        {i.stock >= 0 && (
                            <div className="agx-row-actions">
                                <Btn small onClick={() => bump(i.id, 1)}>
                                    +1
                                </Btn>
                                <Btn small onClick={() => bump(i.id, -1)}>
                                    −1
                                </Btn>
                            </div>
                        )}
                    </article>
                ))}
            </div>
        </Screen>
    );
}

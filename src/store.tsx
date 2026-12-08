import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type Stage = 'new' | 'review' | 'quote' | 'meeting' | 'closed';
export type OfferStatus = 'draft' | 'sent' | 'accepted' | 'rejected';
export type Msg = { id: string; from: 'client' | 'agent'; text: string; at: string };
export type Conv = {
    id: string;
    clientId: string;
    name: string;
    unread: number;
    aiOn: boolean;
    closed: boolean;
    messages: Msg[];
};
export type Client = { id: string; name: string; phone: string; city: string; since: string; note: string };
export type Lead = { id: string; name: string; stage: Stage; value: number; source: string; last: string; clientId?: string };
export type Offer = { id: string; clientId: string; itemId: string; qty: number; status: OfferStatus; at: string };
export type Item = { id: string; name: string; category: string; price: number; cost: number; stock: number };
export type Entry = { id: string; kind: 'in' | 'out'; label: string; amount: number; paid: boolean; due: string; category: string };
export type Appt = { id: string; name: string; day: string; time: string; status: 'booked' | 'free' | 'done' };
export type Campaign = { id: string; name: string; source: string; spend: number; leads: number; revenue: number };
export type Agent = { id: string; name: string; role: string; room: string; active: boolean; skills: string[]; hue: string };
export type Room = { id: string; name: string; x: number; y: number; w: number; h: number; hue: string };
export type Act = { id: string; at: string; who: string; what: string };
export type Company = {
    name: string;
    sector: string;
    services: string;
    audience: string;
    tone: string;
    hours: string;
    forbidden: string[];
    terms: string[];
    rules: string;
};
export type AiConf = { provider: string; model: string; key: string };

export type Core = { brand: string; currency: string; company: Company; agents: Agent[]; rooms: Room[]; ai: AiConf };
export type Crm = { clients: Client[]; leads: Lead[]; convs: Conv[] };
export type Ops = { offers: Offer[]; catalog: Item[]; appts: Appt[]; campaigns: Campaign[] };
export type Money = { entries: Entry[]; acts: Act[] };

export const uid = (p: string) => p + '-' + Math.random().toString(36).slice(2, 8);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const day = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return iso(d);
};

export const seedCore: Core = {
    brand: 'وكالتي',
    currency: 'ج.م',
    company: {
        name: 'وكالتي',
        sector: 'خدمات وتجارة',
        services: 'استشارات تشغيل، تجهيز معدات، ودعم فني للعملاء',
        audience: 'أصحاب المحلات والشركات الصغيرة اللي محتاجين تشغيل أسرع ودعم مستمر',
        tone: 'ودود ومباشر',
        hours: 'السبت للخميس، 10 ص إلى 6 م',
        forbidden: ['السياسة', 'الخصم بدون موافقة', 'وعود بمواعيد تسليم غير مؤكدة'],
        terms: ['أرخص سعر', 'مضمون 100%', 'تعال اشترِ'],
        rules: 'لا نعد بموعد تسليم قبل تأكيد المخزون.\nأي شكوى تتعلق بالدفع تتحول للمالية قبل الرد.\nلا نذكر أسعار منافسين بالاسم.',
    },
    agents: [
        { id: 'ag-1', name: 'نور', role: 'خدمة العملاء', room: 'reception', active: true, skills: ['رد واتساب', 'تصنيف الطلبات'], hue: '#4f6bff' },
        { id: 'ag-2', name: 'سيف', role: 'المبيعات', room: 'sales', active: true, skills: ['عروض سعر', 'متابعة العملاء'], hue: '#047857' },
        { id: 'ag-3', name: 'مها', role: 'التشغيل', room: 'ops', active: true, skills: ['متابعة الطلبات', 'المخزون'], hue: '#9a3412' },
        { id: 'ag-4', name: 'كريم', role: 'المالية', room: 'finance', active: true, skills: ['تحصيل', 'مراجعة مصروفات'], hue: '#4c1d95' },
        { id: 'ag-5', name: 'ليلى', role: 'الاستعلام', room: 'lab', active: false, skills: ['تحليل البيانات'], hue: '#854d0e' },
    ],
    rooms: [
        { id: 'reception', name: 'الاستقبال', x: 20, y: 20, w: 210, h: 130, hue: '#4f6bff' },
        { id: 'sales', name: 'المبيعات', x: 246, y: 20, w: 210, h: 130, hue: '#047857' },
        { id: 'ops', name: 'التشغيل', x: 20, y: 166, w: 210, h: 130, hue: '#9a3412' },
        { id: 'finance', name: 'المالية', x: 246, y: 166, w: 210, h: 130, hue: '#4c1d95' },
        { id: 'lab', name: 'المختبر', x: 20, y: 312, w: 436, h: 110, hue: '#854d0e' },
    ],
    ai: { provider: '', model: '', key: '' },
};

export const seedCrm: Crm = {
    clients: [
        { id: 'cl-1', name: 'مؤسسة النور', phone: '0100 111 2233', city: 'القاهرة', since: day(-90), note: 'عميل شهري' },
        { id: 'cl-2', name: 'محمد عبد الله', phone: '0111 222 3344', city: 'الجيزة', since: day(-45), note: 'مشترى مرتين' },
        { id: 'cl-3', name: 'سوبر ماركت الأمل', phone: '0122 333 4455', city: 'الإسكندرية', since: day(-20), note: 'مهتم بالدعم الفني' },
        { id: 'cl-4', name: 'هبة سمير', phone: '0100 444 5566', city: 'القاهرة', since: day(-6), note: 'طلب عرض سعر' },
    ],
    leads: [
        { id: 'ld-1', name: 'هبة سمير', stage: 'new', value: 6500, source: 'واتساب', last: day(0), clientId: 'cl-4' },
        { id: 'ld-2', name: 'سوبر ماركت الأمل', stage: 'review', value: 12000, source: 'فيسبوك', last: day(-1), clientId: 'cl-3' },
        { id: 'ld-3', name: 'محمد عبد الله', stage: 'quote', value: 4800, source: 'واتساب', last: day(-3), clientId: 'cl-2' },
        { id: 'ld-4', name: 'مؤسسة النور', stage: 'meeting', value: 22000, source: 'إحالة', last: day(-2), clientId: 'cl-1' },
        { id: 'ld-5', name: 'شركة دلتا', stage: 'closed', value: 9000, source: 'جوجل', last: day(-12) },
    ],
    convs: [
        {
            id: 'cv-1',
            clientId: 'cl-4',
            name: 'هبة سمير',
            unread: 2,
            aiOn: true,
            closed: false,
            messages: [
                { id: 'm1', from: 'client', text: 'السلام عليكم، عايزة أعرف سعر باقة الدعم الفني', at: day(0) + ' 10:12' },
                { id: 'm2', from: 'agent', text: 'وعليكم السلام هبة، أهلاً بيكي. الباقة الشهرية ٤٨٠٠ ج.م وتشمل زيارتين دعم ومتابعة على واتساب.', at: day(0) + ' 10:14' },
                { id: 'm3', from: 'client', text: 'وكم مدة العقد؟ وهل فيه خصم لو دفعت سنة', at: day(0) + ' 10:20' },
            ],
        },
        {
            id: 'cv-2',
            clientId: 'cl-3',
            name: 'سوبر ماركت الأمل',
            unread: 0,
            aiOn: true,
            closed: false,
            messages: [
                { id: 'm4', from: 'client', text: 'الجهاز عندنا وقف ومحتاجين صيانة بسرعة', at: day(-1) + ' 16:40' },
                { id: 'm5', from: 'agent', text: 'وصلتنا رسالتك، فريق التشغيل هيتواصل معاك خلال ساعة لتحديد ميعاد الزيارة.', at: day(-1) + ' 16:42' },
            ],
        },
        {
            id: 'cv-3',
            clientId: 'cl-2',
            name: 'محمد عبد الله',
            unread: 1,
            aiOn: false,
            closed: false,
            messages: [
                { id: 'm6', from: 'client', text: 'وصلت الفاتورة ودفعت، بس محتاج إيصال رسمي', at: day(-2) + ' 12:05' },
            ],
        },
    ],
};

export const seedOps: Ops = {
    catalog: [
        { id: 'it-1', name: 'باقة دعم فني شهري', category: 'خدمة', price: 4800, cost: 1900, stock: -1 },
        { id: 'it-2', name: 'زيارة صيانة', category: 'خدمة', price: 900, cost: 300, stock: -1 },
        { id: 'it-3', name: 'جهاز تبريد مقاس صغير', category: 'منتج', price: 14500, cost: 11000, stock: 3 },
        { id: 'it-4', name: 'قطع غيار - وحدة تحكم', category: 'مستلزم', price: 2200, cost: 1500, stock: 1 },
    ],
    offers: [
        { id: 'of-1', clientId: 'cl-2', itemId: 'it-1', qty: 1, status: 'sent', at: day(-3) },
        { id: 'of-2', clientId: 'cl-1', itemId: 'it-3', qty: 2, status: 'accepted', at: day(-9) },
        { id: 'of-3', clientId: 'cl-4', itemId: 'it-1', qty: 1, status: 'draft', at: day(0) },
    ],
    appts: [
        { id: 'ap-1', name: 'زيارة صيانة - الأمل', day: day(0), time: '11:00', status: 'booked' },
        { id: 'ap-2', name: 'اجتماع - مؤسسة النور', day: day(1), time: '13:00', status: 'booked' },
        { id: 'ap-3', name: '', day: day(1), time: '15:00', status: 'free' },
        { id: 'ap-4', name: '', day: day(2), time: '10:00', status: 'free' },
    ],
    campaigns: [
        { id: 'cm-1', name: 'حملة فيسبوك - الشتاء', source: 'فيسبوك', spend: 3500, leads: 14, revenue: 12000 },
        { id: 'cm-2', name: 'رسائل واتساب', source: 'واتساب', spend: 0, leads: 9, revenue: 4800 },
    ],
};

export const seedMoney: Money = {
    entries: [
        { id: 'en-1', kind: 'in', label: 'دفعة مقدمة - مؤسسة النور', amount: 14000, paid: true, due: day(-8), category: 'مبيعات' },
        { id: 'en-2', kind: 'in', label: 'فاتورة باقة دعم - محمد عبد الله', amount: 4800, paid: false, due: day(-2), category: 'مبيعات' },
        { id: 'en-3', kind: 'in', label: 'زيارة صيانة - الأمل', amount: 900, paid: false, due: day(3), category: 'مبيعات' },
        { id: 'en-4', kind: 'out', label: 'إعلانات فيسبوك', amount: 3500, paid: true, due: day(-5), category: 'تسويق' },
        { id: 'en-5', kind: 'out', label: 'شراء قطع غيار', amount: 1500, paid: true, due: day(-4), category: 'مشتريات' },
    ],
    acts: [
        { id: 'ac-1', at: day(0) + ' 10:14', who: 'نور', what: 'ردّت على محادثة هبة سمير' },
        { id: 'ac-2', at: day(-1) + ' 16:42', who: 'مها', what: 'فتحت طلب صيانة لسوبر ماركت الأمل' },
        { id: 'ac-3', at: day(-1) + ' 09:05', who: 'سيف', what: 'أنشأ عرض سعر لمحمد عبد الله' },
    ],
};

type Store = {
    core: Core;
    crm: Crm;
    ops: Ops;
    money: Money;
    ready: boolean;
    note: string;
    setCore: (next: Core) => void;
    setCrm: (next: Crm) => void;
    setOps: (next: Ops) => void;
    setMoney: (next: Money) => void;
    log: (who: string, what: string) => void;
    reset: () => void;
};

type Doc = { core: Core; crm: Crm; ops: Ops; money: Money };

const Ctx = createContext<Store | null>(null);

export function AgencyProvider({ children }: { children: React.ReactNode }) {
    const [doc, setDoc] = useState<Doc | null>(null);
    const [note, setNote] = useState('بنحمّل البيانات…');
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latest = useRef<Doc | null>(null);

    useEffect(() => {
        let alive = true;
        fetch('/api/state', { credentials: 'include' })
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error('state'))))
            .then((d: Doc) => {
                if (!alive) return;
                const merged: Doc = d
                    ? {
                          core: { ...seedCore, ...d.core },
                          crm: { ...seedCrm, ...d.crm },
                          ops: { ...seedOps, ...d.ops },
                          money: { ...seedMoney, ...d.money },
                      }
                    : d;
                setDoc(merged);
                latest.current = merged;
                setNote('محفوظ على السيرفر');
            })
            .catch(() => alive && setNote('تعذّر تحميل البيانات'));
        return () => {
            alive = false;
        };
    }, []);

    const flush = (next: Doc) => {
        setNote('بيتحفظ…');
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            fetch('/api/state', {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(next),
            })
                .then((r) => setNote(r.ok ? 'محفوظ على السيرفر' : 'فشل الحفظ'))
                .catch(() => setNote('فشل الحفظ'));
        }, 400);
    };

    const write = (next: Doc) => {
        latest.current = next;
        setDoc(next);
        flush(next);
    };

    const value = useMemo<Store>(() => {
        const d = doc || { core: seedCore, crm: seedCrm, ops: seedOps, money: seedMoney };
        return {
            core: d.core,
            crm: d.crm,
            ops: d.ops,
            money: d.money,
            ready: Boolean(doc),
            note,
            setCore: (core) => write({ ...(latest.current || d), core }),
            setCrm: (crm) => write({ ...(latest.current || d), crm }),
            setOps: (ops) => write({ ...(latest.current || d), ops }),
            setMoney: (money) => write({ ...(latest.current || d), money }),
            log: (who, what) => {
                const at = new Date().toISOString().slice(0, 16).replace('T', ' ');
                const cur = latest.current || d;
                write({ ...cur, money: { ...cur.money, acts: [{ id: uid('ac'), at, who, what }, ...cur.money.acts].slice(0, 60) } });
            },
            reset: () => write({ core: seedCore, crm: seedCrm, ops: seedOps, money: seedMoney }),
        };
    }, [doc, note]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAgency(): Store {
    const store = useContext(Ctx);
    if (!store) throw new Error('AgencyProvider missing');
    return store;
}

export async function aiDraft(conv: Conv, company: Company, currency: string): Promise<{ text: string; engine: string }> {
    const r = await fetch('/api/ai/draft', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conv, company, currency }),
    });
    if (!r.ok) throw new Error('ai');
    return r.json();
}

export const money = (n: number, currency: string) =>
    new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 0 }).format(Math.round(n)) + '\u00A0' + currency;

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const shortDate = (s: string) => {
    if (!s) return '';
    const d = new Date(s.length <= 10 ? s + 'T00:00:00' : s.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return s;
    return d.getDate() + ' ' + AR_MONTHS[d.getMonth()];
};

export const longToday = () => {
    const d = new Date();
    return AR_DAYS[d.getDay()] + '، ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()];
};

export const stageLabel: Record<Stage, string> = {
    new: 'جديد',
    review: 'قيد المراجعة',
    quote: 'عرض سعر',
    meeting: 'اجتماع',
    closed: 'مغلق',
};

export const offerLabel: Record<OfferStatus, string> = {
    draft: 'مسودة',
    sent: 'مرسلة',
    accepted: 'مقبولة',
    rejected: 'مرفوضة',
};

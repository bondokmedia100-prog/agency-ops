import type { Company, Conv, Item } from './store';

export type Read = {
    intent: 'price' | 'complaint' | 'order' | 'info' | 'other';
    urgency: 'high' | 'normal';
    next: string;
    rule: string;
    sentiment: 'calm' | 'upset' | 'positive';
};

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

export function read(text: string, company: Company): Read {
    const t = text || '';
    let intent: Read['intent'] = 'other';
    if (has(t, ['سعر', 'كام', 'بكام', 'تكلفة', 'خصم', 'عرض سعر'])) intent = 'price';
    if (has(t, ['مشكلة', 'وقف', 'عطل', 'شكوى', 'متأخر', 'زعلان', 'باظ'])) intent = 'complaint';
    if (has(t, ['عايز', 'أطلب', 'اطلب', 'احجز', 'محتاج'])) intent = intent === 'other' ? 'order' : intent;
    if (has(t, ['امتى', 'مدة', 'ازاي', 'إزاي', 'تفاصيل', 'يعني إيه'])) intent = intent === 'other' ? 'info' : intent;

    const urgency: Read['urgency'] = intent === 'complaint' ? 'high' : 'normal';
    const sentiment: Read['sentiment'] = intent === 'complaint' ? 'upset' : intent === 'price' ? 'positive' : 'calm';

    const nextByIntent: Record<Read['intent'], string> = {
        price: 'ابعت عرض سعر بالمبلغ ومدة العقد، واذكر إن الأسعار قابلة للتأكيد قبل التنفيذ.',
        complaint: 'حوّل الطلب للتشغيل فوراً، وبلّغ العميل بميعاد التواصل قبل أي وعد إصلاح.',
        order: 'أكد الطلب والمخزون قبل تحديد موعد التسليم.',
        info: 'جاوب على السؤال من ملف الشركة، ولو المعلومة مش موجودة قول إنك هتتأكد.',
        other: 'اسأل سؤال توضيحي واحد قبل أي التزام.',
    };

    const toneRule =
        company.tone.includes('مباشر')
            ? 'النبرة: مباشرة وبدون مقدمات طويلة.'
            : 'النبرة: ' + (company.tone || 'ودود') + '.';
    const hours = company.hours ? 'ساعات العمل: ' + company.hours + '.' : '';

    return { intent, urgency, next: nextByIntent[intent], rule: [toneRule, hours].filter(Boolean).join(' '), sentiment };
}

export type Draft = { text: string; flags: string[]; used: string[] };

export function draft(conv: Conv, company: Company, catalog: Item[], currency: string): Draft {
    const lastClient = [...conv.messages].reverse().find((m) => m.from === 'client');
    const r = read(lastClient?.text || '', company);
    const firstName = conv.name.split(' ')[0];
    const service = catalog.find((i) => i.category === 'خدمة') || catalog[0];
    const price = service ? service.price : 0;
    const money = new Intl.NumberFormat('ar-EG-u-nu-latn').format(price) + ' ' + currency;

    const lines: string[] = [];
    if (r.intent === 'price') {
        lines.push('أهلاً ' + firstName + '، سعر ' + (service ? service.name : 'الخدمة') + ' ' + money + '.');
        lines.push('العرض ساري لحد آخر الشهر، والسعر بيتثبت بعد تأكيد الطلب.');
    } else if (r.intent === 'complaint') {
        lines.push('أهلاً ' + firstName + '، وصلتنا المشكلة وسجلناها بترتيب أولوية عالي.');
        lines.push('فريق التشغيل هيتواصل معاك خلال ساعة في مواعيد العمل (' + (company.hours || 'ساعات العمل الرسمية') + ').');
    } else if (r.intent === 'order') {
        lines.push('أهلاً ' + firstName + '، نقدر ننفذ الطلب. هنأكد المتاح في المخزون الأول وبعدها نبعتلك الميعاد.');
    } else if (r.intent === 'info') {
        lines.push('أهلاً ' + firstName + '، ' + (company.services || 'خدماتنا') + '.');
        lines.push('لو حابب تفاصيل أكتر عن حاجة محددة قولي وأنا أوضح.');
    } else {
        lines.push('أهلاً ' + firstName + '، تحت أمرك. ممكن توضحلي المطلوب بالتفصيل؟');
    }
    lines.push('— ' + (company.name || 'فريقنا'));

    const text = lines.join('\n');
    return { text, flags: guard(text, company), used: [r.next, r.rule] };
}

export function guard(text: string, company: Company): string[] {
    const flags: string[] = [];
    company.forbidden.forEach((topic) => {
        if (topic && text.includes(topic)) flags.push('موضوع محظور: ' + topic);
    });
    company.terms.forEach((term) => {
        if (term && text.includes(term)) flags.push('مصطلح ممنوع: ' + term);
    });
    if (company.rules.split('\n').some((line) => line.trim() && text.includes(line.trim()))) {
        flags.push('النص بيحتوي على قاعدة داخلية مكتوبة حرفياً');
    }
    return flags;
}

export function score(text: string, company: Company): { flags: string[]; ok: boolean } {
    const flags = guard(text, company);
    return { flags, ok: flags.length === 0 };
}

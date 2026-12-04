export interface CrisisHotlineEntry {
  country: string;
  service: string;
  number: string;
}

export const ARAB_CRISIS_HOTLINES: CrisisHotlineEntry[] = [
  {
    country: 'مصر',
    service: 'الأمانة العامة للصحة النفسية',
    number: '16328',
  },
  {
    country: 'مصر (الطفل والأسرة)',
    service: 'خط نجدة الطفل',
    number: '16000',
  },
  {
    country: 'السعودية',
    service: 'مركز اتصال الصحة النفسية (920033360)',
    number: '920033360',
  },
  {
    country: 'الإمارات',
    service: 'خط الدعم النفسي الوطني',
    number: '8004673',
  },
  {
    country: 'الأردن',
    service: 'الطوارئ والإسعاف الموحد',
    number: '911',
  },
  {
    country: 'الكويت',
    service: 'خط المساندة النفسية / الطوارئ',
    number: '112',
  },
];

export function toDialHref(rawNumber: string): string {
  const cleaned = rawNumber.replace(/[^+\d]/g, '');
  return `tel:${cleaned || '16328'}`;
}

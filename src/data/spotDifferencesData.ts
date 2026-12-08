export interface SpotDifferenceItem {
  id: string;
  label: string;
  cx: number;
  cy: number;
  radius: number;
}

export interface SpotSceneMeta {
  id: 'reading_room' | 'morning_garden' | 'sunset_cove' | 'night_observatory';
  title: string;
  subtitle: string;
  differences: SpotDifferenceItem[];
}

export const SPOT_DIFFERENCE_SCENES: SpotSceneMeta[] = [
  {
    id: 'reading_room',
    title: 'غرفة القراءة الدافئة',
    subtitle: '6 اختلافات بين اللوحتين في تفاصيل الغرفة والنافذة',
    differences: [
      { id: 'clock', label: 'عقارب الساعة', cx: 200, cy: 52, radius: 28 },
      { id: 'window_moon', label: 'القمر في النافذة', cx: 78, cy: 82, radius: 30 },
      { id: 'lamp', label: 'لون المصباح', cx: 325, cy: 112, radius: 30 },
      { id: 'books', label: 'ترتيب الكتب', cx: 200, cy: 114, radius: 30 },
      { id: 'mug', label: 'بخار كوب القهوة', cx: 132, cy: 184, radius: 26 },
      { id: 'rug', label: 'نقشة السجادة', cx: 205, cy: 244, radius: 32 },
    ],
  },
  {
    id: 'morning_garden',
    title: 'حديقة الصباح المشرقة',
    subtitle: '6 اختلافات بين الطبيعة والأزهار والطيور',
    differences: [
      { id: 'sun', label: 'أشعة الشمس', cx: 335, cy: 54, radius: 30 },
      { id: 'birds', label: 'عدد الطيور', cx: 162, cy: 54, radius: 30 },
      { id: 'cloud', label: 'السحابة اليسرى', cx: 74, cy: 58, radius: 30 },
      { id: 'flowers', label: 'أزهار الحديقة', cx: 82, cy: 215, radius: 32 },
      { id: 'bench_guest', label: 'ضيف المقعد الخشبي', cx: 218, cy: 174, radius: 28 },
      { id: 'tree_apples', label: 'ثمار الشجرة', cx: 322, cy: 146, radius: 32 },
    ],
  },
  {
    id: 'sunset_cove',
    title: 'شاطئ المنارة والغروب',
    subtitle: '6 اختلافات بين القارب والمنارة وأمواج البحر',
    differences: [
      { id: 'lighthouse', label: 'ضوء المنارة', cx: 82, cy: 84, radius: 32 },
      { id: 'sun_set', label: 'ارتفاع قرص الشمس', cx: 196, cy: 126, radius: 30 },
      { id: 'boat', label: 'علم ونافذة القارب', cx: 256, cy: 160, radius: 32 },
      { id: 'palm', label: 'جوز الهند على النخلة', cx: 342, cy: 124, radius: 32 },
      { id: 'wave_fin', label: 'الموجة الوسطى', cx: 175, cy: 190, radius: 28 },
      { id: 'shells', label: 'الأصداف على الشاطئ', cx: 164, cy: 242, radius: 32 },
    ],
  },
  {
    id: 'night_observatory',
    title: 'مرصد النجوم الليلي',
    subtitle: '6 اختلافات بين السماء والتلسكوب والتل الهادي',
    differences: [
      { id: 'planet', label: 'حلقات الكوكب', cx: 315, cy: 62, radius: 30 },
      { id: 'stars', label: 'الشهاب والنجوم', cx: 112, cy: 58, radius: 32 },
      { id: 'telescope', label: 'اتجاه التلسكوب', cx: 195, cy: 158, radius: 32 },
      { id: 'pine', label: 'قمة شجرة الصنوبر', cx: 62, cy: 192, radius: 30 },
      { id: 'lantern', label: 'إضاءة الفانوس', cx: 286, cy: 214, radius: 28 },
      { id: 'owl', label: 'البومة على الغصن', cx: 346, cy: 164, radius: 28 },
    ],
  },
];

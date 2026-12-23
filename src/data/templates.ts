import { Language } from '../types/graph';

export const TEMPLATE_IDS = ['student', 'startup', 'personal'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

// Templates are written as Markdown so they read like a list and are easy to contribute.
export const TEMPLATES: Record<TemplateId, Record<Language, string>> = {
  student: {
    tr: `# Öğrenci
## Dersler
- [ ] Ders programını çıkar
- [ ] Vize tarihlerini ekle
## Ödevler
- [ ] İlk ödev
## Kariyer
- [ ] CV güncelle
- [ ] Staj ilanlarını tara`,
    en: `# Student
## Courses
- [ ] Set up the timetable
- [ ] Add exam dates
## Assignments
- [ ] First assignment
## Career
- [ ] Update CV
- [ ] Browse internships`,
  },
  startup: {
    tr: `# Girişim
## Ürün
- [ ] Sorunu tek cümleyle yaz
- [ ] İlk çalışan sürüm
## Kullanıcılar
- [ ] 5 kişiyle görüş
## Büyüme
- [ ] Tanıtım sayfası`,
    en: `# Startup
## Product
- [ ] Write the problem in one sentence
- [ ] First working version
## Users
- [ ] Talk to 5 people
## Growth
- [ ] Landing page`,
  },
  personal: {
    tr: `# Kişisel
## Sağlık
- [ ] Spor günlerini belirle
## Ev
- [ ] Faturaları ödemeyi hatırla
## Hedefler
- [ ] Bu ayın tek hedefi`,
    en: `# Personal
## Health
- [ ] Pick workout days
## Home
- [ ] Remember the bills
## Goals
- [ ] One goal for this month`,
  },
};

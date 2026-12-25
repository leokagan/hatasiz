import { istanbulGunu } from './kurallar.js';

export function icsUret(an = new Date()) {
  const damga = an.toISOString().replace(/[-:]|\.\d+/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hatasiz//Gunluk hatirlatma//TR', 'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE', 'TZID:Europe/Istanbul', 'BEGIN:STANDARD', 'DTSTART:20160907T000000',
    'TZOFFSETFROM:+0300', 'TZOFFSETTO:+0300', 'TZNAME:+03', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', 'UID:gunluk-hatirlatma@hatasiz', `DTSTAMP:${damga}`,
    `DTSTART;TZID=Europe/Istanbul:${istanbulGunu(an).replaceAll('-', '')}T130000`, 'DURATION:PT15M',
    'RRULE:FREQ=DAILY;UNTIL=20270619T100000Z', 'SUMMARY:Bugün çözmezsen ÜNİVERSİTEYİ unut', 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Bugün çözmezsen ÜNİVERSİTEYİ unut', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

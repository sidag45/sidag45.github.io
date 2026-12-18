import type { EventPost, Group } from "./types";

/* Event times in the data are Eastern local times; export them as local times in America/New_York. */
const toCalStamp = (iso: string) => iso.replace(/[-:]/g, "").slice(0, 15);

export function googleCalendarUrl(post: EventPost, group: Group): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: post.title,
    dates: `${toCalStamp(post.eventStart)}/${toCalStamp(post.eventEnd)}`,
    details: `${post.body}\n\nPosted by ${group.name} on TerpFeed.`,
    location: post.location,
    ctz: "America/New_York",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** An .ics file for Outlook, Apple Calendar and others. */
export function icsFile(post: EventPost, group: Group): { filename: string; text: string } {
  const esc = (s: string) => s.replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TerpFeed//EN",
    "BEGIN:VEVENT",
    `UID:${post.id}@terpfeed`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=America/New_York:${toCalStamp(post.eventStart)}`,
    `DTEND;TZID=America/New_York:${toCalStamp(post.eventEnd)}`,
    `SUMMARY:${esc(post.title)}`,
    `DESCRIPTION:${esc(`${post.body} (${group.name})`)}`,
    `LOCATION:${esc(post.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return { filename: `${post.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics`, text };
}

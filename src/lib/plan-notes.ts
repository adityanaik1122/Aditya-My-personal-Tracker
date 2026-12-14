// Helpers for study-plan routines whose notes hold a dated list, one line per day or week,
// e.g. "15 Dec essentials + components" followed by "16 data binding". Pure: no React.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
const LINE = /^(?:week of\s+)?(\d{1,2})\b\s*(.*)$/i
const MONTH = /^([a-z]{3})[a-z]*\b\s*(?:\([^)]*\))?\s*:?\s*(.*)$/i

export interface PlanNotes {
  /** The line for this date, without its date prefix. */
  today: string
  /** Lines that carry no date (general notes). */
  general: string[]
}

function dated(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

/** Finds the plan line for `date` (YYYY-MM-DD). Day-only lines inherit the last month named.
 *  Uses the exact date, or else the latest earlier line within 6 days (weekly milestones). */
export function planForDate(notes: string, date: string): PlanNotes | null {
  const [y, m] = date.split("-").map(Number)
  let month = -1
  const entries: Array<{ on: string; text: string }> = []
  const general: string[] = []
  for (const raw of notes.split("\n")) {
    const line = raw.trim()
    const match = line.match(LINE)
    const rest = match?.[2] ?? ""
    const monthMatch = rest.match(MONTH)
    const named = monthMatch ? MONTHS.indexOf(monthMatch[1].toLowerCase()) : -1
    const text = (named >= 0 ? monthMatch![2] : rest.replace(/^(?:\([^)]*\))?\s*:?\s*/, "")).trim()
    if (match && (named >= 0 || month >= 0)) {
      if (named >= 0) month = named
      const day = Number(match[1])
      if (day < 1 || day > 31) { general.push(line); continue }
      // A December line seen in January belongs to the previous year, and vice versa.
      let year = y
      if (month - (m - 1) > 6) year -= 1
      else if (m - 1 - month > 6) year += 1
      entries.push({ on: dated(year, month, day), text: text || line })
    } else if (line) general.push(line)
  }
  if (entries.length < 2) return null
  const exact = entries.find((e) => e.on === date)
  const earlier = entries.filter((e) => e.on < date).sort((a, b) => (a.on < b.on ? 1 : -1))[0]
  const days = earlier ? (Date.parse(date) - Date.parse(earlier.on)) / 864e5 : Infinity
  const pick = exact ?? (days <= 6 ? earlier : undefined)
  return pick ? { today: pick.text, general } : { today: "", general }
}

/** Colour-coded subjects, matching study-plan-v3.html. One colour per subject helps the eye
 *  find what kind of work a card is before reading it. */
export interface Subject { label: string; color: string; soft: string }
const SUBJECTS: Array<[RegExp, Subject]> = [
  [/angular/i, { label: "Angular", color: "#dc2626", soft: "#fef2f2" }],
  [/practice|retake/i, { label: "Practice", color: "#7c3aed", soft: "#f5f3ff" }],
  [/davinci|colour|color|grade|grading|fusion|fairlight|audio|motion graphic|kinetic|titles|showreel|reel|\bedit/i, { label: "Editing", color: "#db2777", soft: "#fdf2f8" }],
  [/marketing|ads|meta|google ads|roas|cpm|seo|report/i, { label: "Marketing", color: "#059669", soft: "#ecfdf5" }],
  [/java|sql|spring|jdbc|hibernate|aws|it support|interview|project/i, { label: "Java / IT", color: "#2563eb", soft: "#eff6ff" }],
  [/outreach|client|motioncraft|ayurexim|application/i, { label: "Income", color: "#c2410c", soft: "#fff7ed" }],
  [/leyaa|dsa/i, { label: "DSA", color: "#0891b2", soft: "#ecfeff" }],
  [/review/i, { label: "Review", color: "#b45309", soft: "#fffbeb" }],
  [/meditation|chanting|sadhna|gym|yoga|health/i, { label: "Health", color: "#0d9488", soft: "#f0fdfa" }],
]

/** Picks a subject from the routine title, or from today's plan line when the title
 *  covers two subjects (e.g. "Marketing or editing lesson"). */
export function subjectOf(title: string, todayLine = ""): Subject | null {
  const mixed = /marketing or editing/i.test(title)
  const text = mixed ? todayLine : title
  for (const [pattern, subject] of SUBJECTS) if (pattern.test(text)) return subject
  if (mixed) return SUBJECTS.find(([, s]) => s.label === "Marketing")![1]
  return null
}

/** Order of subject groups on Today: the mentor lectures (Java / IT) come first. */
export const SUBJECT_ORDER = ["Java / IT", "Angular", "Practice", "Editing", "Marketing", "DSA", "Income", "Review", "Health"]
const OTHER: Subject = { label: "Other", color: "#71717a", soft: "#f4f4f5" }

/** Groups routine rows by subject, in SUBJECT_ORDER, with priority tasks first in each group. */
export function groupBySubject<T extends { date: string; task: { title: string; notes: string; priority: string } }>(rows: T[]) {
  const groups = new Map<string, { subject: Subject; rows: T[] }>()
  for (const row of rows) {
    const subject = subjectOf(row.task.title, planForDate(row.task.notes, row.date)?.today) ?? OTHER
    const group = groups.get(subject.label) ?? { subject, rows: [] }
    group.rows.push(row)
    groups.set(subject.label, group)
  }
  const rank = (label: string) => { const i = SUBJECT_ORDER.indexOf(label); return i < 0 ? SUBJECT_ORDER.length : i }
  return [...groups.values()]
    .sort((a, b) => rank(a.subject.label) - rank(b.subject.label))
    .map((g) => ({ ...g, rows: [...g.rows].sort((a, b) => Number(b.task.priority === "high") - Number(a.task.priority === "high")) }))
}

/** One-off tasks still open a week after they were added move to a folded backlog. */
export const BACKLOG_AFTER_DAYS = 7
export function isBacklog(row: { status: string; scheduledDate: string; task: { recurrence: string } }, date: string) {
  if (row.task.recurrence !== "once" || row.status !== "pending") return false
  return (Date.parse(date) - Date.parse(row.scheduledDate)) / 864e5 > BACKLOG_AFTER_DAYS
}

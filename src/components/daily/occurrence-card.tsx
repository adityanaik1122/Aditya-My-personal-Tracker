"use client"
import { useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Clock3 } from "lucide-react"
import { addDays, type Occurrence } from "@/lib/daily-model"
import { Badge, Label, cadenceOf, field, button, primary, type Save } from "./daily-ui"
import { planForDate, subjectOf } from "@/lib/plan-notes"
export default function OccurrenceCard({
  row,
  today,
  busy,
  save,
}: {
  row: Occurrence
  today: string
  busy: boolean
  save: Save
}) {
  const [moving, setMoving] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const [target, setTarget] = useState(addDays(today, 1))
  // Study-plan days link to a search for exactly that day's topic, not the whole course.
  const plan = row.task.notes ? planForDate(row.task.notes, row.date) : null
  const topicSearch = plan?.today
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(`${plan.today.replace(/\+/g, " ")} tutorial`)}`
    : ""
  const url =
    topicSearch || row.task.url || (row.task.courseId ? `/courses/${row.task.courseId}` : "")
  const cadence = cadenceOf(row.task)
  const oneOff = row.task.recurrence === "once"
  // Study-plan notes list every day; show only this date's line, colour-coded by subject.
  const subject = subjectOf(row.task.title, plan?.today)
  return (
    <article
      className={`rounded-2xl border bg-white p-4 sm:p-5 ${row.status === "completed" ? "border-emerald-200 bg-emerald-50/30!" : subject ? "border-l-[6px] border-zinc-200/80" : oneOff ? "border-l-4 border-l-amber-300 border-zinc-200/80" : "border-l-4 border-l-sky-300 border-zinc-200/80"}`}
      style={subject && row.status !== "completed" ? { borderLeftColor: subject.color } : undefined}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            aria-label={`Complete ${row.task.title}`}
            checked={row.status === "completed"}
            disabled={busy}
            onChange={async () => {
              const completing = row.status !== "completed"
              const saved = await save({
                action: "occurrence",
                id: row.id,
                status: completing ? "completed" : "pending",
              })
              if (saved && completing) {
                setCelebrating(true)
                window.setTimeout(() => setCelebrating(false), 900)
              }
            }}
            className="size-6 accent-emerald-800"
          />
        </label>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {subject && (
              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white"
                style={{ background: subject.color }}
              >
                {subject.label}
              </span>
            )}
            <h3
              className={`pt-1 font-medium ${row.status === "completed" ? "text-zinc-500 line-through" : ""}`}
            >
              {row.task.title}
            </h3>
            <Badge tone={cadence.kindTone}>{cadence.kind}</Badge>
            <Badge tone={cadence.tone} title={cadence.note || undefined}>
              {cadence.label}
            </Badge>
            {row.task.priority === "high" && (
              <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-800">
                Priority
              </span>
            )}
          </div>
          {cadence.perWeek === 1 && (
            <p className="mt-2 inline-flex rounded-lg bg-violet-50 px-2 py-1 text-xs font-medium text-violet-900 ring-1 ring-violet-200">
              {cadence.note}
            </p>
          )}
          {plan ? (
            <>
              <p
                className="mt-2 rounded-xl px-3 py-2 text-[15px] font-semibold leading-6"
                style={{ background: subject?.soft ?? "#f4f4f5", color: subject?.color ?? "#3f3f46" }}
              >
                {plan.today ? `Today: ${plan.today}` : "Nothing from this plan today."}
              </p>
              <details className="mt-1 text-sm text-zinc-500">
                <summary className="cursor-pointer py-1 text-xs">Full plan</summary>
                <p className="whitespace-pre-wrap break-words leading-6">{row.task.notes}</p>
              </details>
            </>
          ) : row.task.notes && (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-500">
              {row.task.notes}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Clock3 size={12} />
              {row.task.minutes} min
            </span>
            <span>
              {row.task.courseId ? "Course study" : row.task.category}
            </span>
            <span
              className={row.status === "completed" ? "text-emerald-800" : ""}
            >
              {row.status === "pending"
                ? row.task.recurrence === "once" ? "Anytime" : "Scheduled"
                : row.status === "skipped"
                  ? "Intentionally skipped"
                  : "Completed"}
            </span>
            {row.task.recurrence !== "once" && row.scheduledDate !== row.date && (
              <span>Moved from {row.scheduledDate}</span>
            )}
          </div>
        </div>
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} shrink-0 px-3!`}
            aria-label={`Open ${row.task.title}`}
          >
            Open
            <ArrowUpRight size={15} />
          </a>
        )}
      </div>
      {celebrating && (
        <div className="pointer-events-none relative ml-14 mt-1 h-4" aria-live="polite">
          <span className="completion-pop text-xs font-semibold text-emerald-600">Nice work!</span>
          <span className="completion-burst" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
        </div>
      )}
      <div className="ml-14 mt-2 flex flex-wrap gap-1 sm:ml-15">
        {!url && (
          <Link
            className="py-2 text-xs text-emerald-800 underline"
            href="/tasks"
          >
            Add a link in Routines
          </Link>
        )}
        {row.status !== "completed" && (
          <button
            disabled={busy}
            className="min-h-11 px-3 text-xs text-zinc-500 underline-offset-4 hover:underline"
            onClick={() =>
              save({
                action: "occurrence",
                id: row.id,
                status: row.status === "skipped" ? "pending" : "skipped",
              })
            }
          >
            {row.status === "skipped" ? "Undo skip" : "Skip this occurrence"}
          </button>
        )}
        {row.status === "pending" && row.task.recurrence !== "once" && (
          <button
            className="min-h-11 px-3 text-xs text-zinc-500 hover:underline"
            disabled={busy}
            onClick={() => setMoving(!moving)}
          >
            Reschedule
          </button>
        )}
      </div>
      {moving && (
        <form
          className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-zinc-50 p-3"
          onSubmit={async (e) => {
            e.preventDefault()
            if (
              await save({
                action: "occurrence",
                id: row.id,
                status: "reschedule",
                to: target,
              })
            )
              setMoving(false)
          }}
        >
          <Label name="Move only this occurrence">
            <input
              className={field}
              required
              type="date"
              min={today}
              max={addDays(today, 366)}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Label>
          <button disabled={busy} className={primary}>
            Move task
          </button>
        </form>
      )}
      {row.history.length > 0 && (
        <details className="ml-14 mt-2 text-xs text-zinc-500">
          <summary className="cursor-pointer py-2">History</summary>
          <ul className="space-y-2">
            {row.history.map((h, i) => (
              <li key={i}>
                {h.at.slice(0, 16).replace("T", " ")} UTC · {h.action}
                {h.to ? `: ${h.from} → ${h.to}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  )
}

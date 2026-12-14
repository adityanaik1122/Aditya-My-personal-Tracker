import test from "node:test"
import assert from "node:assert/strict"
import { planForDate, subjectOf } from "../src/lib/plan-notes"

const angular = "14 Dec (today): course intro + setup\nMaximilian, core sections only.\n15 Dec essentials + components\n16 data binding, [(ngModel)]\n17 directives + pipes\n30 deployment"
const weekly = "Week of 4 Jan: Client Hub backend\n11 Jan: JWT roles\n18 Jan: Angular app\n1 Feb: Motioncraft site\nAlso: finish n8n course."

test("picks only the plan line for the given day", () => {
  assert.equal(planForDate(angular, "2026-12-14")?.today, "course intro + setup")
  assert.equal(planForDate(angular, "2026-12-16")?.today, "data binding, [(ngModel)]")
  assert.deepEqual(planForDate(angular, "2026-12-16")?.general, ["Maximilian, core sections only."])
})

test("weekly milestones carry through the week", () => {
  assert.equal(planForDate(weekly, "2027-01-13")?.today, "JWT roles")
  assert.equal(planForDate(weekly, "2027-01-04")?.today, "Client Hub backend")
})

test("plain notes are left alone", () => {
  assert.equal(planForDate("Deploy-focused only. Set a billing alert first.", "2027-01-25"), null)
})

test("subjects follow the study plan colours", () => {
  assert.equal(subjectOf("Angular course: today’s section (v3)")?.label, "Angular")
  assert.equal(subjectOf("Java/SQL gap + build task (v3)")?.label, "Java / IT")
  assert.equal(subjectOf("Editing practice: today’s edit (v3)")?.label, "Practice")
  assert.equal(subjectOf("Marketing or editing lesson (v3)", "DaVinci colour grading process")?.label, "Editing")
  assert.equal(subjectOf("Marketing or editing lesson (v3)", "Google Ads basics + match types")?.label, "Marketing")
  assert.equal(subjectOf("Client outreach: 5 personalised messages")?.label, "Income")
  assert.equal(subjectOf("MotionCraft")?.label, "Income")
  assert.equal(subjectOf("Leyaa.ai: 1 DSA problem")?.label, "DSA")
  assert.equal(subjectOf("Interview prep + 10 job applications (v3)")?.label, "Java / IT")
  assert.equal(subjectOf("Check Email 817"), null)
})

import { groupBySubject, isBacklog } from "../src/lib/plan-notes"

test("Today groups routines by subject with Java / IT first", () => {
  const row = (title: string, priority = "normal") => ({ date: "2026-12-15", task: { title, notes: "", priority } })
  const groups = groupBySubject([row("Client outreach: 5 personalised messages"), row("Angular course: today’s section (v3)"), row("Java Online Classes"), row("Mentor batch: 3 lectures (Java full stack)", "high"), row("Check Email 817")])
  assert.deepEqual(groups.map((g) => g.subject.label), ["Java / IT", "Angular", "Income", "Other"])
  assert.equal(groups[0].rows[0].task.title, "Mentor batch: 3 lectures (Java full stack)")
})

test("one-off tasks open more than a week fold into the backlog", () => {
  const once = (scheduledDate: string, status = "pending") => ({ status, scheduledDate, task: { recurrence: "once" } })
  assert.equal(isBacklog(once("2026-10-01"), "2026-12-15"), true)
  assert.equal(isBacklog(once("2026-12-12"), "2026-12-15"), false)
  assert.equal(isBacklog(once("2026-10-01", "completed"), "2026-12-15"), false)
  assert.equal(isBacklog({ status: "pending", scheduledDate: "2026-10-01", task: { recurrence: "daily" } }, "2026-12-15"), false)
})

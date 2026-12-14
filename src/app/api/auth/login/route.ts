import { NextResponse } from "next/server"

import {
  createSessionToken,
  isValidPassword,
  isValidUsername,
  sessionCookieName,
  sessionMaxAge,
} from "@/lib/auth"
import { updateStore } from "@/lib/store"

// Wrong-password limit, stored with the data so it holds across server instances.
const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000
const recentFailures = (value: unknown, now: number) =>
  (Array.isArray(value) ? value : []).filter((t): t is number => typeof t === "number" && now - t < WINDOW_MS)

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const username = typeof body?.username === "string" ? body.username : ""
  const password = typeof body?.password === "string" ? body.password : ""

  const now = Date.now()
  const valid = isValidUsername(username) && isValidPassword(password)
  const blocked = await updateStore((store) => {
    const failures = recentFailures(store.loginFailures, now)
    if (failures.length >= MAX_FAILURES) return true
    store.loginFailures = valid ? [] : [...failures, now]
    return false
  })
  if (blocked) {
    return NextResponse.json({ error: "Too many wrong attempts. Try again in 15 minutes." }, { status: 429 })
  }
  if (!valid) {
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 })
  }

  const response = NextResponse.json({ success: true })
  response.cookies.set(sessionCookieName, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge,
  })
  return response
}

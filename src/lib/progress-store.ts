import "server-only"

import { connection } from "next/server"
import { readStore, updateStore, type LessonProgress } from "./store"
import { requireSession } from "./session"

import type { Course } from "@/data/courses"

export interface ProgressStore {
  lessons: Record<string, LessonProgress>
  favorites: string[]
}

const favoritesOf = (value: unknown) =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []

export async function readProgressStore(): Promise<ProgressStore> {
  // Mutable progress must never be baked into prerendered pages.
  await connection()
  await requireSession()
  const store = await readStore()
  return { lessons: store.lessons, favorites: favoritesOf(store.favorites) }
}

export async function saveLessonProgress(
  lessonId: string,
  progress: Partial<Pick<LessonProgress, "completed" | "positionSeconds" | "playlistIndex">>,
) {
  await requireSession()
  return updateStore(store => {
    store.lessons[lessonId] = {
    ...(store.lessons[lessonId] ?? { completed: false, positionSeconds: 0 }),
    ...progress,
    updatedAt: new Date().toISOString(),
  }
  return store.lessons[lessonId]
  })
}

export async function saveFavorite(courseId: string, favorite: boolean) {
  await requireSession()
  return updateStore((store) => {
    const current = favoritesOf(store.favorites).filter((id) => id !== courseId)
    store.favorites = favorite ? [...current, courseId] : current
    return store.favorites as string[]
  })
}

export function applyProgress(course: Course, store: ProgressStore): Course {
  const sections = course.sections.map((section) => ({
    ...section,
    lessons: section.lessons.map((lesson) => ({
      ...lesson,
      completed: store.lessons[lesson.id]?.completed ?? lesson.completed,
    })),
  }))
  const lessons = sections.flatMap((section) => section.lessons)
  const completedLessons = lessons.filter((lesson) => lesson.completed).length

  return {
    ...course,
    isFavorite: store.favorites.includes(course.id),
    sections,
    completedLessons,
    progress: lessons.length === 0 ? 0 : Math.round((completedLessons / lessons.length) * 100),
  }
}

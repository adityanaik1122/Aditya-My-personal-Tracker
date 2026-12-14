"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Heart } from "lucide-react"

export default function FavoriteButton({ courseId, title, initial }: { courseId: string; title: string; initial: boolean }) {
  const [favorite, setFavorite] = useState(initial)
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={favorite}
      aria-label={`${favorite ? "Remove" : "Add"} ${title} ${favorite ? "from" : "to"} favorites`}
      onClick={async () => {
        setBusy(true)
        const next = !favorite
        setFavorite(next)
        const response = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, favorite: next }),
        }).catch(() => null)
        if (!response?.ok) setFavorite(!next)
        else router.refresh()
        setBusy(false)
      }}
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
    >
      <Heart className={`size-4 ${favorite ? "fill-rose-500 text-rose-500" : ""}`} aria-hidden="true" />
    </button>
  )
}

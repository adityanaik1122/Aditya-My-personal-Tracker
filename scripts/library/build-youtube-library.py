"""Builds src/data/youtube-library.ts from the YouTube export in .data/backups.
Each saved video goes to one themed course; videos marked remove/personal in the
Watch later review are left out. Re-run after a new export."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
bk = root / ".data" / "backups"
lines = [l for l in (bk / "youtube-videos-with-ids.txt").read_text(encoding="utf-8").splitlines() if re.match(r"(\d|1[0-5])\.", l)]
lines += [l for l in (bk / "youtube-videos-with-ids-part2.txt").read_text(encoding="utf-8").splitlines() if re.match(r"\d+\.", l)]
review = {r[0]: r[4] for r in json.load(open(bk / "wl-review.json"))}
SRC = {0:"Watch later",1:"Video Topic & Inspiration",2:"Editing",3:"Java Full Stack",4:"Marketing",5:"Java interview",6:"Common IT study topic",7:"Performance Marketing",8:"Video editing",9:"Filmmaking",10:"Data Engineering",11:"Java interview (The Daily Syntax)",12:"Design and UI/UX",13:"Interviews",14:"System Design",15:"Motion graphics",16:"After Effects tutorials",17:"Informative videos",18:"Technical Interview",19:"AI design (Somrat Dutta)",20:"AI/ML/No-code",21:"Camera",22:"Business",23:"Editing (colour and craft)",24:"Jobs",25:"Coding"}
# course id -> (title, category, description)
COURSES = {
 "yt-java-spring": ("Java & Spring Boot", "Now", "Saved Java, Spring Boot and OOP videos. Use alongside the mentor batch."),
 "yt-marketing": ("Performance marketing & ads", "Now", "Meta and Google ads, funnels, content strategy for Motioncraft clients."),
 "yt-davinci-editing": ("Editing craft: colour, gamma, cutting", "Now", "Technique videos for DaVinci editing: colour, gamma, pacing, delivery."),
 "yt-creator-editing": ("Creator study: editing styles", "Creator study", "Study how other editors and creators cut, grade and hook. Watch to absorb, then copy one idea into your next edit."),
 "yt-creator-motion": ("Creator study: motion design", "Creator study", "Motion graphics and After Effects references. Ideas to recreate in DaVinci Fusion."),
 "yt-filmmaking": ("Filmmaking & camera", "Creator study", "Camera, lighting and shooting yourself. Watch when a shoot needs it."),
 "yt-topic-ideas": ("Video topic ideas", "Topic ideas", "Inspiration for videos and content ideas. Not to study: skim for ideas."),
 "yt-interview": ("Interview prep (March 2027)", "Interview prep", "Java, Spring, Angular and HR interview videos, system design basics."),
 "yt-abroad": ("Germany & abroad prep", "Abroad prep", "Life and jobs in Germany, German language, visas."),
 "yt-design": ("Design & UI/UX", "Later", "Design and UI/UX videos, parked while design is set aside."),
 "yt-ai": ("AI tools & automation", "Later", "AI agents, n8n, AI design tools. After the job."),
 "yt-it-later": ("IT later: cloud, DevOps, data, other code", "Later", "Cloud, DevOps, data engineering and other languages. After the first job."),
 "yt-business": ("Business ideas", "Later", "Business and money videos, parked."),
}
DEFAULT = {1:"yt-topic-ideas",2:"yt-davinci-editing",3:"yt-java-spring",4:"yt-marketing",5:"yt-interview",6:"yt-it-later",7:"yt-marketing",8:"yt-davinci-editing",9:"yt-filmmaking",10:"yt-it-later",11:"yt-interview",12:"yt-design",13:"yt-interview",14:"yt-interview",15:"yt-creator-motion",16:"yt-creator-motion",17:"yt-topic-ideas",18:"yt-interview",19:"yt-creator-editing",20:"yt-ai",21:"yt-filmmaking",22:"yt-business",23:"yt-davinci-editing",24:"yt-it-later",25:"yt-it-later"}
RULES = [  # for Watch later (and coding) videos, first match wins
 (r"germany|german|deutsch|europe pr|a1 se b2", "yt-abroad"),
 (r"interview|tell me about|recruiter|resume|\bcv\b|land any job", "yt-interview"),
 (r"\bjava\b|spring|oop|solid principles|think in code|github profile|\bsql\b", "yt-java-spring"),
 (r"brand identity|creative technologist|gsap|websites? always|\bwebsite|framer|figma", "yt-design"),
 (r"jake frew|editing explaine|top editors|lululemon|241 videos|editing secrets|reviewed 200", "yt-creator-editing"),
 (r"grading|\bcodecs?\b|colou?r|overlay|\bedit", "yt-davinci-editing"),
 (r"motion|after effects|google earth|animation|vfx|compositing|greenscreen", "yt-creator-motion"),
 (r"camera|fujifilm|cinematic|lighting|studio|filmmak|photography|lightroom", "yt-filmmaking"),
 (r"\bads?\b|meta|marketing|content strategy|sell|paid|creative|brand|instagram|landing", "yt-marketing"),
 (r"design|\bui\b|\bux\b|typography|canva|webgl|portfolio", "yt-design"),
 (r"\bai\b|claude|higgsfield|gpt|\brag\b|agent|n8n|llm", "yt-ai"),
]
def pick(k, title, channel):
    text = f"{title} {channel}".lower()
    if k == 0:
        for pat, cid in RULES:
            if re.search(pat, text): return cid
        return "yt-topic-ideas"
    return DEFAULT[k]
courses = {cid: {} for cid in COURSES}
seen = {}
skipped = 0
for l in lines:
    key, vid, dur, ch, title = l.split("|", 4)
    k, i = map(int, key.split("."))
    if not vid or len(vid) != 11: continue
    if k == 0 and review.get(i) in ("remove", "personal"): skipped += 1; continue
    cid = pick(k, title, ch)
    if vid in seen: continue  # first playlist wins; no duplicates across the library
    seen[vid] = cid
    courses[cid].setdefault(SRC[k], []).append((vid, title.strip(), dur, ch.strip()))
def ts(s): return json.dumps(s, ensure_ascii=False)
out = ['// Generated by scripts/library/build-youtube-library.py from my saved YouTube playlists (14 Dec 2026).',
 '// Do not edit by hand: change the script and re-run it.',
 'import type { Course } from "./courses"', '', 'export const youtubeLibrary: Course[] = [']
total = 0
for cid, (title, cat, desc) in COURSES.items():
    secs = courses[cid]
    n = sum(len(v) for v in secs.values())
    if not n: continue
    total += n
    first = next(iter(secs.values()))[0][0]
    out.append(f'  {{ id: {ts(cid)}, title: {ts(title)}, description: {ts(desc)}, instructor: "My YouTube playlists", category: {ts(cat)},')
    out.append(f'    thumbnail: "https://i.ytimg.com/vi/{first}/mqdefault.jpg", totalLessons: {n}, completedLessons: 0, progress: 0, duration: "{n} videos", isFavorite: false, sections: [')
    for si, (sname, vids) in enumerate(secs.items()):
        out.append(f'      {{ id: {ts(f"{cid}-s{si}")}, title: {ts("From: " + sname)}, lessons: [')
        for vid, t, d, ch in vids:
            out.append(f'        {{ id: {ts(f"{cid}-{vid}")}, title: {ts(t + (" · " + ch if ch else ""))}, duration: {ts(d)}, completed: false, video: {{ provider: "youtube", videoId: {ts(vid)} }} }},')
        out.append('      ] },')
    out.append('  ] },')
out.append(']')
(root / "src" / "data" / "youtube-library.ts").write_text("\n".join(out) + "\n", encoding="utf-8")
print("videos in library:", total, "| skipped (remove/personal):", skipped)
for cid,(t,c,_) in COURSES.items(): print(f"{c:15} {t:45} {sum(len(v) for v in courses[cid].values())}")

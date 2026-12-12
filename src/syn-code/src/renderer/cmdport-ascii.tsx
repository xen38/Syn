import { createEffect, onCleanup } from "solid-js"
import { useTheme } from "@syn/ui/theme/context"

const WORDS = ["SYN", "PORT", "CMD", "TERM", "ROOT"]

export function CmdPortAscii() {
  const theme = useTheme()

  let style: HTMLStyleElement | null = null
  let els: HTMLDivElement[] = []
  let timer: ReturnType<typeof setInterval> | null = null

  createEffect(() => {
    // Cleanup previous
    if (timer) { clearInterval(timer); timer = null }
    els.forEach((el) => el.remove())
    els = []
    if (style) { style.remove(); style = null }

    const tid = theme.themeId()
    if (tid !== "cmdport") return

    style = document.createElement("style")
    style.textContent = `
      @keyframes cmdportWordFloat {
        0% { transform: translate(0, 0) scale(1); opacity: 0.6; }
        25% { transform: translate(15vw, -8vh) scale(1.1); opacity: 0.9; }
        50% { transform: translate(-10vw, 12vh) scale(0.9); opacity: 0.7; }
        75% { transform: translate(20vw, 6vh) scale(1.15); opacity: 0.85; }
        100% { transform: translate(0, 0) scale(1); opacity: 0.6; }
      }
      .cmdport-ascii-word {
        position: fixed;
        pointer-events: none;
        user-select: none;
        color: #00FF41;
        font-family: 'IBM Plex Mono', 'JetBrains Mono', monospace;
        font-size: 14px;
        font-weight: bold;
        text-shadow: 0 0 6px rgba(0, 255, 65, 0.4);
        z-index: -1;
        opacity: 0.6;
        animation: cmdportWordFloat infinite ease-in-out;
      }
    `
    document.head.appendChild(style)

    els = WORDS.map((word, i) => {
      const el = document.createElement("div")
      el.className = "cmdport-ascii-word"
      el.textContent = word
      el.style.left = `${10 + i * 18}%`
      el.style.top = `${10 + i * 12}%`
      el.style.animationDuration = `${10 + i * 4}s`
      el.style.animationDelay = `${-i * 2}s`
      document.body.appendChild(el)
      return el
    })

    timer = setInterval(() => {
      els.forEach((el) => {
        el.style.left = `${10 + Math.random() * 80}%`
        el.style.top = `${10 + Math.random() * 80}%`
        el.style.animationDuration = `${8 + Math.random() * 10}s`
        el.style.animationDelay = `${Math.random() * 5}s`
      })
    }, 4000)
  })

  onCleanup(() => {
    if (timer) clearInterval(timer)
    els.forEach((el) => el.remove())
    if (style) style.remove()
  })

  return null
}

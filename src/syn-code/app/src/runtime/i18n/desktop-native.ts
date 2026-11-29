import { flow, Option, Schema } from "effect"

export const DESKTOP_NATIVE_LOCALES = [
  "en",
  "zh",
  "zht",
  "ko",
  "de",
  "es",
  "fr",
  "da",
  "ja",
  "pl",
  "ru",
  "uk",
  "bs",
  "ar",
  "he",
  "no",
  "br",
  "th",
  "tr",
  "hi",
  "nl",
  "id",
  "vi",
  "it",
  "ur",
  "pa",
  "az",
  "fi",
  "sv",
  "am",
  "bg",
  "bn",
  "ca",
  "cs",
  "dv",
  "dz",
  "el",
  "et",
  "fa",
  "fo",
  "hr",
  "hu",
  "hy",
  "is",
  "ka",
  "km",
  "lo",
  "lt",
  "lv",
  "mk",
  "mn",
  "ms",
  "my",
  "ne",
  "ro",
  "si",
  "sk",
  "sl",
  "sq",
  "sr",
  "tg",
  "tk",
  "uz",
] as const

export type DesktopNativeLocale = (typeof DESKTOP_NATIVE_LOCALES)[number]

export const DESKTOP_NATIVE_LABELS: Record<DesktopNativeLocale, string> = {
  en: "English",
  zh: "ç®€ä½“ä¸­æ–‡",
  zht: "ç¹é«”ä¸­æ–‡",
  ko: "í•œêµ­ì–´",
  de: "Deutsch",
  es: "EspaÃ±ol",
  fr: "FranÃ§ais",
  da: "Dansk",
  ja: "æ—¥æœ¬èªž",
  pl: "Polski",
  ru: "Ð ÑƒÑÑÐºÐ¸Ð¹",
  uk: "Ð£ÐºÑ€Ð°Ñ—Ð½ÑÑŒÐºÐ°",
  bs: "Bosanski",
  ar: "Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©",
  he: "×¢×‘×¨×™×ª",
  no: "Norsk",
  br: "PortuguÃªs (Brasil)",
  th: "à¹„à¸—à¸¢",
  tr: "TÃ¼rkÃ§e",
  hi: "à¤¹à¤¿à¤¨à¥à¤¦à¥€",
  nl: "Nederlands",
  id: "Bahasa Indonesia",
  vi: "Tiáº¿ng Viá»‡t",
  it: "Italiano",
  ur: "Ø§Ø±Ø¯Ùˆ",
  pa: "Ù¾Ù†Ø¬Ø§Ø¨ÛŒ",
  az: "AzÉ™rbaycanca",
  fi: "Suomi",
  sv: "Svenska",
  am: "áŠ áˆ›áˆ­áŠ›",
  bg: "Ð‘ÑŠÐ»Ð³Ð°Ñ€ÑÐºÐ¸",
  bn: "à¦¬à¦¾à¦‚à¦²à¦¾",
  ca: "CatalÃ ",
  cs: "ÄŒeÅ¡tina",
  dv: "Þ‹Þ¨ÞˆÞ¬Þ€Þ¨",
  dz: "à½¢à¾«à½¼à½„à¼‹à½",
  el: "Î•Î»Î»Î·Î½Î¹ÎºÎ¬",
  et: "Eesti",
  fa: "ÙØ§Ø±Ø³ÛŒ",
  fo: "FÃ¸royskt",
  hr: "Hrvatski",
  hu: "Magyar",
  hy: "Õ€Õ¡ÕµÕ¥Ö€Õ¥Õ¶",
  is: "Ãslenska",
  ka: "áƒ¥áƒáƒ áƒ—áƒ£áƒšáƒ˜",
  km: "ážáŸ’áž˜áŸ‚ážš",
  lo: "àº¥àº²àº§",
  lt: "LietuviÅ³",
  lv: "LatvieÅ¡u",
  mk: "ÐœÐ°ÐºÐµÐ´Ð¾Ð½ÑÐºÐ¸",
  mn: "ÐœÐ¾Ð½Ð³Ð¾Ð»",
  ms: "Bahasa Melayu",
  my: "á€™á€¼á€”á€ºá€™á€¬",
  ne: "à¤¨à¥‡à¤ªà¤¾à¤²à¥€",
  ro: "RomÃ¢nÄƒ",
  si: "à·ƒà·’à¶‚à·„à¶½",
  sk: "SlovenÄina",
  sl: "SlovenÅ¡Äina",
  sq: "Shqip",
  sr: "Ð¡Ñ€Ð¿ÑÐºÐ¸",
  tg: "Ð¢Ð¾Ò·Ð¸ÐºÓ£",
  tk: "TÃ¼rkmenÃ§e",
  uz: "OÊ»zbekcha",
}

export const DESKTOP_NATIVE_LOCALE_TAGS: Record<DesktopNativeLocale, string> = {
  en: "en",
  zh: "zh-Hans",
  zht: "zh-Hant",
  ko: "ko",
  de: "de",
  es: "es",
  fr: "fr",
  da: "da",
  ja: "ja",
  pl: "pl",
  ru: "ru",
  uk: "uk",
  bs: "bs",
  ar: "ar",
  he: "he-IL",
  no: "nb-NO",
  br: "pt-BR",
  th: "th",
  tr: "tr",
  hi: "hi-IN",
  nl: "nl-NL",
  id: "id-ID",
  vi: "vi-VN",
  it: "it-IT",
  ur: "ur-PK",
  pa: "pa-Arab-PK",
  az: "az-Latn-AZ",
  fi: "fi-FI",
  sv: "sv-SE",
  am: "am-ET",
  bg: "bg-BG",
  bn: "bn-BD",
  ca: "ca-AD",
  cs: "cs-CZ",
  dv: "dv-MV",
  dz: "dz-BT",
  el: "el-GR",
  et: "et-EE",
  fa: "fa-IR",
  fo: "fo-FO",
  hr: "hr-HR",
  hu: "hu-HU",
  hy: "hy-AM",
  is: "is-IS",
  ka: "ka-GE",
  km: "km-KH",
  lo: "lo-LA",
  lt: "lt-LT",
  lv: "lv-LV",
  mk: "mk-MK",
  mn: "mn-MN",
  ms: "ms-MY",
  my: "my-MM",
  ne: "ne-NP",
  ro: "ro-RO",
  si: "si-LK",
  sk: "sk-SK",
  sl: "sl-SI",
  sq: "sq-AL",
  sr: "sr-Cyrl-RS",
  tg: "tg-Cyrl-TJ",
  tk: "tk-Latn-TM",
  uz: "uz-Latn-UZ",
}

export function detectDesktopNativeLocale(languages: readonly string[]): DesktopNativeLocale {
  for (const language of languages) {
    const source = locale(language)

    if (!source) continue

    if (["no", "nb", "nn"].includes(source.language)) return "no"

    const match = DESKTOP_NATIVE_LOCALES.find((candidate) => {
      const target = locale(DESKTOP_NATIVE_LOCALE_TAGS[candidate])

      return target?.language === source.language && normalizeScript(target.script) === normalizeScript(source.script)
    })

    if (match) return match
  }

  return "en"
}

function locale(value: string) {
  try {
    return new Intl.Locale(value).maximize()
  } catch {
    return undefined
  }
}

// Bun's ICU currently reports Punjabi's Arabic script as the invalid "Aran" code.
const normalizeScript = (script?: string) => (script === "Aran" ? "Arab" : script)

export const DESKTOP_NATIVE_ENGLISH = {
  "desktop.microphoneUsage": "Syn Code uses your microphone for voice calls and lets websites you allow in the browser pane use it.",
  "desktop.cameraUsage": "Syn Code lets websites you allow in the browser pane use your camera.",
  "desktop.documentsFolderUsage":
    "Syn Code uses files in your Documents folder for projects you open and commands you run there.",
  "desktop.desktopFolderUsage": "Syn Code uses files on your Desktop for projects you open and commands you run there.",
  "desktop.downloadsFolderUsage":
    "Syn Code uses files in your Downloads folder for projects you open and commands you run there.",
  "desktop.networkVolumesUsage":
    "Syn Code uses files on network volumes for projects you open and commands you run there.",
  "desktop.removableVolumesUsage":
    "Syn Code uses files on removable volumes for projects you open and commands you run there.",
  "desktop.menu.app": "Syn Code",
  "desktop.menu.file": "File",
  "desktop.menu.edit": "Edit",
  "desktop.menu.view": "View",
  "desktop.menu.go": "Go",
  "desktop.menu.window": "Window",
  "desktop.menu.help": "Help",
  "desktop.menu.installCli": "Install CLIâ€¦",
  "desktop.menu.settings": "Settings",
  "desktop.menu.reloadWebview": "Reload Webview",
  "desktop.menu.restart": "Restart",
  "desktop.menu.exportLogs": "Export Logsâ€¦",
  "desktop.menu.newSession": "New Session",
  "desktop.menu.openProject": "Open Projectâ€¦",
  "desktop.menu.newWindow": "New Window",
  "desktop.menu.closeWindow": "Close Window",
  "desktop.menu.undo": "Undo",
  "desktop.menu.redo": "Redo",
  "desktop.menu.cut": "Cut",
  "desktop.menu.copy": "Copy",
  "desktop.menu.paste": "Paste",
  "desktop.menu.delete": "Delete",
  "desktop.menu.selectAll": "Select All",
  "desktop.menu.toggleSidebar": "Toggle Sidebar",
  "desktop.menu.toggleTerminal": "Toggle Terminal",
  "desktop.menu.toggleFileTree": "Toggle File Tree",
  "desktop.menu.reload": "Reload",
  "desktop.menu.toggleDeveloperTools": "Toggle Developer Tools",
  "desktop.menu.actualSize": "Actual Size",
  "desktop.menu.zoomIn": "Zoom In",
  "desktop.menu.zoomOut": "Zoom Out",
  "desktop.menu.toggleFullScreen": "Toggle Full Screen",
  "desktop.menu.back": "Back",
  "desktop.menu.forward": "Forward",
  "desktop.menu.previousSession": "Previous Session",
  "desktop.menu.nextSession": "Next Session",
  "desktop.menu.previousProject": "Previous Project",
  "desktop.menu.nextProject": "Next Project",
  "desktop.menu.minimize": "Minimize",
  "desktop.menu.maximize": "Maximize",
  "desktop.menu.documentation": "Syn Code Documentation",
  "desktop.menu.supportForum": "Support Forum",
  "desktop.menu.shareFeedback": "Share Feedback",
  "desktop.menu.reportBug": "Report a Bug",
  "desktop.menu.ariaLabel": "Syn Code menu",

  "desktop.cli.installed.title": "CLI Installed",
  "desktop.cli.installed.message": "CLI installed to {{path}}\n\nRestart your terminal to use the 'opencode' command.",
  "desktop.cli.failed.title": "Installation Failed",
  "desktop.cli.failed.message": "Failed to install CLI: {{error}}",

  "desktop.recovery.action.relaunch": "Relaunch",
  "desktop.recovery.action.exportLogs": "Export Logs",
  "desktop.recovery.action.keepWaiting": "Keep Waiting",
  "desktop.recovery.action.quit": "Quit",
  "desktop.recovery.loadFailed": "Syn Code failed to load",
  "desktop.recovery.terminated": "Syn Code window terminated unexpectedly",
  "desktop.recovery.unresponsive": "Syn Code is not responding",
  "desktop.recovery.unresponsive.detail": "You can relaunch the app, open the logs, or keep waiting.",
  "desktop.recovery.loadFailed.detail": "Window: {{window}}\nURL: {{url}}\nError: {{code}} {{description}}",
  "desktop.recovery.terminated.detail": "Window: {{window}}\nReason: {{reason}}\nCode: {{code}}",
  "desktop.recovery.unknown": "<unknown>",

  "desktop.dialog.chooseFolder": "Choose a folder",
  "desktop.dialog.chooseFile": "Choose a file",
  "desktop.dialog.saveFile": "Save file",
  "desktop.dialog.files": "Files",
  "desktop.onboarding.defaultProject": "Default Project",

  "desktop.picker.error.notSelected": "File was not selected by the picker",
  "desktop.picker.error.sizeLimit": "Selected attachments exceed the {{limit}} MB limit",

  "desktop.contextMenu.spellcheck": "Spellcheck",
  "desktop.contextMenu.spellcheckLanguages": "Spellcheck Languages",
} as const

export type DesktopNativeKey = keyof typeof DESKTOP_NATIVE_ENGLISH

export type DesktopNativeMessages = Record<DesktopNativeKey, string>

export type DesktopNativeBundle = { locale: DesktopNativeLocale; messages: DesktopNativeMessages }

// SAFETY: DESKTOP_NATIVE_ENGLISH is a const literal, so its own keys are exactly DesktopNativeKey.
export const DESKTOP_NATIVE_KEYS = Object.keys(DESKTOP_NATIVE_ENGLISH) as DesktopNativeKey[]

export const DESKTOP_NATIVE_MAX_PAYLOAD_BYTES = 64 * 1024

export function createDesktopNativeBundle(
  locale: DesktopNativeLocale,
  translate: (key: DesktopNativeKey) => string,
): DesktopNativeBundle {
  return {
    locale,
    // SAFETY: the entries map every DesktopNativeKey to a string, which is exactly DesktopNativeMessages.
    messages: Object.fromEntries(DESKTOP_NATIVE_KEYS.map((key) => [key, translate(key)])) as DesktopNativeMessages,
  }
}

const DesktopNativeBundleSchema = Schema.Struct({
  locale: Schema.Literals(DESKTOP_NATIVE_LOCALES),
  messages: Schema.Record(Schema.Literals(DESKTOP_NATIVE_KEYS), Schema.String),
}).check(
  Schema.makeFilter(
    (bundle) => new TextEncoder().encode(JSON.stringify(bundle)).byteLength <= DESKTOP_NATIVE_MAX_PAYLOAD_BYTES,
  ),
)

const decodeDesktopNativeBundle = Schema.decodeUnknownOption(DesktopNativeBundleSchema, { onExcessProperty: "error" })

/** Validates a bundle the renderer sent over IPC: a supported locale, exactly the native keys, and a bounded size. */
export const parseDesktopNativeBundle = flow(decodeDesktopNativeBundle, Option.getOrUndefined)

export function formatDesktopNativeMessage(message: string, params?: Record<string, string | number>) {
  if (!params) return message

  return message.replace(/\{\{([^{}]+)\}\}/g, (match, key: string) => {
    const value = params[key]

    return value === undefined ? match : String(value)
  })
}


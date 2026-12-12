import { Component, For, Show, createMemo } from "solid-js"
import { Select } from "@syn/ui/select"
import { Switch } from "@syn/ui/switch"
import { Icon } from "@syn/ui/icon"
import { TextInput } from "@syn/ui/text-input"
import { useLanguage } from "@/runtime/i18n/language"
import { ExternalLink } from "@/runtime/platform/external-link"
import { SettingsList } from "@/settings/list"
import { SettingsRow } from "@/settings/row"
import { createAppearanceSettingsController, type AppearanceSettingsController } from "@/settings/general/controllers"
import "@/settings/settings.css"

const reduceMotionOptions = [
  { value: "system" as const, label: "settings.appearance.row.reduceMotion.system" as const },
  { value: "on" as const, label: "settings.appearance.row.reduceMotion.on" as const },
  { value: "off" as const, label: "settings.appearance.row.reduceMotion.off" as const },
]

const fontSettings = {
  ui: {
    action: "settings-ui-font",
    title: "settings.general.row.uiFont.title",
    description: "settings.general.row.uiFont.description",
    font: "ui",
    input: "setUI",
  },
  code: {
    action: "settings-code-font",
    title: "settings.general.row.font.title",
    description: "settings.general.row.font.description",
    font: "code",
    input: "setCode",
  },
  terminal: {
    action: "settings-terminal-font",
    title: "settings.general.row.terminalFont.title",
    description: "settings.general.row.terminalFont.description",
    font: "terminal",
    input: "setTerminal",
  },
} as const

const FontSetting: Component<{
  kind: "ui" | "code" | "terminal"
  fonts: AppearanceSettingsController["fonts"]
}> = (props) => {
  const language = useLanguage()
  const config = () => fontSettings[props.kind]

  return (
    <SettingsRow title={language.t(config().title)} description={language.t(config().description)}>
      <div class="w-full sm:w-[220px]">
        <TextInput
          data-action={config().action}
          type="text"
          appearance="base"
          value={props.fonts[config().font]().value}
          onInput={(event) => props.fonts[config().input](event.currentTarget.value)}
          placeholder={props.fonts[config().font]().placeholder}
          spellcheck={false}
          autocorrect="off"
          autocomplete="off"
          autocapitalize="off"
          aria-label={language.t(config().title)}
          style={{ "font-family": props.fonts[config().font]().family }}
        />
      </div>
    </SettingsRow>
  )
}

export const SettingsAppearance: Component = () => {
  const language = useLanguage()
  const appearance = createAppearanceSettingsController()

  const themeRows = createMemo(() => {
    const options = appearance.theme.options()
    const half = Math.ceil(options.length / 2)
    return [options.slice(0, half), options.slice(half)] as { id: string; name: string }[][]
  })

  return (
    <>
      <div class="settings-tab-header">
        <div class="settings-tab-header-row">
          <div class="flex flex-col gap-1">
            <h2 class="settings-tab-title">{language.t("settings.general.section.appearance")}</h2>
            <span class="text-11-regular text-v2-text-text-muted">{language.t("settings.appearance.description")}</span>
          </div>
        </div>
      </div>

      <div class="settings-tab-body">
        <div class="settings-section">
          <SettingsList>
            <SettingsRow
              title={language.t("settings.general.row.colorScheme.title")}
              description={language.t("settings.general.row.colorScheme.description")}
            >
              <div class="flex items-center gap-2">
                <Switch
                  data-action="settings-color-scheme"
                  checked={appearance.scheme.current() === "dark"}
                  onChange={(checked) => appearance.scheme.select(checked ? "dark" : "light")}
                >
                  {appearance.scheme.current() === "dark"
                    ? language.t("theme.scheme.dark")
                    : language.t("theme.scheme.light")}
                </Switch>
              </div>
            </SettingsRow>

            <SettingsRow
              title={language.t("settings.general.row.theme.title")}
              description={
                <>
                  {language.t("settings.general.row.theme.description")}{" "}
                  <ExternalLink class="settings-link" href="https://opencode.ai/docs/themes">
                    {language.t("common.learnMore")}
                  </ExternalLink>
                </>
              }
            >
              <div class="flex flex-col gap-2" data-action="settings-theme">
                <For each={themeRows()}>
                  {(row) => (
                    <div class="flex gap-2">
                      <For each={row}>
                        {(option) => {
                          const active = appearance.theme.current()?.id === option.id

                          return (
                            <label
                              key={option.id}
                              data-slot="theme-option"
                              data-checked={active ? "" : undefined}
                              class="flex items-center justify-center gap-2 px-3 py-1 rounded-md border border-v2-border-border-base bg-v2-background-bg-base text-v2-text-text-base text-sm font-medium cursor-pointer select-none"
                              class:border-v2-border-border-focus={active}
                              style={active ? { borderColor: "var(--v2-border-border-focus)" } : undefined}
                            >
                              <input
                                type="radio"
                                name="settings-theme"
                                value={option.id}
                                checked={active}
                                onChange={() => appearance.theme.select(option)}
                                class="sr-only"
                              />
                              {option.name}
                              <Show when={active}>
                                <Icon name="check" size="small" />
                              </Show>
                            </label>
                          )
                        }}
                      </For>
                    </div>
                  )}
                </For>
              </div>
            </SettingsRow>

            <FontSetting kind="ui" fonts={appearance.fonts} />
            <FontSetting kind="code" fonts={appearance.fonts} />
            <FontSetting kind="terminal" fonts={appearance.fonts} />

            <Show when={appearance.zoom.available()}>
              <SettingsRow
                title={language.t("settings.appearance.row.zoom.title")}
                description={language.t("settings.appearance.row.zoom.description")}
              >
                <Select
                  data-action="settings-zoom"
                  options={appearance.zoom.options}
                  current={appearance.zoom.current()}
                  placement="bottom-end"
                  gutter={6}
                  value={(level) => String(level)}
                  label={appearance.zoom.label}
                  onSelect={(level) => level && appearance.zoom.select(level)}
                />
              </SettingsRow>
            </Show>

            <SettingsRow
              title={language.t("settings.appearance.row.reduceMotion.title")}
              description={language.t("settings.appearance.row.reduceMotion.description")}
            >
              <Select
                data-action="settings-reduce-motion"
                options={reduceMotionOptions}
                current={reduceMotionOptions.find((option) => option.value === appearance.reduceMotion.current())}
                placement="bottom-end"
                gutter={6}
                value={(option) => option.value}
                label={(option) => language.t(option.label)}
                onSelect={(option) => option && appearance.reduceMotion.select(option.value)}
              />
            </SettingsRow>
          </SettingsList>
        </div>
      </div>
    </>
  )
}


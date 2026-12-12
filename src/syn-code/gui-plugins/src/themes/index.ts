import { Plugin, Theme } from "@syn/plugin/gui"
import gasoline from "../../../src/main/windows/gasoline.theme.json"
import cmdport from "../../../src/main/windows/cmdport.theme.json"
import cyberdeck from "../../../src/main/windows/cyberdeck.theme.json"
import pearpad from "../../../src/main/windows/pearpad.theme.json"
import anon2 from "../../../src/main/windows/anon-2.theme.json"
import ai from "../../../src/main/windows/ai.theme.json"
import telescreen1984 from "../../../src/main/windows/1984.theme.json"
import sakura from "../../../src/main/windows/sakura.theme.json"
import obsidian from "../../../src/main/windows/obsidian.theme.json"
import aether from "../../../src/main/windows/aether.theme.json"
import lumina from "../../../src/main/windows/lumina.theme.json"
import anon from "../../../src/main/windows/anon.theme.json"

/** Built-in theme plugin: registers all showcase themes so they appear in Settings › Appearance › Theme. */
export default Plugin.define({
  setup(ctx) {
    ctx.add(Theme, gasoline)
    ctx.add(Theme, cmdport)
    ctx.add(Theme, cyberdeck)
    ctx.add(Theme, pearpad)
    ctx.add(Theme, anon2)
    ctx.add(Theme, ai)
    ctx.add(Theme, telescreen1984)
    ctx.add(Theme, sakura)
    ctx.add(Theme, obsidian)
    ctx.add(Theme, aether)
    ctx.add(Theme, lumina)
    ctx.add(Theme, anon)
  },
})

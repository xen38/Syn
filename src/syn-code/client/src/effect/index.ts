// TODO: Keep additional network capabilities inside Schema and Protocol as the client grows; /effect must never import
// Core or Server. Preserve these datatype exports so internal model reorganizations do not require caller migrations.
import type { Effect } from "effect"
import type { Syn Code } from "./client.js"

export * from "./generated/index"
export { Syn Code } from "./client.js"
export type {
  AgentApi,
  AppApi,
  CommandApi,
  ConfigApi,
  EventApi,
  IntegrationApi,
  ModelApi,
  PluginApi,
  ProviderApi,
  ReferenceApi,
  RpcApi,
  RpcClient,
  WebSearchApi,
  SessionApi,
  SkillApi,
} from "./api.js"
export { Agent } from "@syn/schema/agent"
export { Command } from "@syn/schema/command"
export { Config } from "@syn/schema/config"
export { Credential } from "@syn/schema/credential"
export { Event } from "@syn/schema/event"
export { EventLog } from "@syn/schema/event-log"
export { FileSystem } from "@syn/schema/filesystem"
export { Form } from "@syn/schema/form"
export { Integration } from "@syn/schema/integration"
export { Location } from "@syn/schema/location"
export { Model } from "@syn/schema/model"
export { Permission } from "@syn/schema/permission"
export { PermissionSaved } from "@syn/schema/permission-saved"
export { Project } from "@syn/schema/project"
export { Worktree } from "@syn/schema/worktree"
export { Vcs } from "@syn/schema/vcs"
export { Provider } from "@syn/schema/provider"
export { Pty } from "@syn/schema/pty"
export { Question } from "@syn/schema/question"
export { Reference } from "@syn/schema/reference"
export { WebSearch } from "@syn/schema/websearch"
export { AbsolutePath, RelativePath } from "@syn/schema/schema"
export { Session } from "@syn/schema/session"
export { SessionInbox } from "@syn/schema/session-inbox"
export { SessionMessage } from "@syn/schema/session-message"
export { Skill } from "@syn/schema/skill"
export { Prompt } from "@syn/schema/prompt"
export { PromptInput } from "@syn/schema/prompt-input"
export type { OpenCodeEvent } from "@syn/protocol/groups/event"
export type OpenCodeClient = Effect.Success<ReturnType<typeof OpenCode.make>>



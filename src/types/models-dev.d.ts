declare module '@opencode-ai/models' {
  export namespace Models {
    function make(options?: unknown): {
      providers: (opts?: unknown) => Promise<unknown>
      models: (opts?: unknown) => Promise<unknown>
      catalog: (opts?: unknown) => Promise<unknown>
    }
  }
}

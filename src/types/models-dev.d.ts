declare module '@opencode-ai/models' {
  export namespace Models {
    function make(options?: any): {
      providers: (opts?: any) => Promise<any>
      models: (opts?: any) => Promise<any>
      catalog: (opts?: any) => Promise<any>
    }
  }
}

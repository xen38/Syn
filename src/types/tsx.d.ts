declare module 'tsx' {
  export function execFile(
    file: string,
    args?: string[],
    opts?: { cwd?: string }
  ): Promise<void>
}

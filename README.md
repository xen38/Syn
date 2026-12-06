# Syn

A unified agent memory environment and searchable memory infrastructure for AI coding agents.

Syn is a desktop application that acts as a centralized search engine for archived sessions and conversation history of AI coding agents. It lets both humans and AI agents search, retrieve, explore, and read previous sessions across multiple coding harnesses without manually opening, parsing, or reading archive files.

Syn makes every previous session and memory accessible across harnesses through a single, fast, reliable retrieval engine and interactive terminal. Instead of reading thousands of lines or inspecting archive directories, you can search and retrieve exactly the context you need.

## What Syn does

- Searches archived coding sessions across all your AI coding harnesses in one place
- Retrieves relevant messages and surrounding context for any query
- Works as a desktop app with a visual interface and as an MCP server for AI agents
- Indexes sessions from Copilot, Codex, Cline, Continue, Zed, Cursor, and other popular harnesses
- Never modifies your original session files — it only reads them

## Getting started

### Desktop app

1. Clone the repository:

```bash
git clone https://github.com/xen38/Syn.git
cd Syn
```

2. Install dependencies:

```bash
npm install
```

3. Run the app:

```bash
npm start
```

### MCP server

Run the MCP server to register harness directories and index sessions programmatically:

```bash
node mcp-server.js
```

Then use MCP tools such as `syn_add_harness`, `syn_index_all`, and `syn_search` to manage and search your indexed sessions.

## Supported harnesses

Syn indexes sessions from multiple AI coding harnesses, including Copilot, Codex, Cline, Continue, Zed, Cursor, Pi, Aider, Gemini CLI, and more.

## License

MIT License

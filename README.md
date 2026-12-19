# Web AI Local Code Agent

Turns any web AI chat interface (Google Search AI, Gemini, ChatGPT, Claude) into an autonomous local software engineering agent with zero API keys—powered by a persistent Chrome Native Messaging host.

## Features
- **Persistent Native Bridge (`connectNative`):** Sub-10ms local execution with automatic reconnect.
- **Full Local Toolset:** `ls`, `tree`, `glob`, `grep`, `read_file`, `read_files`, `edit_file`, `multi_edit`, `write_file`, `notebook_edit`, `bash`, `git_status`, `web_fetch`, and `todo_write`.
- **Safety & Checkpoints:** `Confirm`, `⚡ Auto`, and `Plan` modes plus automatic `.agent_checkpoints` backups (`/rewind`).
- **Minimalist Activity Feed:** Collapsible inline activity rows (`Ran a command ›`, `Edited file ›`).

## Quick Install
1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `extension/`.
2. Copy the 32-character Extension ID and run:
   ```bash
   node install.js <YOUR_EXTENSION_ID>
   ```
3. Open your web AI tab, set your workspace path in the floating toolbar, and click **`▶ Start`** (or type `/start`).

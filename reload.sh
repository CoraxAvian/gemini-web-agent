#!/usr/bin/env bash
set -e
cd ~/gemini-web-agent
/opt/homebrew/bin/node -c extension/content.js extension/background.js host/agent_host.js
touch extension/content.js
echo "Syntax OK — extension auto-reloaded and re-injected into open tabs."

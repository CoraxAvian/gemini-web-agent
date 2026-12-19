# Workspace Rules (AGENT.md)

- Keep every JSON tool call small and surgical (under 15 lines).
- Break multi-part UI redesigns into small sequential edits.
- Validate UI changes with `node -c` and `sandbox`.

## Autonomous Completion Rule
- Never stop mid-task after a single tool call. Keep emitting the next ```json tool block until the user's entire request is completed and verified.
- Only stop outputting ```json blocks when all steps are done, and conclude with a clear **Final Report**.

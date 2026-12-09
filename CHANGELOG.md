# Changelog

## [1.1.0] – 2026-12-09

### Changed
- Repository renamed from `grok-haus` to `ai-task-chat-card`. The HACS display
  name is now "AI Task Chat Card".
- The JavaScript file `grok-chat-card.js` is renamed to `ai-task-chat-card.js`
  (`hacs.json` updated).
- The card type is now `custom:ai-task-chat-card`. The old type
  `custom:grok-chat-card` (and its editor) stays registered as a deprecated
  alias that logs one console warning. The alias will be removed in 2.0.0.
- The chat history storage key (`grok-haus:...`) and the media folder
  `/media/grok-haus` are unchanged, so existing histories and uploads keep
  working.

### Added
- Browser tests for the card registration and the legacy alias (`npm test`).

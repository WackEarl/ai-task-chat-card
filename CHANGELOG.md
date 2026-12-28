# Changelog

## [Unreleased]

### Changed
- The card and its editor are in English by default and in German when the
  Home Assistant language is German, including the default prompts for camera
  and photo. The English prompts do not ask for a particular answer language.
- Saved histories are not rewritten. The default title of either language still
  counts as unnamed.

## [1.1.1] – 2026-12-09

### Fixed
- Accessibility: all interactive controls of the chat card (header buttons,
  thread list entries, input field, send button, mode, camera and photo
  buttons) now have a touch target of at least 44x44 CSS px. Before, several
  buttons were only 32-36 px tall and the photo button was about 36 px wide.
- Accessibility: the message input now has an explicit `aria-label`
  ("Nachricht", or "Was soll zu sehen sein" in image mode) instead of relying
  on the placeholder alone.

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

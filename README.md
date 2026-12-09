# AI Task Chat Card

A dashboard card for Home Assistant with chat, image generation and
camera/photo input. Everything runs through Home Assistant's AI entities
(`assist_pipeline` and `ai_task`); the card does not hold an API key.

![AI Task Chat Card: chat with user and assistant messages](docs/example.png)

The chat history is stored in Home Assistant (`frontend/set_user_data`), not in
the browser.

> This repository was renamed from `WackEarl/grok-haus` to
> `WackEarl/ai-task-chat-card`. GitHub redirects the old URL. See
> [Migrating from grok-haus](#migrating-from-grok-haus).

## Installation

### HACS (custom repository)

1. Open HACS and go to **Custom repositories** (three-dot menu).
2. Repository: `WackEarl/ai-task-chat-card`, category: **Dashboard**.
3. Download **AI Task Chat Card**, reload the card (clear the browser cache)
   and add it to a dashboard.

HACS adds the dashboard resource automatically (storage-mode dashboards).

### Manual

Copy `ai-task-chat-card.js` to `<config>/www/` and add a dashboard resource
(Settings → Dashboards → Resources), type **JavaScript module**:

```text
/local/ai-task-chat-card.js
```

## Card

```yaml
type: custom:ai-task-chat-card
title: Grok
pipeline_id: preferred
ai_task_entity: ai_task.example
camera_entity: camera.example
```

| Option | Default | Description |
| --- | --- | --- |
| `title` | `Grok` | Title shown on the card. |
| `pipeline_id` | `preferred` | Assist pipeline for chat: `preferred`, the last used one, or a specific pipeline. |
| `ai_task_entity` | none | The `ai_task.*` entity used for image generation and photo/camera analysis. |
| `camera_entity` | none | Optional camera for the camera input. |

Photo upload needs the media folder `/media/grok-haus` and an admin user.
Without that folder the camera input still works.

The chat only keeps the conversation context for about five minutes. The card
sends only the new message, not the old history.

## Migrating from grok-haus

- **Repository:** GitHub redirects `WackEarl/grok-haus` to the new name, so an
  existing HACS entry keeps receiving updates.
- **Dashboard resource:** HACS stores plugin files under
  `/hacsfiles/<repository-name>/`. After the next HACS download the file is in
  `/hacsfiles/ai-task-chat-card/`. Update the resource URL:

  ```text
  old: /hacsfiles/grok-haus/grok-chat-card.js
  new: /hacsfiles/ai-task-chat-card/ai-task-chat-card.js
  ```

- **Card type:** the new type is `type: custom:ai-task-chat-card`. The old
  type `type: custom:grok-chat-card` is still registered as a deprecated alias
  and logs a warning in the browser console. The alias will be removed in
  2.0.0.
- **Chat history:** the storage key in Home Assistant still starts with
  `grok-haus:`, so existing chat histories are kept.
- **Media folder:** `/media/grok-haus` is unchanged.

## License

MIT

# Macro Bars

A Foundry VTT module that lets you create extra **floating macro panels**, each bound to one of your hotbar pages (1-5), freely positioned anywhere on screen, in any rows × columns layout you want.

The built-in Foundry hotbar only ever shows one page (10 slots) at a time, fixed to the bottom of the screen. Macro Bars adds independent panels you can scatter around the UI — a vertical strip down the left edge, a small 2×5 grid near your token, however you like — while still using the normal hotbar pages to actually hold the macros.

## Features

- **Any layout** — each bar can be any rows × columns shape (up to 10 slots, since each bar mirrors one hotbar page).
- **Freely positioned** — drag any bar anywhere on screen by its handle; position is remembered.
- **Native drag-and-drop** — drag macros, items, actors, or roll tables onto a bar's slots exactly like the real hotbar (including auto-creating macros from dropped documents).
- **Click to execute, right-click to clear** — same interaction model as the core hotbar.
- **Lockable** — lock a bar to hide its edit/move handle during play, keeping it visually out of the way.
- **Quick access** — a toolbar button (in the Notes layer controls) opens the bar manager.
- **Per-user** — each player/GM configures their own bars; nothing is shared or forced on others.

## Usage

1. Open **Manage Macro Bars** — either via the grip icon in the Notes layer toolbar, or through *Settings → Configure Settings → Module Settings*.
2. Click **Add Bar**. Set which hotbar page it mirrors, and its rows/columns.
3. Click **Save**. A floating panel appears on screen.
4. Drag the bar (using its handle) to wherever you want it.
5. Drag macros onto its slots from the macro directory, or from any actor/item/roll table — assignment works exactly like the normal hotbar.
6. Lock the bar (via the manager, or its own gear icon) once you're happy with it, to hide the handle during play.

Each bar is just a window into a hotbar page — you can always edit your macros via the normal hotbar too, and changes show up live in any matching bar.

## Compatibility

Requires Foundry VTT v13 or later. Verified on v14.

## License

MIT — see [LICENSE](LICENSE).

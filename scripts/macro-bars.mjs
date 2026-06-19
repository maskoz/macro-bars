const MODULE_ID = "macro-bars";

/* -------------------------------------------- */
/*  Settings                                     */
/* -------------------------------------------- */

function getBars() {
  return foundry.utils.deepClone(game.settings.get(MODULE_ID, "bars"));
}

async function setBars(bars) {
  await game.settings.set(MODULE_ID, "bars", bars);
}

function makeDefaultBar() {
  return {
    id: foundry.utils.randomID(),
    page: 2,
    rows: 2,
    cols: 5,
    top: 200,
    left: 200,
    locked: false
  };
}

/* -------------------------------------------- */
/*  Manager Dialog                               */
/* -------------------------------------------- */

class MacroBarsManager extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "macro-bars-manager",
    tag: "form",
    window: { title: "Manage Macro Bars", icon: "fas fa-grip", resizable: true },
    position: { width: 480, height: "auto" },
    form: { handler: MacroBarsManager.#onSubmit, submitOnChange: false, closeOnSubmit: false },
    actions: {
      addBar: MacroBarsManager.#onAddBar,
      deleteBar: MacroBarsManager.#onDeleteBar
    }
  };

  static PARTS = {
    body: { template: `modules/${MODULE_ID}/templates/manager.hbs` }
  };

  async _prepareContext() {
    return { bars: getBars(), pages: [1, 2, 3, 4, 5] };
  }

  static async #onAddBar() {
    const bars = getBars();
    bars.push(makeDefaultBar());
    await setBars(bars);
    renderAllBars();
    await this.render();
  }

  static async #onDeleteBar(event, target) {
    const id = target.closest("[data-bar-id]").dataset.barId;
    const bars = getBars().filter(b => b.id !== id);
    await setBars(bars);
    renderAllBars();
    await this.render();
  }

  static async #onSubmit(event, form, formData) {
    const data = foundry.utils.expandObject(formData.object);
    const bars = getBars();
    for (const bar of bars) {
      const row = data.bars?.[bar.id];
      if (!row) continue;
      bar.page = Number(row.page);
      bar.rows = Math.max(1, Number(row.rows) || 1);
      bar.cols = Math.max(1, Number(row.cols) || 1);
      bar.locked = !!row.locked;
    }
    await setBars(bars);
    renderAllBars();
    ui.notifications.info("Macro Bars updated.");
  }
}

/* -------------------------------------------- */
/*  Bar Rendering                                */
/* -------------------------------------------- */

function getRoot() {
  let root = document.getElementById("macro-bars-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "macro-bars-root";
    document.body.appendChild(root);
  }
  return root;
}

function renderAllBars() {
  const root = getRoot();
  root.innerHTML = "";
  for (const bar of getBars()) renderBar(bar);
}

function renderBar(bar) {
  const root = getRoot();

  const el = document.createElement("div");
  el.className = "macro-bar" + (bar.locked ? " locked" : "");
  el.dataset.barId = bar.id;
  el.style.top = `${bar.top}px`;
  el.style.left = `${bar.left}px`;

  if (!bar.locked) {
    const handle = document.createElement("div");
    handle.className = "macro-bar-handle";
    handle.innerHTML = `
      <i class="fas fa-grip-lines drag-grip" title="Drag to move"></i>
      <i class="fas fa-gear edit-bar" title="Edit this bar"></i>
      <i class="fas fa-xmark delete-bar" title="Delete this bar"></i>
    `;
    el.appendChild(handle);
    attachHandleListeners(handle, el, bar);
  }

  const grid = document.createElement("div");
  grid.className = "macro-bar-grid";
  grid.style.gridTemplateColumns = `repeat(${bar.cols}, 1fr)`;

  const macros = game.user.getHotbarMacros(bar.page);
  const cellCount = Math.min(bar.rows * bar.cols, 10);
  for (let i = 0; i < cellCount; i++) {
    const { slot, macro } = macros[i];
    grid.appendChild(renderSlot(slot, macro));
  }

  el.appendChild(grid);
  root.appendChild(el);
}

function renderSlot(slot, macro) {
  const cell = document.createElement("div");
  cell.className = "macro-bar-slot";
  cell.dataset.slot = slot;
  cell.draggable = true;

  if (macro) {
    const img = document.createElement("img");
    img.src = macro.img;
    img.title = macro.name;
    cell.appendChild(img);
  }

  cell.addEventListener("click", () => onSlotClick(slot, macro));
  cell.addEventListener("contextmenu", (event) => onSlotContext(event, slot, macro));
  cell.addEventListener("dragstart", (event) => onSlotDragStart(event, slot, macro));
  cell.addEventListener("dragover", (event) => event.preventDefault());
  cell.addEventListener("drop", (event) => onSlotDrop(event, slot));

  return cell;
}

/* -------------------------------------------- */
/*  Slot Interaction                             */
/* -------------------------------------------- */

async function onSlotClick(slot, macro) {
  if (macro) {
    await macro.execute();
    return;
  }
  const cls = foundry.utils.getDocumentClass("Macro");
  const newMacro = new cls({ name: cls.defaultName({ type: "chat" }), type: "chat", scope: "global" });
  await newMacro.sheet.render({ force: true, hotbarSlot: slot });
}

async function onSlotContext(event, slot, macro) {
  event.preventDefault();
  if (!macro) return;
  await game.user.assignHotbarMacro(null, slot);
  renderAllBars();
}

function onSlotDragStart(event, slot, macro) {
  if (!macro) {
    event.preventDefault();
    return;
  }
  const dragData = foundry.utils.mergeObject(macro.toDragData(), { slot });
  event.dataTransfer.setData("text/plain", JSON.stringify(dragData));
}

async function onSlotDrop(event, dropSlot) {
  event.preventDefault();
  const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
  if (Hooks.call("hotbarDrop", ui.hotbar, data, dropSlot) === false) return;

  const cls = foundry.utils.getDocumentClass(data.type);
  const doc = await cls?.fromDropData(data);
  if (!doc) return;

  let macro;
  if (data.type === "Macro") macro = game.macros.has(doc.id) ? doc : await cls.create(doc.toObject());
  else if (data.type === "RollTable") macro = await ui.hotbar._createRollTableRollMacro(doc);
  else macro = await ui.hotbar._createDocumentSheetToggle(doc);

  if (!macro) return;
  await game.user.assignHotbarMacro(macro, dropSlot, { fromSlot: data.slot });
  renderAllBars();
}

/* -------------------------------------------- */
/*  Bar Dragging (reposition)                    */
/* -------------------------------------------- */

function attachHandleListeners(handle, el, bar) {
  handle.querySelector(".drag-grip").addEventListener("pointerdown", (event) => startDrag(event, el, bar));
  handle.querySelector(".edit-bar").addEventListener("click", () => new MacroBarsManager().render(true));
  handle.querySelector(".delete-bar").addEventListener("click", async () => {
    const bars = getBars().filter(b => b.id !== bar.id);
    await setBars(bars);
    renderAllBars();
  });
}

function startDrag(event, el, bar) {
  event.preventDefault();
  const startX = event.clientX;
  const startY = event.clientY;
  const startTop = bar.top;
  const startLeft = bar.left;

  function onMove(moveEvent) {
    const dx = moveEvent.clientX - startX;
    const dy = moveEvent.clientY - startY;
    el.style.left = `${startLeft + dx}px`;
    el.style.top = `${startTop + dy}px`;
  }

  async function onUp(upEvent) {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    const dx = upEvent.clientX - startX;
    const dy = upEvent.clientY - startY;
    const bars = getBars();
    const target = bars.find(b => b.id === bar.id);
    if (target) {
      target.top = startTop + dy;
      target.left = startLeft + dx;
      await setBars(bars);
    }
  }

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

/* -------------------------------------------- */
/*  Init                                         */
/* -------------------------------------------- */

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "bars", {
    scope: "client",
    config: false,
    type: Array,
    default: []
  });

  game.settings.registerMenu(MODULE_ID, "manager", {
    name: "Manage Macro Bars",
    label: "Manage Macro Bars",
    hint: "Add, edit, reposition, or remove floating macro bars.",
    icon: "fas fa-grip",
    type: MacroBarsManager,
    restricted: false
  });
});

Hooks.once("ready", () => {
  renderAllBars();
});

Hooks.on("getSceneControlButtons", (controls) => {
  const targetControl = controls.notes || controls.tokens;
  if (!targetControl) return;
  targetControl.tools.macroBars = {
    name: "macroBars",
    title: "Manage Macro Bars",
    icon: "fas fa-grip",
    visible: true,
    button: true,
    onClick: () => new MacroBarsManager().render(true)
  };
});

Hooks.on("updateUser", (user, change) => {
  if (user.id === game.user.id && ("hotbar" in (change ?? {}))) renderAllBars();
});

for (const hook of ["createMacro", "updateMacro", "deleteMacro"]) {
  Hooks.on(hook, () => renderAllBars());
}

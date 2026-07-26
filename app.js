const $ = (id) => document.getElementById(id);

const sample = {
  version: 5,
  title: "Happy Birthday, Pookie!",
  faviconUrl: "https://cdn-icons-png.flaticon.com/512/18749/18749699.png",
  password: "blueheart",
  requirePassword: true,
  theme: "blue",
  accent: "#356fd1",
  backgroundImage: "",
  effects: { shape: "heart", image: "", mode: "rain", opacity: 68, size: 34, life: 8, count: 22 },
  pages: [
    { type: "welcome", title: "Happy Birthday! 💙", avatar: "", text: "(｡_｡)\nClick the next button!!", button: "Next!! ^w^", buttonStyle: defaultButtonStyle() },
    { type: "choice", title: "Do you want to open it?", image: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=700&q=80", yes: "Open it", no: "No ty", retry: "Давай попробуем снова", retryButton: "Again", yesStyle: defaultButtonStyle(), noStyle: ghostButtonStyle(), retryStyle: defaultButtonStyle() },
    { type: "letter", title: "I wrote a letter for you...", body: "Happy birthday! I am so glad I got to meet you. Thank you for making ordinary days warmer.\n\nYou deserve the softest, brightest, most wonderful day.", authors: [{ name: "From Alex", photo: "" }] },
    { type: "memories", title: "Our Memories :3", photos: [
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80"
    ] },
    { type: "music", title: "A Song Just For You", youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", song: "Your song", artist: "A tiny dedication", note: "This song reminds me of you." },
    { type: "songs", title: "Songs For You", songs: [{ title: "First song", artist: "", url: "" }], note: "Press play when you are ready." },
    defaults("custom")
  ]
};

let state = JSON.parse(localStorage.getItem("wishStudioState") || "null");
if (!state || state.version !== sample.version) state = structuredClone(sample);
state.effects.image ||= "";
state.faviconUrl ||= sample.faviconUrl;
let active = 0;
let appMode = "edit";
let previewSize = "phone";
let selectedElement = null;
let allowPreviewEdit = false;
let customFullscreen = false;

const icons = { welcome: "♡", letter: "✉", memories: "▧", music: "♪", songs: "♫", choice: "?", custom: "✦" };
const labels = { welcome: "Приветствие", letter: "Поздравление", memories: "Воспоминания", music: "Музыка", songs: "Песни", choice: "Интерактив", custom: "Кастомная" };

function save() {
  localStorage.setItem("wishStudioState", JSON.stringify(state));
}

function bindProject() {
  $("projectTitle").value = state.title;
  $("faviconUrl").value = state.faviconUrl || "";
  $("sitePassword").value = state.password;
  $("requirePassword").checked = state.requirePassword;
  $("themeSelect").value = state.theme;
  $("accentColor").value = state.accent;
  $("backgroundImage").value = state.backgroundImage;
  $("particleShape").value = state.effects.shape;
  $("particleImage").value = state.effects.image || "";
  $("spawnMode").value = state.effects.mode;
  $("particleOpacity").value = state.effects.opacity;
  $("particleSize").value = state.effects.size;
  $("particleLife").value = state.effects.life;
  $("particleCount").value = state.effects.count;

  ["projectTitle", "faviconUrl", "sitePassword", "backgroundImage", "particleImage"].forEach((id) => $(id).oninput = updateProject);
  $("requirePassword").onchange = updateProject;
  ["themeSelect", "accentColor", "particleShape", "spawnMode", "particleOpacity", "particleSize", "particleLife", "particleCount"].forEach((id) => $(id).oninput = updateProject);
  $("editMode").onclick = () => setAppMode("edit");
  $("viewMode").onclick = () => setAppMode("view");
  $("phonePreview").onclick = () => setPreviewSize("phone");
  $("desktopPreview").onclick = () => setPreviewSize("desktop");
  $("customFullscreen").onclick = () => setCustomFullscreen(!customFullscreen);
  $("allowPreviewEdit").onchange = () => {
    allowPreviewEdit = $("allowPreviewEdit").checked;
    renderPreview();
  };
  $("stopServer").onclick = () => stopServer();
  window.addEventListener("message", handlePreviewMessage);
  window.addEventListener("beforeunload", () => {
    if (location.protocol === "http:") navigator.sendBeacon("/shutdown");
  });
}

function updateProject() {
  state.title = $("projectTitle").value;
  state.faviconUrl = $("faviconUrl").value;
  state.password = $("sitePassword").value;
  state.requirePassword = $("requirePassword").checked;
  state.theme = $("themeSelect").value;
  state.accent = $("accentColor").value;
  state.backgroundImage = $("backgroundImage").value;
  state.effects = {
    shape: $("particleShape").value,
    image: $("particleImage").value,
    mode: $("spawnMode").value,
    opacity: +$("particleOpacity").value,
    size: +$("particleSize").value,
    life: +$("particleLife").value,
    count: +$("particleCount").value
  };
  save();
  render();
}

function setAppMode(mode) {
  appMode = mode;
  $("contentGrid").classList.toggle("view-only", mode === "view");
  $("editMode").classList.toggle("active", mode === "edit");
  $("viewMode").classList.toggle("active", mode === "view");
}

function setPreviewSize(size) {
  previewSize = size;
  $("previewDevice").className = `device ${size}`;
  $("phonePreview").classList.toggle("active", size === "phone");
  $("desktopPreview").classList.toggle("active", size === "desktop");
}

function setCustomFullscreen(enabled) {
  customFullscreen = enabled;
  document.body.classList.toggle("custom-fullscreen", enabled);
  $("customFullscreen").classList.toggle("active", enabled);
  $("customFullscreen").textContent = enabled ? "Обычный режим" : "Во весь экран";
}

function render() {
  selectedElement = null;
  renderPages();
  renderEditor();
  renderPreview();
}

function renderPages() {
  $("pagesList").innerHTML = state.pages.map((p, i) => `
    <button class="page-item ${i === active ? "active" : ""}" data-index="${i}">
      <span class="page-icon">${icons[p.type]}</span>
      <span>${escapeHtml(p.title || labels[p.type])}<br><small>${labels[p.type]}</small></span>
    </button>`).join("");
  document.querySelectorAll(".page-item").forEach((btn) => btn.onclick = () => { active = +btn.dataset.index; render(); });
  const page = state.pages[active];
  $("currentPageName").textContent = page?.title || "Страница";
  $("pageCounter").textContent = ` · ${active + 1} из ${state.pages.length}`;
}

function renderEditor() {
  const page = state.pages[active];
  $("pageType").value = page.type;
  $("pageType").onchange = () => changeType($("pageType").value);
  const common = `<label>Заголовок <input data-key="title" value="${attr(page.title || "")}"></label>`;
  const forms = {
    welcome: `${common}<label>Аватар / картинка <input data-key="avatar" value="${attr(page.avatar || "")}" placeholder="https://..."></label><label>Текст <textarea data-key="text">${escapeHtml(page.text || "")}</textarea></label><label>Текст кнопки <input data-key="button" value="${attr(page.button || "Дальше")}"></label>${buttonStyleEditor("buttonStyle", page.buttonStyle ||= defaultButtonStyle(), "Кнопка")}`,
    letter: `${common}<label>Текст поздравления <textarea data-key="body">${escapeHtml(page.body || "")}</textarea></label>${authorsEditor(page)}`,
    memories: `${common}${listEditor("photos", page.photos || [], "URL фото")}`,
    music: `${common}<label>Ссылка на YouTube / VK Видео / аудио или видеофайл <input data-key="url" value="${attr(page.url || page.youtube || "")}" placeholder="https://..."></label><div class="field-row"><label>Песня <input data-key="song" value="${attr(page.song || "")}"></label><label>Автор <input data-key="artist" value="${attr(page.artist || "")}"></label></div><label>Подпись <textarea data-key="note">${escapeHtml(page.note || "")}</textarea></label>`,
    songs: `${common}${songsEditor(page)}<label>Подпись <textarea data-key="note">${escapeHtml(page.note || "")}</textarea></label>`,
    choice: `${common}<label>Картинка <input data-key="image" value="${attr(page.image || "")}"></label><div class="field-row"><label>Да <input data-key="yes" value="${attr(page.yes || "Открыть")}"></label><label>Нет <input data-key="no" value="${attr(page.no || "Нет")}"></label></div><label>Текст страницы после отказа <textarea data-key="retry">${escapeHtml(page.retry || "")}</textarea></label><label>Текст кнопки повтора <input data-key="retryButton" value="${attr(page.retryButton || "Again")}"></label>${buttonStyleEditor("yesStyle", page.yesStyle ||= defaultButtonStyle(), "Кнопка Да")}${buttonStyleEditor("noStyle", page.noStyle ||= ghostButtonStyle(), "Кнопка Нет")}${buttonStyleEditor("retryStyle", page.retryStyle ||= defaultButtonStyle(), "Кнопка Again")}`,
    custom: customEditor(page)
  };
  $("pageEditor").innerHTML = forms[page.type];
  $("pageEditor").querySelectorAll("[data-key]").forEach((el) => el.oninput = () => { page[el.dataset.key] = el.value; save(); renderPages(); renderPreview(); });
  $("pageEditor").querySelectorAll("[data-button-style]").forEach((el) => el.oninput = () => {
    const [styleKey, prop] = el.dataset.buttonStyle.split(".");
    page[styleKey][prop] = el.type === "number" || el.type === "range" ? +el.value : el.value;
    save();
    renderPreview();
  });
  bindListButtons(page);
  renderPreviewInspector(page);
  if (page.type === "custom") bindCustomEditor(page);
}

function customEditor(page) {
  page.elements ||= defaultElements();
  const selected = page.elements.find((item) => item.id === selectedElement) || page.elements[0];
  selectedElement ||= selected?.id || null;
  return `
    <label>Заголовок <input data-key="title" value="${attr(page.title || "")}"></label>
    <div class="tool-row">
      <button class="small" data-add-element="text">+ Текст</button>
      <button class="small" data-add-element="image">+ Фото</button>
      <button class="small" data-add-element="music">+ Музыка</button>
      <button class="small" data-add-element="video">+ Видео</button>
      <button class="small" data-add-element="button">+ Кнопка</button>
      <button class="small" data-add-element="heart">+ Сердце</button>
    </div>
    <div class="custom-builder">
      <div id="visualCanvas" class="visual-canvas">
        ${page.elements.map((item) => canvasElement(item, item.id === selectedElement)).join("")}
      </div>
    </div>`;
}

function renderPreviewInspector(page) {
  const inspector = $("previewInspector");
  if (page.type !== "custom") {
    inspector.innerHTML = "";
    inspector.classList.remove("visible");
    setCustomFullscreen(false);
    return;
  }
  page.elements ||= defaultElements();
  const selected = page.elements.find((item) => item.id === selectedElement) || page.elements[0];
  selectedElement ||= selected?.id || null;
  inspector.classList.add("visible");
  inspector.innerHTML = `
    <div class="panel-title"><h2>Свойства элемента</h2></div>
    ${selected ? elementInspector(selected) : "<p class=\"hint\">Добавьте элемент из списка выше.</p>"}`;
}

function buttonStyleEditor(key, style, title) {
  return `
    <details class="style-details">
      <summary>${title}</summary>
      <div class="field-row"><label>Текст <input data-button-style="${key}.color" type="color" value="${attr(style.color)}"></label><label>Фон <input data-button-style="${key}.background" type="color" value="${attr(style.background)}"></label></div>
      <div class="field-row"><label>Обводка <input data-button-style="${key}.borderColor" type="color" value="${attr(style.borderColor)}"></label><label>Толщина <input data-button-style="${key}.borderWidth" type="number" min="0" max="12" value="${style.borderWidth}"></label></div>
      <div class="field-row"><label>Скругление <input data-button-style="${key}.radius" type="number" min="0" max="60" value="${style.radius}"></label><label>Прозрачность <input data-button-style="${key}.opacity" type="range" min="10" max="100" value="${style.opacity}"></label></div>
    </details>`;
}

function canvasElement(item, activeItem) {
  normalizeElement(item);
  const style = elementStyle(item);
  const content = customElementContent(item);
  return `<div class="canvas-item ${activeItem ? "selected" : ""} ${item.kind}" data-element="${item.id}" style="${style}">${content}</div>`;
}

function customElementContent(item) {
  if (item.kind === "image") return `<img src="${attr(item.src)}" alt="">`;
  if (item.kind === "button") return `<button type="button">${escapeHtml(item.text)}</button>`;
  if (item.kind === "music") return `<div>♪<br>${escapeHtml(item.text || "Музыка")}</div>`;
  if (item.kind === "video") return `<div>▶<br>${escapeHtml(item.text || "Видео")}</div>`;
  return `<div>${escapeHtml(item.text).replace(/\n/g, "<br>")}</div>`;
}

function elementInspector(item) {
  const textField = `<label>${item.kind === "music" ? "Название / подпись" : item.kind === "video" ? "Подпись" : "Текст"} <textarea data-element-field="text">${escapeHtml(item.text || "")}</textarea></label>`;
  const mediaField = item.kind === "music" || item.kind === "video"
    ? `<label>Ссылка на ${item.kind === "music" ? "YouTube / VK Видео / аудио или видеофайл" : "YouTube / VK Видео / видеофайл"} <input data-element-field="url" value="${attr(item.url || "")}" placeholder="https://..."></label>`
    : "";
  return `
    <div class="field-row"><label>X, % <input data-element-field="x" type="number" min="0" max="100" value="${item.x}"></label><label>Y, % <input data-element-field="y" type="number" min="0" max="100" value="${item.y}"></label></div>
    <div class="field-row"><label>Ширина, % <input data-element-field="w" type="number" min="5" max="100" value="${item.w}"></label><label>Высота, % <input data-element-field="h" type="number" min="5" max="100" value="${item.h}"></label></div>
    <div class="field-row"><label>Размер текста <input data-element-field="font" type="number" min="10" max="80" value="${item.font}"></label><label>Слой <input data-element-field="z" type="number" min="1" max="20" value="${item.z}"></label></div>
    <label>Прозрачность <input data-element-field="opacity" type="range" min="10" max="100" value="${item.opacity}"></label>
    <div class="field-row"><label>Цвет текста <input data-element-field="color" type="color" value="${attr(item.color)}"></label><label>Заливка <input data-element-field="background" type="color" value="${attr(item.background)}"></label></div>
    <label class="toggle-row"><input data-element-field="transparentBg" type="checkbox" ${item.transparentBg ? "checked" : ""}><span>Прозрачная заливка</span></label>
    <div class="field-row"><label>Обводка <input data-element-field="borderColor" type="color" value="${attr(item.borderColor)}"></label><label>Толщина <input data-element-field="borderWidth" type="number" min="0" max="16" value="${item.borderWidth}"></label></div>
    <label>Скругление <input data-element-field="radius" type="number" min="0" max="80" value="${item.radius}"></label>
    ${item.kind === "image" ? `<label>URL изображения <input data-element-field="src" value="${attr(item.src)}" placeholder="https://..."></label>` : `${mediaField}${textField}`}
    <button class="small danger" data-delete-element>Удалить элемент</button>`;
}

function bindCustomEditor(page) {
  const canvas = $("visualCanvas");
  canvas.querySelectorAll("[data-element]").forEach((node) => {
    node.onpointerdown = (event) => startDrag(event, page, node.dataset.element);
    node.onclick = () => { selectedElement = node.dataset.element; renderEditor(); };
  });
  $("pageEditor").querySelectorAll("[data-add-element]").forEach((btn) => btn.onclick = () => {
    const item = makeElement(btn.dataset.addElement);
    page.elements.push(item);
    selectedElement = item.id;
    save();
    renderEditor();
    renderPreview();
  });
  document.querySelectorAll("[data-element-field]").forEach((field) => field.oninput = () => {
    const item = page.elements.find((x) => x.id === selectedElement);
    const key = field.dataset.elementField;
    item[key] = field.type === "checkbox" ? field.checked : field.type === "number" || field.type === "range" ? +field.value : field.value;
    save();
    updateCanvasElement(item);
    renderPreview();
  });
  document.querySelector("[data-delete-element]")?.addEventListener("click", () => {
    page.elements = page.elements.filter((x) => x.id !== selectedElement);
    selectedElement = page.elements[0]?.id || null;
    save();
    renderEditor();
    renderPreview();
  });
}

function startDrag(event, page, id) {
  const item = page.elements.find((x) => x.id === id);
  selectedElement = id;
  const canvas = $("visualCanvas");
  const rect = canvas.getBoundingClientRect();
  const offsetX = event.clientX - rect.left - rect.width * item.x / 100;
  const offsetY = event.clientY - rect.top - rect.height * item.y / 100;
  event.currentTarget.setPointerCapture(event.pointerId);
  event.currentTarget.onpointermove = (move) => {
    item.x = clamp(Math.round((move.clientX - rect.left - offsetX) / rect.width * 100), 0, 100 - item.w);
    item.y = clamp(Math.round((move.clientY - rect.top - offsetY) / rect.height * 100), 0, 100 - item.h);
    updateCanvasElement(item);
    save();
    renderPreview();
  };
  event.currentTarget.onpointerup = () => renderEditor();
}

function updateCanvasElement(item) {
  const node = document.querySelector(`[data-element="${item.id}"]`);
  if (!node) return;
  normalizeElement(item);
  node.style.left = `${item.x}%`;
  node.style.top = `${item.y}%`;
  node.style.width = `${item.w}%`;
  node.style.height = `${item.h}%`;
  node.style.fontSize = `${item.font}px`;
  node.style.color = item.color;
  node.style.background = item.transparentBg ? "transparent" : item.background;
  node.style.borderColor = item.borderColor;
  node.style.borderWidth = `${item.borderWidth}px`;
  node.style.borderStyle = "solid";
  node.style.borderRadius = `${item.radius}px`;
  node.style.opacity = item.opacity / 100;
  node.style.zIndex = item.z;
  if (item.kind === "image") node.innerHTML = `<img src="${attr(item.src)}" alt="">`;
  if (item.kind === "button") node.innerHTML = `<button type="button">${escapeHtml(item.text)}</button>`;
  if (item.kind === "music" || item.kind === "video") node.innerHTML = customElementContent(item);
  if (item.kind === "text" || item.kind === "heart") node.innerHTML = `<div>${escapeHtml(item.text).replace(/\n/g, "<br>")}</div>`;
}

function authorsEditor(page) {
  page.authors ||= [];
  return `<div class="repeat-list">${page.authors.map((a, i) => `<div class="repeat-item"><div class="repeat-head"><strong>Автор ${i + 1}</strong><button class="small" data-remove-author="${i}">Удалить</button></div><label>Имя <input data-author="${i}" data-field="name" value="${attr(a.name || "")}"></label><label>Фото <input data-author="${i}" data-field="photo" value="${attr(a.photo || "")}" placeholder="Можно оставить пустым"></label></div>`).join("")}</div><button class="small" data-add-author>Добавить автора</button>`;
}

function listEditor(key, list, placeholder) {
  return `<div class="repeat-list">${list.map((v, i) => `<div class="repeat-item"><div class="repeat-head"><strong>${placeholder} ${i + 1}</strong><button class="small" data-remove-list="${key}:${i}">Удалить</button></div><input data-list="${key}:${i}" value="${attr(v)}" placeholder="https://..."></div>`).join("")}</div><button class="small" data-add-list="${key}">Добавить</button>`;
}

function songsEditor(page) {
  page.songs ||= [{ title: "", artist: "", url: "" }];
  return `<div class="repeat-list">${page.songs.map((song, i) => `
    <div class="repeat-item">
      <div class="repeat-head"><strong>Песня ${i + 1}</strong><button class="small" data-remove-song="${i}">Удалить</button></div>
      <label>Название <input data-song="${i}" data-field="title" value="${attr(song.title || "")}"></label>
      <label>Исполнитель <input data-song="${i}" data-field="artist" value="${attr(song.artist || "")}"></label>
      <label>Ссылка на аудиофайл <input data-song="${i}" data-field="url" value="${attr(song.url || "")}" placeholder="https://.../song.mp3"></label>
    </div>`).join("")}</div><button class="small" data-add-song>Добавить песню</button>`;
}


function bindListButtons(page) {
  $("pageEditor").querySelectorAll("[data-author]").forEach((el) => el.oninput = () => { page.authors[+el.dataset.author][el.dataset.field] = el.value; save(); renderPreview(); });
  $("pageEditor").querySelectorAll("[data-list]").forEach((el) => el.oninput = () => { const [k, i] = el.dataset.list.split(":"); page[k][+i] = el.value; save(); renderPreview(); });
  $("pageEditor").querySelectorAll("[data-song]").forEach((el) => el.oninput = () => { page.songs[+el.dataset.song][el.dataset.field] = el.value; save(); renderPreview(); });
  $("pageEditor").querySelector("[data-add-author]")?.addEventListener("click", () => { page.authors.push({ name: "Автор", photo: "" }); save(); render(); });
  $("pageEditor").querySelectorAll("[data-remove-author]").forEach((b) => b.onclick = () => { page.authors.splice(+b.dataset.removeAuthor, 1); save(); render(); });
  $("pageEditor").querySelector("[data-add-list]")?.addEventListener("click", (e) => { page[e.target.dataset.addList].push(""); save(); render(); });
  $("pageEditor").querySelectorAll("[data-remove-list]").forEach((b) => b.onclick = () => { const [k, i] = b.dataset.removeList.split(":"); page[k].splice(+i, 1); save(); render(); });
  $("pageEditor").querySelector("[data-add-song]")?.addEventListener("click", () => { page.songs.push({ title: "", artist: "", url: "" }); save(); render(); });
  $("pageEditor").querySelectorAll("[data-remove-song]").forEach((b) => b.onclick = () => { page.songs.splice(+b.dataset.removeSong, 1); save(); render(); });
}

function changeType(type) {
  state.pages[active] = defaults(type);
  save();
  render();
}

function defaults(type) {
  return {
    welcome: { type, title: "С праздником!", avatar: "", text: "Нажми кнопку, я кое-что приготовил(а).", button: "Дальше", buttonStyle: defaultButtonStyle() },
    letter: { type, title: "Поздравление", body: "Твой текст поздравления...", authors: [{ name: "От меня", photo: "" }] },
    memories: { type, title: "Наши воспоминания", photos: [""] },
    music: { type, title: "Песня для тебя", url: "", youtube: "", song: "", artist: "", note: "" },
    songs: { type, title: "Песни для тебя", songs: [{ title: "", artist: "", url: "" }], note: "" },
    choice: { type, title: "Откроешь?", image: "", yes: "Открыть", no: "Нет", retry: "Давай попробуем снова", retryButton: "Again", yesStyle: defaultButtonStyle(), noStyle: ghostButtonStyle(), retryStyle: defaultButtonStyle() },
    custom: { type, title: "Кастомная страница", elements: defaultElements() }
  }[type];
}

function defaultButtonStyle() {
  return { color: "#ffffff", background: "#356fd1", borderColor: "#2d61bd", borderWidth: 1, radius: 999, opacity: 100 };
}

function ghostButtonStyle() {
  return { color: "#526071", background: "#ffffff", borderColor: "#d7e0ef", borderWidth: 1, radius: 999, opacity: 82 };
}

function buttonStyle(style) {
  style ||= defaultButtonStyle();
  return `color:${style.color};background:${style.background};border-color:${style.borderColor};border-width:${style.borderWidth}px;border-radius:${style.radius}px;opacity:${style.opacity / 100}`;
}

function normalizeElement(item) {
  item.background ||= "#ffffff";
  item.borderColor ||= "#dce4f2";
  item.borderWidth ??= 0;
  item.radius ??= item.kind === "image" ? 14 : 8;
  item.transparentBg ??= true;
}

function elementStyle(item) {
  normalizeElement(item);
  return `left:${item.x}%;top:${item.y}%;width:${item.w}%;height:${item.h}%;font-size:${item.font}px;color:${item.color};background:${item.transparentBg ? "transparent" : item.background};border:${item.borderWidth}px solid ${item.borderColor};border-radius:${item.radius}px;opacity:${item.opacity / 100};z-index:${item.z};`;
}

function defaultElements() {
  return [
    { id: uid(), kind: "text", text: "Твоя особенная страница", x: 12, y: 12, w: 76, h: 12, font: 30, color: "#356fd1", opacity: 100, z: 2 },
    { id: uid(), kind: "text", text: "Перетаскивай элементы, меняй размер, цвет и прозрачность.", x: 12, y: 28, w: 76, h: 18, font: 17, color: "#33415f", opacity: 100, z: 2 },
    { id: uid(), kind: "heart", text: "♡", x: 40, y: 54, w: 20, h: 14, font: 64, color: "#f06b9a", opacity: 80, z: 1 }
  ];
}

function makeElement(kind) {
  const base = { id: uid(), kind, x: 18, y: 20, w: 42, h: 14, font: 20, color: state.accent, background: "#ffffff", transparentBg: true, borderColor: "#dce4f2", borderWidth: 0, radius: 8, opacity: 100, z: 3 };
  if (kind === "image") return { ...base, src: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=500&q=80", w: 38, h: 24 };
  if (kind === "button") return { ...base, text: "Нажми меня", w: 36, h: 10 };
  if (kind === "music") return { ...base, text: "Музыка", url: "", w: 62, h: 14 };
  if (kind === "video") return { ...base, text: "Видео", url: "", w: 70, h: 28 };
  if (kind === "heart") return { ...base, text: "♡", font: 58, w: 18, h: 14, opacity: 80, color: "#f06b9a" };
  return { ...base, text: "Новый текст", w: 56, h: 14 };
}

function renderPreview() {
  $("previewFrame").srcdoc = buildSite({ mode: "plain", data: state, preview: true, startPage: active, editable: allowPreviewEdit });
}

function buildSite(config) {
  const boot = JSON.stringify(config).replace(/</g, "\\u003c");
  const data = config.data || config.publicData || state;
  const favicon = data.faviconUrl ? `<link rel="icon" href="${attr(data.faviconUrl)}">` : "";
  return `<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(data.title || state.title)}</title>${favicon}<style>${siteCss()}</style></head><body><div id="app"></div><script>window.WISH_BOOT=${boot};<\/script><script>${siteJs()}<\/script></body></html>`;
}

async function encryptedBuild(data) {
  if (!data.requirePassword || !data.password) return buildSite({ mode: "plain", data, preview: false, startPage: 0 });
  const publicData = { title: data.title, faviconUrl: data.faviconUrl, theme: data.theme, accent: data.accent, backgroundImage: data.backgroundImage, effects: data.effects };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(data.password, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  return buildSite({ mode: "encrypted", publicData, cipher: b64(encrypted), salt: b64(salt), iv: b64(iv), preview: false, startPage: 0 });
}

function handlePreviewMessage(event) {
  if (!event.data || event.data.type !== "wish-custom-update") return;
  const page = state.pages[event.data.pageIndex];
  const item = page?.elements?.find((x) => x.id === event.data.element.id);
  if (!item) return;
  Object.assign(item, event.data.element);
  save();
  if (page.type === "custom" && event.data.pageIndex === active) renderEditor();
}

function stopServer() {
  fetch("/shutdown", { method: "POST" }).finally(() => {
    document.body.innerHTML = "<div class=\"shutdown-screen\"><h1>Wish Studio остановлен</h1><p>Окно можно закрыть.</p></div>";
  });
}

async function deriveKey(password, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

function b64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function siteCss() {
  return `
*{box-sizing:border-box}body{margin:0;min-height:100vh;font-family:Inter,system-ui,sans-serif;color:#17223a;overflow:hidden}.site{min-height:100vh;position:relative;display:grid;place-items:center;padding:28px;background:var(--bg)}.blue{--bg:linear-gradient(145deg,#edf7ff,#f8fbff 52%,#f3efff)}.pink{--bg:linear-gradient(145deg,#fff0f4,#fff8fb 55%,#f0f7ff)}.mint{--bg:linear-gradient(145deg,#effff8,#f8fffd 55%,#eef4ff)}.night{--bg:linear-gradient(145deg,#17213c,#26375c 55%,#3d315e);color:#f8fbff}.bg-img{position:absolute;inset:0;background:center/cover no-repeat;opacity:.18}.particle{position:absolute;pointer-events:none;animation:fall var(--life) linear forwards;color:var(--accent);opacity:var(--op);font-size:var(--size);filter:drop-shadow(0 8px 10px rgba(69,96,150,.16));will-change:transform,opacity}.particle img{width:1em;height:1em;object-fit:contain}.float{animation-name:floatUp}.pop{animation:pop var(--life) ease-out forwards}@keyframes fall{to{transform:translate3d(var(--drift),110vh,0) rotate(45deg);opacity:0}}@keyframes floatUp{to{transform:translate3d(var(--drift),-120vh,0) rotate(-35deg);opacity:0}}@keyframes pop{0%{transform:scale(.2);opacity:0}15%{opacity:var(--op)}100%{transform:scale(1.25);opacity:0}}.card{width:min(92vw,620px);text-align:center;animation:enter .55s ease both;position:relative;z-index:1}.sheet{background:rgba(255,255,255,.78);border:1px solid rgba(210,222,240,.9);border-radius:8px;box-shadow:0 20px 55px rgba(57,82,125,.16);padding:28px;text-align:left}.night .sheet{background:rgba(255,255,255,.12)}h1{color:var(--accent);font-size:clamp(28px,7vw,42px);letter-spacing:0;margin:0 0 22px}h2{margin:18px 0 4px}p{line-height:1.7}.avatar{width:180px;height:180px;border-radius:50%;object-fit:cover;background:#dbe8ff;margin:0 auto 22px;box-shadow:0 18px 50px rgba(61,87,135,.18)}.avatar.empty{display:grid;place-items:center;color:var(--accent);font-size:68px}button{min-height:44px;border-radius:999px;border:1px solid rgba(44,82,153,.3);padding:0 24px;margin:14px 6px 0;background:linear-gradient(#5b8be4,#3369c9);color:white;font-weight:700;box-shadow:0 10px 25px rgba(48,96,190,.28);cursor:pointer}.ghost{background:rgba(255,255,255,.72);color:#526071}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.photo{aspect-ratio:1;object-fit:cover;width:100%;background:#fff;border:10px solid #fff;box-shadow:0 10px 25px rgba(40,60,100,.16);transform:rotate(var(--r))}.video{width:100%;aspect-ratio:16/9;border:0;border-radius:8px;box-shadow:0 14px 35px rgba(40,60,100,.22);background:#000}.media-link{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 24px;border-radius:999px;background:linear-gradient(#5b8be4,#3369c9);color:#fff;text-decoration:none;font-weight:700;box-shadow:0 10px 25px rgba(48,96,190,.28)}.song-list{display:grid;gap:12px;text-align:left}.song-card{background:rgba(255,255,255,.78);border:1px solid rgba(210,222,240,.9);border-radius:8px;padding:14px;box-shadow:0 12px 30px rgba(40,60,100,.12)}.song-card h2{margin:0 0 4px}.song-card p{margin:0 0 10px;color:#526071}.song-card audio{width:100%}.authors{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:18px}.author{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.7);border-radius:999px;padding:6px 12px}.author img{width:34px;height:34px;border-radius:50%;object-fit:cover}.custom-stage{position:relative;width:min(92vw,620px);height:min(74vh,720px);min-height:520px}.custom-el{position:absolute;display:grid;place-items:center;text-align:center;overflow:hidden;white-space:pre-wrap}.custom-el.image img{width:100%;height:100%;object-fit:cover;border-radius:14px;box-shadow:0 18px 45px rgba(40,60,100,.18)}.custom-el iframe,.custom-el video{width:100%;height:100%;border:0;border-radius:inherit;background:#000}.custom-el audio{width:96%}.custom-el .media-link{width:96%;height:auto;min-height:44px;padding:0 14px}.custom-el.button button{width:100%;height:100%;margin:0}.custom-el.heart{line-height:1}.nav{margin-top:24px;text-align:center}.progress{position:fixed;left:20px;right:20px;bottom:16px;height:5px;background:rgba(105,128,165,.18);border-radius:999px;z-index:2}.bar{height:100%;border-radius:inherit;background:var(--accent);transition:.25s}.lock{position:fixed;inset:0;display:grid;place-items:center;background:var(--bg);z-index:5;padding:24px}.lock-box{width:min(390px,92vw);background:rgba(255,255,255,.84);border-radius:8px;padding:24px;box-shadow:0 20px 60px rgba(40,60,100,.2);text-align:center}.lock input{width:100%;min-height:44px;border:1px solid #d8e2f1;border-radius:8px;padding:0 12px}.error{color:#c83f54;min-height:24px}@keyframes enter{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}@media(max-width:620px){.grid{grid-template-columns:repeat(2,1fr)}.sheet{padding:22px}.site{padding:20px}.custom-stage{min-height:560px}}`;
}

function siteJs() {
  return `
const boot=window.WISH_BOOT;
let data=boot.data||boot.publicData;
let i=boot.startPage||0;
let retryMode=false;
const root=document.getElementById('app');
const esc=s=>String(s||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
function bs(s){s=s||{};return 'color:'+(s.color||'#fff')+';background:'+(s.background||'#356fd1')+';border-color:'+(s.borderColor||'#2d61bd')+';border-width:'+((s.borderWidth??1))+'px;border-radius:'+((s.radius??999))+'px;opacity:'+((s.opacity??100)/100)}
function es(el){return 'left:'+el.x+'%;top:'+el.y+'%;width:'+el.w+'%;height:'+el.h+'%;font-size:'+el.font+'px;color:'+el.color+';background:'+(el.transparentBg?'transparent':(el.background||'#fff'))+';border:'+((el.borderWidth??0))+'px solid '+(el.borderColor||'#dce4f2')+';border-radius:'+((el.radius??8))+'px;opacity:'+(el.opacity/100)+';z-index:'+el.z}
async function key(p,s){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:150000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['decrypt'])}
async function decrypt(){const p=document.getElementById('pw').value;try{const k=await key(p,bytes(boot.salt));const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(boot.iv)},k,bytes(boot.cipher));data=JSON.parse(new TextDecoder().decode(raw));i=0;render()}catch(e){document.getElementById('err').textContent='Пароль не подходит'}}
function yt(u){try{const x=new URL(u);if(x.hostname.includes('youtu.be'))return x.pathname.split('/').filter(Boolean)[0]||'';if(x.searchParams.get('v'))return x.searchParams.get('v');const p=x.pathname.split('/').filter(Boolean);const n=p.findIndex(v=>['embed','shorts','live'].includes(v));return n>=0?p[n+1]||'':''}catch(e){const m=(u||'').match(/(?:v=|youtu\\.be\\/|embed\\/|shorts\\/|live\\/)([\\w-]{6,})/);return m?m[1]:''}}
function vk(u){try{const x=new URL(u);const path=x.pathname.split('/').filter(Boolean).join('/');const raw=(x.searchParams.get('z')||path).match(/video-?\\d+_\\d+/);return raw?raw[0]:''}catch(e){const m=(u||'').match(/video-?\\d+_\\d+/);return m?m[0]:''}}
function ext(u){return (String(u).split('?')[0].split('#')[0].match(/\\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||''}
function ytf(id,cls){if(!boot.preview&&location.protocol!=='http:'&&location.protocol!=='https:')return '<a class="media-link" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+encodeURIComponent(id)+'">Посмотреть видео на YouTube</a>';const origin=location.origin&&location.origin!=='null'?encodeURIComponent(location.origin):'';return '<iframe class="'+cls+'" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="origin-when-cross-origin" allowfullscreen src="https://www.youtube.com/embed/'+encodeURIComponent(id)+'?rel=0&playsinline=1'+(origin?'&origin='+origin:'')+'"></iframe>'}
function vkf(id,cls){return '<iframe class="'+cls+'" loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen src="https://vk.com/video_ext.php?oid='+encodeURIComponent(id.split('_')[0].replace('video',''))+'&id='+encodeURIComponent(id.split('_')[1])+'&hd=2"></iframe>'}
function media(u,kind,cls){u=String(u||'').trim();if(!u)return '';const y=yt(u);if(y)return ytf(y,cls||'video');const v=vk(u);if(v)return vkf(v,cls||'video');const e=ext(u);if(kind==='audio'||['mp3','ogg','wav','m4a','aac','flac'].includes(e))return '<audio controls preload="metadata" src="'+esc(u)+'"></audio>';return '<video class="'+(cls||'video')+'" controls playsinline preload="metadata" src="'+esc(u)+'"></video>'}
function send(el){if(!boot.preview||!boot.editable)return;parent.postMessage({type:'wish-custom-update',pageIndex:i,element:el},'*')}
function cc(el){if(el.kind==='image')return '<img src="'+esc(el.src)+'" alt="">';if(el.kind==='button')return '<button type="button">'+esc(el.text)+'</button>';if(el.kind==='music')return media(el.url,'audio','video')||esc(el.text||'Музыка');if(el.kind==='video')return media(el.url,'video','video')||esc(el.text||'Видео');return esc(el.text).replace(/\\n/g,'<br>')}
function custom(p){return '<div class="custom-stage '+(boot.editable?'editable':'')+'">'+(p.elements||[]).map(el=>'<div class="custom-el '+el.kind+'" data-id="'+el.id+'" style="'+es(el)+'">'+cc(el)+'</div>').join('')+'</div>'}
function page(p){let h='<div class="card">';if(p.type==='welcome')h+='<h1>'+esc(p.title)+'</h1>'+(p.avatar?'<img class="avatar" src="'+esc(p.avatar)+'">':'<div class="avatar empty">♡</div>')+'<p>'+esc(p.text).replace(/\\n/g,'<br>')+'</p>';if(p.type==='choice')h+='<h1>'+esc(p.title)+'</h1>'+(p.image?'<img class="avatar" src="'+esc(p.image)+'">':'')+'<div><button style="'+bs(p.yesStyle)+'" onclick="next()">'+esc(p.yes)+'</button><button class="ghost" style="'+bs(p.noStyle)+'" onclick="retry()">'+esc(p.no)+'</button></div>';if(p.type==='letter')h+='<h1>'+esc(p.title)+'</h1><div class="sheet"><p>'+esc(p.body).replace(/\\n/g,'<br>')+'</p></div><div class="authors">'+(p.authors||[]).map(a=>'<span class="author">'+(a.photo?'<img src="'+esc(a.photo)+'">':'♡')+' '+esc(a.name)+'</span>').join('')+'</div>';if(p.type==='memories')h+='<h1>'+esc(p.title)+'</h1><div class="grid">'+(p.photos||[]).filter(Boolean).map((x,n)=>'<img class="photo" style="--r:'+(n%2?2:-2)+'deg" src="'+esc(x)+'">').join('')+'</div>';if(p.type==='music'){h+='<h1>♪ '+esc(p.title)+'</h1>'+media(p.url||p.youtube,'video','video')+'<h2>'+esc(p.song)+'</h2><p>'+esc(p.artist)+'</p><p><em>'+esc(p.note)+'</em></p>'}if(p.type==='songs'){h+='<h1>♪ '+esc(p.title)+'</h1><div class="song-list">'+(p.songs||[]).filter(s=>s&&s.url).map((s,n)=>'<div class="song-card"><h2>'+esc(s.title||('Song '+(n+1)))+'</h2>'+(s.artist?'<p>'+esc(s.artist)+'</p>':'')+'<audio controls preload="metadata" src="'+esc(s.url)+'"></audio></div>').join('')+'</div>'+(p.note?'<p><em>'+esc(p.note)+'</em></p>':'')}if(p.type==='custom')h+=custom(p);if(p.type!=='choice')h+='<div class="nav"><button onclick="next()"> '+(i===data.pages.length-1?'Сначала':'Next →')+'</button></div>';return h+'</div>'}
function retry(){const p=data.pages[i];retryMode=true;root.innerHTML='<div class="site '+data.theme+'"><div class="card retry-card"><h1>'+esc(p.retry||'Давай попробуем снова').replace(/\\n/g,'<br>')+'</h1><button style="'+bs(p.retryStyle)+'" onclick="retryMode=false;render()">'+esc(p.retryButton||'Again')+'</button></div></div>';particles()}
function next(){retryMode=false;i=(i+1)%data.pages.length;render()}
function bindEdit(){if(!boot.preview||!boot.editable)return;document.querySelectorAll('.custom-el').forEach(n=>{const el=data.pages[i].elements.find(x=>x.id===n.dataset.id);n.ondblclick=()=>{if(el.kind==='image'){const v=prompt('URL изображения',el.src||'');if(v!==null){el.src=v;n.innerHTML='<img src="'+esc(v)+'" alt="">';send(el)}}else if(el.kind==='music'||el.kind==='video'){const v=prompt('URL медиа',el.url||'');if(v!==null){el.url=v;n.innerHTML=cc(el);send(el)}}else{const v=prompt('Текст элемента',el.text||'');if(v!==null){el.text=v;n.innerHTML=cc(el);send(el)}}};n.onpointerdown=e=>{if(['IFRAME','VIDEO','AUDIO','BUTTON'].includes(e.target.tagName))return;const st=data.pages[i].elements.find(x=>x.id===n.dataset.id);const stage=n.closest('.custom-stage').getBoundingClientRect();const ox=e.clientX-stage.left-stage.width*st.x/100,oy=e.clientY-stage.top-stage.height*st.y/100;n.setPointerCapture(e.pointerId);n.onpointermove=m=>{st.x=Math.max(0,Math.min(100-st.w,Math.round((m.clientX-stage.left-ox)/stage.width*100)));st.y=Math.max(0,Math.min(100-st.h,Math.round((m.clientY-stage.top-oy)/stage.height*100)));n.style.left=st.x+'%';n.style.top=st.y+'%';send(st)};n.onpointerup=()=>n.onpointermove=null}})}
function render(){root.className='site '+data.theme;root.style.setProperty('--accent',data.accent);root.innerHTML=(data.backgroundImage?'<div class="bg-img" style="background-image:url('+esc(data.backgroundImage)+')"></div>':'')+page(data.pages[i])+'<div class="progress"><div class="bar" style="width:'+((i+1)/data.pages.length*100)+'%"></div></div>';particles();bindEdit()}
function particles(){document.querySelectorAll('.particle').forEach(x=>x.remove());const chars={heart:'💙',star:'✦',spark:'✨',sticker:'♡'};for(let n=0;n<data.effects.count;n++){const e=document.createElement('span');e.className='particle';if(data.effects.mode==='random')e.classList.add('pop');if(data.effects.mode==='float')e.classList.add('float');e.innerHTML=data.effects.shape==='sticker'&&data.effects.image?'<img src="'+esc(data.effects.image)+'">':chars[data.effects.shape]||'♡';e.style.setProperty('--op',data.effects.opacity/100);e.style.setProperty('--size',data.effects.size*(.7+Math.random()*.7)+'px');e.style.setProperty('--life',data.effects.life*(.7+Math.random()*.7)+'s');e.style.setProperty('--drift',(Math.random()*160-80)+'px');e.style.left=Math.random()*100+'vw';e.style.top=data.effects.mode==='rain'?-15-Math.random()*80+'vh':data.effects.mode==='float'?100+Math.random()*30+'vh':Math.random()*95+'vh';root.appendChild(e)}}
function lock(){root.className='site '+data.theme;root.style.setProperty('--accent',data.accent);root.innerHTML='<div class="lock"><div class="lock-box"><h1>'+esc(data.title)+'</h1><p>Введите пароль, чтобы открыть поздравление</p><input id="pw" type="password" autocomplete="current-password"><button onclick="decrypt()">Открыть</button><p id="err" class="error"></p></div></div>'}
if(boot.mode==='encrypted'&&!boot.preview)lock();else render();`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function attr(s) {
  return escapeHtml(s).replace(/"/g, "&quot;");
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

$("addPage").onclick = () => { state.pages.push(defaults("letter")); active = state.pages.length - 1; save(); render(); };
$("deletePage").onclick = () => { if (state.pages.length > 1) { state.pages.splice(active, 1); active = Math.max(0, active - 1); save(); render(); } };
$("moveUp").onclick = () => { if (active > 0) { [state.pages[active - 1], state.pages[active]] = [state.pages[active], state.pages[active - 1]]; active--; save(); render(); } };
$("moveDown").onclick = () => { if (active < state.pages.length - 1) { [state.pages[active + 1], state.pages[active]] = [state.pages[active], state.pages[active + 1]]; active++; save(); render(); } };
$("exportSite").onclick = async () => {
  const html = await encryptedBuild(state);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "congratulation-site.html";
  a.click();
  URL.revokeObjectURL(a.href);
};

bindProject();
setAppMode(appMode);
setPreviewSize(previewSize);
render();

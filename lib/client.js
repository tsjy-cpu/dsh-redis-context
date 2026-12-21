window.__ModuleLoader__.load({id:"dsh-redis-context",factory:function(require){var module={exports:{}};var exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);
var React = __toESM(require("react"), 1);
var API = "/api/dsh-redis-context";
var ALL = "__all__";
var STYLE_ID = "dsh-redis-context/styles.css";
var MAX_CONTENT = 2e4;
var MAX_TTL = 31536e3;
async function post(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {})
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`\u670D\u52A1\u8FD4\u56DE\u5F02\u5E38\uFF08HTTP ${response.status}\uFF09`);
  }
  if (!response.ok && payload?.ok !== false) {
    throw new Error(`\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  }
  return payload;
}
function formatNumber(value) {
  const number = Number(value) || 0;
  return number.toLocaleString("zh-CN");
}
function formatAbsolute(iso) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString("zh-CN", { hour12: false });
}
function formatRelative(iso, now = Date.now()) {
  if (!iso) return "\u2014";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return String(iso);
  const diff = now - time;
  if (diff <= 0) return "\u521A\u521A";
  const seconds = Math.floor(diff / 1e3);
  if (seconds < 60) return "\u521A\u521A";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} \u5206\u949F\u524D`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} \u5C0F\u65F6\u524D`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} \u5929\u524D`;
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function formatTtl(seconds) {
  if (seconds === null || seconds === void 0) return "\u6C38\u4E45";
  if (seconds <= 0) return "\u5DF2\u8FC7\u671F";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  if (days > 0) return `${days} \u5929${hours > 0 ? ` ${hours} \u5C0F\u65F6` : ""}`;
  if (hours > 0) return `${hours} \u5C0F\u65F6${minutes > 0 ? ` ${minutes} \u5206` : ""}`;
  if (minutes > 0) return `${minutes} \u5206\u949F`;
  return `${seconds} \u79D2`;
}
function remainingTtl(entry, fetchedAt, now) {
  if (!entry || typeof entry.ttlSeconds !== "number" || entry.ttlSeconds <= 0) return null;
  const fetched = fetchedAt ? new Date(fetchedAt).getTime() : now;
  const elapsed = Math.max(0, Math.floor((now - fetched) / 1e3));
  return Math.max(0, entry.ttlSeconds - elapsed);
}
function splitTags(text) {
  const seen = /* @__PURE__ */ new Set();
  const tags = [];
  for (const raw of String(text || "").split(/[,，\n]/)) {
    const tag = raw.trim();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}
function compareText(a, b) {
  return String(a || "").localeCompare(String(b || ""));
}
function Icon({ name: name2, size = 16, className = "" }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    className: `dshrc-icon ${className}`
  };
  switch (name2) {
    case "database":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("ellipse", { cx: "12", cy: "5", rx: "7", ry: "3" }), /* @__PURE__ */ React.createElement("path", { d: "M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5" }), /* @__PURE__ */ React.createElement("path", { d: "M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" }));
    case "search":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("circle", { cx: "11", cy: "11", r: "6.5" }), /* @__PURE__ */ React.createElement("path", { d: "m16 16 4.5 4.5" }));
    case "plus":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M12 5v14M5 12h14" }));
    case "refresh":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M20 7v5h-5" }), /* @__PURE__ */ React.createElement("path", { d: "M4 17v-5h5" }), /* @__PURE__ */ React.createElement("path", { d: "M6.1 8.2A7 7 0 0 1 18.7 9" }), /* @__PURE__ */ React.createElement("path", { d: "M17.9 15.8A7 7 0 0 1 5.3 15" }));
    case "trash":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M4 7h16" }), /* @__PURE__ */ React.createElement("path", { d: "M9 7V4h6v3" }), /* @__PURE__ */ React.createElement("path", { d: "M6 7l1 13h10l1-13" }), /* @__PURE__ */ React.createElement("path", { d: "M10 11v5M14 11v5" }));
    case "edit":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" }), /* @__PURE__ */ React.createElement("path", { d: "m13.5 6.5 3 3" }));
    case "close":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M6 6l12 12M18 6 6 18" }));
    case "copy":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("rect", { x: "9", y: "9", width: "11", height: "11", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M5 15V6a2 2 0 0 1 2-2h9" }));
    case "tag":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M20 13 13 20l-9-9V4h7l9 9Z" }), /* @__PURE__ */ React.createElement("circle", { cx: "8", cy: "8", r: "1.2", fill: "currentColor", stroke: "none" }));
    case "clock":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "12", r: "8.5" }), /* @__PURE__ */ React.createElement("path", { d: "M12 7v5l3 2" }));
    case "download":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M12 4v11" }), /* @__PURE__ */ React.createElement("path", { d: "m7.5 11 4.5 4.5 4.5-4.5" }), /* @__PURE__ */ React.createElement("path", { d: "M5 20h14" }));
    case "alert":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M12 4 3 20h18L12 4Z" }), /* @__PURE__ */ React.createElement("path", { d: "M12 10v4" }), /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "17", r: ".8", fill: "currentColor", stroke: "none" }));
    case "layers":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "m12 4 8 4-8 4-8-4 8-4Z" }), /* @__PURE__ */ React.createElement("path", { d: "m4 12 8 4 8-4" }), /* @__PURE__ */ React.createElement("path", { d: "m4 16 8 4 8-4" }));
    case "check":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "m5 12 4.5 4.5L19 7" }));
    case "server":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("rect", { x: "4", y: "5", width: "16", height: "6", rx: "2" }), /* @__PURE__ */ React.createElement("rect", { x: "4", y: "13", width: "16", height: "6", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M8 8h.01M8 16h.01" }));
    default:
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "12", r: "8" }));
  }
}
function ImportanceDots({ value = 3 }) {
  const count = Math.max(1, Math.min(5, Number(value) || 3));
  const tone = count >= 4 ? "high" : count <= 2 ? "low" : "";
  return /* @__PURE__ */ React.createElement("span", { className: `dshrc-imp ${tone}`, title: `\u91CD\u8981\u5EA6 ${count}/5`, "aria-label": `\u91CD\u8981\u5EA6 ${count}/5` }, [1, 2, 3, 4, 5].map((index) => /* @__PURE__ */ React.createElement("span", { key: index, className: `dshrc-imp-dot ${index <= count ? "on" : ""}` })));
}
function ConnectionPill({ error, loading, redis }) {
  const state = loading ? "loading" : error ? "off" : "on";
  const label = loading ? "\u8FDE\u63A5\u4E2D\u2026" : error ? "\u8FDE\u63A5\u5931\u8D25" : "\u5DF2\u8FDE\u63A5";
  return /* @__PURE__ */ React.createElement("span", { className: `dshrc-conn ${state}`, title: error || (redis?.url ? `Redis\uFF1A${redis.url}` : "Redis") }, /* @__PURE__ */ React.createElement("span", { className: `dshrc-dot ${state}` }), /* @__PURE__ */ React.createElement("span", null, label), redis?.url ? /* @__PURE__ */ React.createElement("span", { className: "dshrc-conn-url" }, redis.url.replace(/^rediss?:\/\//, "")) : null);
}
function StatCard({ icon, label, value, sub, tone }) {
  return /* @__PURE__ */ React.createElement("div", { className: `dshrc-stat ${tone ? `dshrc-stat-${tone}` : ""}` }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-stat-label" }, /* @__PURE__ */ React.createElement(Icon, { name: icon, size: 13 }), /* @__PURE__ */ React.createElement("span", null, label)), /* @__PURE__ */ React.createElement("div", { className: "dshrc-stat-value" }, value), /* @__PURE__ */ React.createElement("div", { className: "dshrc-stat-sub" }, sub));
}
function RecordCard({ entry, active, now, fetchedAt, onOpen, onEdit, onDelete }) {
  const ttl = remainingTtl(entry, fetchedAt, now);
  const tags = entry.tags || [];
  const preview = entry.content || "";
  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(entry);
    }
  }
  return /* @__PURE__ */ React.createElement(
    "article",
    {
      className: `dshrc-card ${active ? "active" : ""}`,
      role: "button",
      tabIndex: 0,
      "aria-pressed": active,
      onClick: () => onOpen(entry),
      onKeyDown: handleKeyDown
    },
    /* @__PURE__ */ React.createElement("div", { className: "dshrc-card-head" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-key" }, entry.key), /* @__PURE__ */ React.createElement(ImportanceDots, { value: entry.importance })),
    /* @__PURE__ */ React.createElement("div", { className: "dshrc-card-meta" }, /* @__PURE__ */ React.createElement("span", { className: "dshrc-ns-badge", title: `namespace\uFF1A${entry.namespace}` }, entry.namespace), ttl !== null ? /* @__PURE__ */ React.createElement("span", { className: `dshrc-ttl ${ttl <= 86400 ? "warn" : ""}`, title: "\u5269\u4F59 TTL" }, /* @__PURE__ */ React.createElement(Icon, { name: "clock", size: 11 }), " ", ttl <= 0 ? "\u5DF2\u8FC7\u671F" : `\u5269\u4F59 ${formatTtl(ttl)}`) : /* @__PURE__ */ React.createElement("span", { className: "dshrc-ttl" }, "\u6C38\u4E45"), /* @__PURE__ */ React.createElement("span", { className: "dshrc-meta-char" }, preview.length.toLocaleString("zh-CN"), " \u5B57")),
    /* @__PURE__ */ React.createElement("div", { className: "dshrc-card-content" }, preview || "\uFF08\u7A7A\u6B63\u6587\uFF09"),
    tags.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "dshrc-tags" }, tags.slice(0, 8).map((tag) => /* @__PURE__ */ React.createElement("span", { key: tag, className: "dshrc-tag" }, "#", tag)), tags.length > 8 ? /* @__PURE__ */ React.createElement("span", { className: "dshrc-tag dshrc-tag-more" }, "+", tags.length - 8) : null) : null,
    /* @__PURE__ */ React.createElement("div", { className: "dshrc-card-foot" }, /* @__PURE__ */ React.createElement("span", { className: "dshrc-card-time", title: formatAbsolute(entry.updatedAt) }, /* @__PURE__ */ React.createElement(Icon, { name: "clock", size: 11 }), " \u66F4\u65B0\u4E8E ", formatRelative(entry.updatedAt, now)), /* @__PURE__ */ React.createElement("span", { className: "dshrc-card-actions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dshrc-icon-btn",
        title: "\u7F16\u8F91",
        "aria-label": `\u7F16\u8F91 ${entry.key}`,
        onClick: (event) => {
          event.stopPropagation();
          onEdit(entry);
        }
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "edit", size: 14 })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dshrc-icon-btn danger",
        title: "\u5220\u9664",
        "aria-label": `\u5220\u9664 ${entry.key}`,
        onClick: (event) => {
          event.stopPropagation();
          onDelete(entry);
        }
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "trash", size: 14 })
    )))
  );
}
function toggleTag(form, updateForm, tag) {
  const tags = splitTags(form.tagsText);
  if (tags.includes(tag)) {
    updateForm({ tagsText: tags.filter((item) => item !== tag).join(", ") });
  } else {
    updateForm({ tagsText: [...tags, tag].join(", ") });
  }
}
function RecordForm({ mode, form, updateForm, onSave, onCancel, saving, namespaces, allTags }) {
  if (!form) return null;
  const isEdit = mode === "edit";
  const ttlValue = String(form.ttlSeconds ?? "").trim();
  const ttlPresets = [
    { label: "\u6C38\u4E45", value: "" },
    { label: "1 \u5C0F\u65F6", value: "3600" },
    { label: "1 \u5929", value: "86400" },
    { label: "7 \u5929", value: "604800" },
    { label: "30 \u5929", value: "2592000" }
  ];
  return /* @__PURE__ */ React.createElement("form", { className: "dshrc-form", onSubmit: onSave }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-head" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-heading" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-title" }, isEdit ? "\u7F16\u8F91\u8BB0\u5F55" : "\u65B0\u5EFA\u8BB0\u5F55"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-muted" }, isEdit ? "\u4FDD\u5B58\u540E\u4F1A\u66F4\u65B0 updatedAt\uFF1B\u4FEE\u6539 namespace / key \u4F1A\u79FB\u52A8\u8BB0\u5F55\u3002" : "\u5199\u5165 Redis \u540E\uFF0CAgent \u53EF\u901A\u8FC7 redis-context \u7ACB\u5373\u68C0\u7D22\u5230\u3002")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-icon-btn", onClick: onCancel, "aria-label": "\u5173\u95ED" }, /* @__PURE__ */ React.createElement(Icon, { name: "close", size: 16 }))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-row dshrc-row-2" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-field" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-label", htmlFor: "dshrc-ns" }, "namespace"), /* @__PURE__ */ React.createElement(
    "input",
    {
      id: "dshrc-ns",
      className: "dshrc-input",
      list: "dshrc-ns-list",
      value: form.namespace,
      onChange: (event) => updateForm({ namespace: event.target.value }),
      placeholder: "global",
      maxLength: 64
    }
  ), /* @__PURE__ */ React.createElement("datalist", { id: "dshrc-ns-list" }, namespaces.map((item) => /* @__PURE__ */ React.createElement("option", { key: item.name, value: item.name })))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-field" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-label", htmlFor: "dshrc-key" }, "key ", /* @__PURE__ */ React.createElement("span", { className: "dshrc-hint" }, "\u7A33\u5B9A\u6807\u8BC6")), /* @__PURE__ */ React.createElement(
    "input",
    {
      id: "dshrc-key",
      className: "dshrc-input dshrc-mono",
      value: form.key,
      onChange: (event) => updateForm({ key: event.target.value }),
      placeholder: "user.language",
      maxLength: 128,
      autoFocus: !isEdit
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-field" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-label", htmlFor: "dshrc-content" }, "\u6B63\u6587 ", /* @__PURE__ */ React.createElement("span", { className: "dshrc-hint" }, String(form.content || "").length, " / ", MAX_CONTENT)), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      id: "dshrc-content",
      className: "dshrc-textarea",
      value: form.content,
      onChange: (event) => updateForm({ content: event.target.value }),
      placeholder: "\u5199\u6E05\u7ED3\u8BBA\u4E0E\u5FC5\u8981\u80CC\u666F\uFF0C\u4F8B\u5982\uFF1A\u7528\u6237\u504F\u597D\u7B80\u6D01\u7684\u4E2D\u6587\u56DE\u7B54\u3002",
      maxLength: MAX_CONTENT,
      rows: 9
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "dshrc-field" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-label", htmlFor: "dshrc-tags" }, "\u6807\u7B7E ", /* @__PURE__ */ React.createElement("span", { className: "dshrc-hint" }, "\u9017\u53F7\u5206\u9694\uFF0C\u6700\u591A 20 \u4E2A")), /* @__PURE__ */ React.createElement(
    "input",
    {
      id: "dshrc-tags",
      className: "dshrc-input",
      value: form.tagsText,
      onChange: (event) => updateForm({ tagsText: event.target.value }),
      placeholder: "preference, project, todo"
    }
  ), allTags.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "dshrc-tag-suggest" }, allTags.slice(0, 8).map((tag) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key: tag.name,
      className: "dshrc-tag-suggest-item",
      onClick: () => toggleTag(form, updateForm, tag.name)
    },
    "+ ",
    tag.name
  ))) : null), /* @__PURE__ */ React.createElement("div", { className: "dshrc-row dshrc-row-2" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-field" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-label", htmlFor: "dshrc-importance" }, "\u91CD\u8981\u5EA6"), /* @__PURE__ */ React.createElement(
    "select",
    {
      id: "dshrc-importance",
      className: "dshrc-select dshrc-select-full",
      value: form.importance,
      onChange: (event) => updateForm({ importance: Number(event.target.value) })
    },
    /* @__PURE__ */ React.createElement("option", { value: 1 }, "1 \xB7 \u5F88\u4F4E"),
    /* @__PURE__ */ React.createElement("option", { value: 2 }, "2 \xB7 \u4F4E"),
    /* @__PURE__ */ React.createElement("option", { value: 3 }, "3 \xB7 \u666E\u901A"),
    /* @__PURE__ */ React.createElement("option", { value: 4 }, "4 \xB7 \u9AD8"),
    /* @__PURE__ */ React.createElement("option", { value: 5 }, "5 \xB7 \u6838\u5FC3")
  )), /* @__PURE__ */ React.createElement("div", { className: "dshrc-field" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-label", htmlFor: "dshrc-ttl" }, "TTL\uFF08\u79D2\uFF09 ", /* @__PURE__ */ React.createElement("span", { className: "dshrc-hint" }, "\u7559\u7A7A = \u6C38\u4E45")), /* @__PURE__ */ React.createElement(
    "input",
    {
      id: "dshrc-ttl",
      className: "dshrc-input",
      type: "number",
      min: "1",
      max: MAX_TTL,
      step: "1",
      value: form.ttlSeconds,
      onChange: (event) => updateForm({ ttlSeconds: event.target.value }),
      placeholder: "\u6C38\u4E45\u4FDD\u7559"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-ttl-presets" }, ttlPresets.map((preset) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key: preset.label,
      className: `dshrc-chip ${ttlValue === preset.value ? "active" : ""}`,
      onClick: () => updateForm({ ttlSeconds: preset.value })
    },
    preset.label
  ))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-form-actions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn", onClick: onCancel, disabled: saving }, "\u53D6\u6D88"), /* @__PURE__ */ React.createElement("button", { type: "submit", className: "dshrc-btn dshrc-btn-primary", disabled: saving }, saving ? "\u4FDD\u5B58\u4E2D\u2026" : isEdit ? "\u4FDD\u5B58\u4FEE\u6539" : "\u521B\u5EFA\u8BB0\u5F55")));
}
function DetailPanel({
  entry,
  mode,
  form,
  updateForm,
  onClose,
  onEdit,
  onDelete,
  confirmDelete,
  setConfirmDelete,
  onSave,
  onCancelEdit,
  saving,
  onCopy,
  now,
  fetchedAt,
  namespaces,
  allTags
}) {
  if (mode === "create" || mode === "edit") {
    return /* @__PURE__ */ React.createElement(
      RecordForm,
      {
        mode,
        form,
        updateForm,
        onSave,
        onCancel: onCancelEdit,
        saving,
        namespaces,
        allTags
      }
    );
  }
  if (!entry) {
    return /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-inner" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-head" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-heading" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-title" }, "\u8BB0\u5F55\u4E0D\u5B58\u5728"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-muted" }, "\u8FD9\u6761\u8BB0\u5F55\u53EF\u80FD\u5DF2\u88AB\u5220\u9664\u6216\u8FC7\u671F\uFF0C\u8BF7\u5237\u65B0\u5217\u8868\u3002")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-icon-btn", onClick: onClose, "aria-label": "\u5173\u95ED" }, /* @__PURE__ */ React.createElement(Icon, { name: "close", size: 16 }))));
  }
  const ttl = remainingTtl(entry, fetchedAt, now);
  const tags = entry.tags || [];
  return /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-inner" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-head" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-heading" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-title" }, entry.key), /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-sub" }, /* @__PURE__ */ React.createElement("span", { className: "dshrc-ns-badge" }, entry.namespace), /* @__PURE__ */ React.createElement(ImportanceDots, { value: entry.importance }))), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-icon-btn", onClick: onClose, "aria-label": "\u5173\u95ED\u8BE6\u60C5" }, /* @__PURE__ */ React.createElement(Icon, { name: "close", size: 16 }))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-grid" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-item" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-label" }, "namespace"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-value dshrc-mono" }, entry.namespace)), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-item" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-label" }, "\u91CD\u8981\u5EA6"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-value" }, entry.importance, " / 5")), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-item" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-label" }, "\u521B\u5EFA\u65F6\u95F4"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-value", title: formatAbsolute(entry.createdAt) }, formatAbsolute(entry.createdAt))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-item" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-label" }, "\u66F4\u65B0\u65F6\u95F4"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-value", title: formatAbsolute(entry.updatedAt) }, formatAbsolute(entry.updatedAt))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-item" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-label" }, "TTL"), /* @__PURE__ */ React.createElement("div", { className: `dshrc-meta-value ${ttl !== null && ttl <= 86400 ? "dshrc-warn-text" : ""}` }, ttl === null ? "\u6C38\u4E45\u4FDD\u7559" : ttl <= 0 ? "\u5DF2\u8FC7\u671F" : `\u5269\u4F59 ${formatTtl(ttl)}`)), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-item" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-label" }, "\u6B63\u6587\u957F\u5EA6"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-meta-value" }, formatNumber(entry.content.length), " \u5B57"))), tags.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "dshrc-tags dshrc-detail-tags" }, tags.map((tag) => /* @__PURE__ */ React.createElement("span", { key: tag, className: "dshrc-tag" }, "#", tag))) : null, /* @__PURE__ */ React.createElement("div", { className: "dshrc-section-label" }, "\u6B63\u6587"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-content-box" }, entry.content || "\uFF08\u7A7A\u6B63\u6587\uFF09"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-actions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn", onClick: onCopy }, /* @__PURE__ */ React.createElement(Icon, { name: "copy", size: 14 }), " \u590D\u5236\u6B63\u6587"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-primary", onClick: onEdit }, /* @__PURE__ */ React.createElement(Icon, { name: "edit", size: 14 }), " \u7F16\u8F91"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-danger", onClick: () => setConfirmDelete(true) }, /* @__PURE__ */ React.createElement(Icon, { name: "trash", size: 14 }), " \u5220\u9664")), confirmDelete ? /* @__PURE__ */ React.createElement("div", { className: "dshrc-confirm" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-confirm-text" }, /* @__PURE__ */ React.createElement(Icon, { name: "alert", size: 15 }), " \u786E\u5B9A\u5220\u9664\u8FD9\u6761\u8BB0\u5F55\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u64A4\u9500\u3002"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-confirm-actions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn", onClick: () => setConfirmDelete(false), disabled: saving }, "\u53D6\u6D88"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-danger-solid", onClick: onDelete, disabled: saving }, saving ? "\u5220\u9664\u4E2D\u2026" : "\u786E\u8BA4\u5220\u9664"))) : null);
}
function LoadingState() {
  return /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-spinner" }), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-title" }, "\u6B63\u5728\u8BFB\u53D6 Redis \u8BB0\u5F55\u2026"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-text" }, "\u8FDE\u63A5 redis-context \u4F7F\u7528\u7684\u6570\u636E\u5E93"));
}
function ErrorState({ message, onRetry }) {
  return /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty dshrc-empty-error" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-icon" }, /* @__PURE__ */ React.createElement(Icon, { name: "alert", size: 22 })), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-title" }, "\u8BFB\u53D6\u5931\u8D25"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-text" }, message), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-primary", onClick: onRetry }, /* @__PURE__ */ React.createElement(Icon, { name: "refresh", size: 14 }), " \u91CD\u8BD5"));
}
function EmptyState({ hasAny, hasFilters, onReset, onCreate }) {
  if (hasAny && hasFilters) {
    return /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-icon" }, /* @__PURE__ */ React.createElement(Icon, { name: "search", size: 22 })), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-title" }, "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5F55"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-text" }, "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u9664\u5F53\u524D\u7B5B\u9009\u6761\u4EF6\u3002"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn", onClick: onReset }, "\u6E05\u9664\u7B5B\u9009"));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-icon" }, /* @__PURE__ */ React.createElement(Icon, { name: "database", size: 22 })), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-title" }, "\u8FD8\u6CA1\u6709 Redis \u4E0A\u4E0B\u6587\u8BB0\u5F55"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-empty-text" }, "\u65B0\u5EFA\u4E00\u6761\u8BB0\u5F55\uFF0C\u6216\u8BA9 Agent \u8C03\u7528 context_set \u5199\u5165\u3002"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-primary", onClick: onCreate }, /* @__PURE__ */ React.createElement(Icon, { name: "plus", size: 14 }), " \u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5F55"));
}
function MainPanel() {
  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [namespaceFilter, setNamespaceFilter] = React.useState(ALL);
  const [tagFilter, setTagFilter] = React.useState(ALL);
  const [sort, setSort] = React.useState("updated_desc");
  const [selected, setSelected] = React.useState(null);
  const [mode, setMode] = React.useState("view");
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [autoRefresh, setAutoRefresh] = React.useState(true);
  const [now, setNow] = React.useState(() => Date.now());
  const load = React.useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const payload = await post("/overview", {});
      if (!payload.ok) throw new Error(payload.error?.message || "\u52A0\u8F7D Redis \u8BB0\u5F55\u5931\u8D25");
      setData(payload.value);
      setError("");
    } catch (err) {
      setError(err?.message || String(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  React.useEffect(() => {
    load();
  }, [load]);
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15e3);
    return () => clearInterval(timer);
  }, []);
  React.useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) load(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);
  React.useEffect(() => {
    if (!autoRefresh) return void 0;
    const timer = setInterval(() => {
      if (!document.hidden && !saving && mode !== "edit" && mode !== "create") load(true);
    }, 3e4);
    return () => clearInterval(timer);
  }, [autoRefresh, saving, mode, load]);
  React.useEffect(() => {
    if (!toast) return void 0;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  const entries = data?.entries || [];
  const fetchedAt = data?.fetchedAt;
  const namespaces = React.useMemo(() => {
    const counts = /* @__PURE__ */ new Map();
    for (const entry of entries) counts.set(entry.namespace, (counts.get(entry.namespace) || 0) + 1);
    return [...counts.entries()].map(([name2, count]) => ({ name: name2, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [entries]);
  const allTags = React.useMemo(() => {
    const counts = /* @__PURE__ */ new Map();
    for (const entry of entries) {
      for (const tag of entry.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    return [...counts.entries()].map(([name2, count]) => ({ name: name2, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [entries]);
  const filtered = React.useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const list = entries.filter((entry) => {
      if (namespaceFilter !== ALL && entry.namespace !== namespaceFilter) return false;
      if (tagFilter !== ALL && !(entry.tags || []).includes(tagFilter)) return false;
      if (!keyword) return true;
      return String(entry.key || "").toLowerCase().includes(keyword) || String(entry.content || "").toLowerCase().includes(keyword) || String(entry.namespace || "").toLowerCase().includes(keyword) || (entry.tags || []).some((tag) => String(tag).toLowerCase().includes(keyword));
    });
    list.sort((a, b) => {
      if (sort === "importance_desc") {
        return Number(b.importance) - Number(a.importance) || compareText(b.updatedAt, a.updatedAt) || compareText(a.key, b.key);
      }
      if (sort === "created_desc") {
        return compareText(b.createdAt, a.createdAt) || compareText(a.key, b.key);
      }
      if (sort === "key_asc") {
        return compareText(a.key, b.key) || compareText(a.namespace, b.namespace);
      }
      if (sort === "namespace_asc") {
        return compareText(a.namespace, b.namespace) || compareText(a.key, b.key);
      }
      return compareText(b.updatedAt, a.updatedAt) || compareText(a.key, b.key);
    });
    return list;
  }, [entries, namespaceFilter, tagFilter, query, sort]);
  const stats = React.useMemo(() => {
    const tagSet = /* @__PURE__ */ new Set();
    let ttlCount = 0;
    let expiringSoon = 0;
    let latest = null;
    for (const entry of entries) {
      for (const tag of entry.tags || []) tagSet.add(tag);
      const ttl = remainingTtl(entry, fetchedAt, now);
      if (ttl !== null) {
        ttlCount += 1;
        if (ttl <= 86400) expiringSoon += 1;
      }
      if (entry.updatedAt && (!latest || entry.updatedAt > latest)) latest = entry.updatedAt;
    }
    return {
      total: data?.total ?? entries.length,
      namespaceCount: namespaces.length,
      tagCount: tagSet.size,
      ttlCount,
      expiringSoon,
      latest
    };
  }, [entries, namespaces.length, data, fetchedAt, now]);
  const selectedEntry = selected ? entries.find((entry) => entry.namespace === selected.namespace && entry.key === selected.key) || null : null;
  const detailOpen = Boolean(selected) || mode === "create";
  const hasFilters = Boolean(query.trim()) || namespaceFilter !== ALL || tagFilter !== ALL;
  const connected = Boolean(data) && !error;
  function openEntry(entry) {
    setSelected({ namespace: entry.namespace, key: entry.key });
    setMode("view");
    setForm(null);
    setConfirmDelete(false);
  }
  function startEdit(entry) {
    const ttl = remainingTtl(entry, fetchedAt, now);
    setSelected({ namespace: entry.namespace, key: entry.key });
    setMode("edit");
    setConfirmDelete(false);
    setForm({
      originalNamespace: entry.namespace,
      originalKey: entry.key,
      namespace: entry.namespace,
      key: entry.key,
      content: entry.content || "",
      tagsText: (entry.tags || []).join(", "),
      importance: Number(entry.importance) || 3,
      ttlSeconds: ttl !== null && ttl > 0 ? String(ttl) : ""
    });
  }
  function startCreate() {
    setSelected(null);
    setMode("create");
    setConfirmDelete(false);
    setForm({
      namespace: namespaceFilter !== ALL ? namespaceFilter : data?.redis?.defaultNamespace || "global",
      key: "",
      content: "",
      tagsText: tagFilter !== ALL ? tagFilter : "",
      importance: 3,
      ttlSeconds: ""
    });
  }
  function closeDetail() {
    setSelected(null);
    setMode("view");
    setForm(null);
    setConfirmDelete(false);
  }
  function cancelEdit() {
    if (mode === "create") {
      closeDetail();
      return;
    }
    setMode("view");
    setForm(null);
    setConfirmDelete(false);
  }
  function updateForm(patch) {
    setForm((previous) => previous ? { ...previous, ...patch } : previous);
  }
  function resetFilters() {
    setQuery("");
    setNamespaceFilter(ALL);
    setTagFilter(ALL);
    setSort("updated_desc");
  }
  function handleDeleteFromCard(entry) {
    setSelected({ namespace: entry.namespace, key: entry.key });
    setMode("view");
    setForm(null);
    setConfirmDelete(true);
  }
  async function handleSave(event) {
    event?.preventDefault?.();
    if (!form || saving) return;
    const namespace = String(form.namespace || "").trim();
    const key = String(form.key || "").trim();
    const content = String(form.content || "");
    if (!namespace) {
      setToast({ type: "error", message: "namespace \u4E0D\u80FD\u4E3A\u7A7A" });
      return;
    }
    if (!key) {
      setToast({ type: "error", message: "key \u4E0D\u80FD\u4E3A\u7A7A" });
      return;
    }
    if (!content.trim()) {
      setToast({ type: "error", message: "\u6B63\u6587\u4E0D\u80FD\u4E3A\u7A7A" });
      return;
    }
    const ttlRaw = String(form.ttlSeconds ?? "").trim();
    let ttlSeconds = null;
    if (ttlRaw !== "") {
      const parsed = Number(ttlRaw);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_TTL) {
        setToast({ type: "error", message: `TTL \u5FC5\u987B\u662F 1 \u5230 ${MAX_TTL} \u4E4B\u95F4\u7684\u6574\u6570\u79D2` });
        return;
      }
      ttlSeconds = parsed;
    }
    const body = {
      namespace,
      key,
      content,
      tags: splitTags(form.tagsText),
      importance: Number(form.importance) || 3,
      ttlSeconds
    };
    if (mode === "edit") {
      body.originalNamespace = form.originalNamespace;
      body.originalKey = form.originalKey;
    }
    setSaving(true);
    try {
      const payload = await post("/save", body);
      if (!payload.ok) throw new Error(payload.error?.message || "\u4FDD\u5B58\u5931\u8D25");
      const saved = payload.value.entry;
      setSelected({ namespace: saved.namespace, key: saved.key });
      setMode("view");
      setForm(null);
      setConfirmDelete(false);
      setToast({ type: "success", message: payload.value.created ? "\u5DF2\u65B0\u5EFA\u8BB0\u5F55" : "\u5DF2\u4FDD\u5B58\u4FEE\u6539" });
      await load(true);
    } catch (err) {
      setToast({ type: "error", message: err?.message || "\u4FDD\u5B58\u5931\u8D25" });
    } finally {
      setSaving(false);
    }
  }
  async function handleDelete() {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const payload = await post("/delete", { namespace: selected.namespace, key: selected.key });
      if (!payload.ok) throw new Error(payload.error?.message || "\u5220\u9664\u5931\u8D25");
      setToast({ type: "success", message: payload.value.deleted ? "\u5DF2\u5220\u9664\u8BB0\u5F55" : "\u8BB0\u5F55\u5DF2\u4E0D\u5B58\u5728" });
      closeDetail();
      await load(true);
    } catch (err) {
      setToast({ type: "error", message: err?.message || "\u5220\u9664\u5931\u8D25" });
    } finally {
      setSaving(false);
    }
  }
  async function handleCopy(entry) {
    try {
      await navigator.clipboard.writeText(entry.content || "");
      setToast({ type: "success", message: "\u5DF2\u590D\u5236\u6B63\u6587" });
    } catch {
      setToast({ type: "error", message: "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C" });
    }
  }
  function handleExport() {
    const payload = {
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      redis: data?.redis || null,
      total: filtered.length,
      entries: filtered
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `redis-context-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    setToast({ type: "success", message: `\u5DF2\u5BFC\u51FA ${filtered.length} \u6761\u8BB0\u5F55` });
  }
  return /* @__PURE__ */ React.createElement("div", { className: "dshrc-root" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-shell" }, /* @__PURE__ */ React.createElement("header", { className: "dshrc-header" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-title-wrap" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-logo" }, /* @__PURE__ */ React.createElement(Icon, { name: "database", size: 22 })), /* @__PURE__ */ React.createElement("div", { className: "dshrc-title-block" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-title" }, "Redis \u8BB0\u5FC6"), /* @__PURE__ */ React.createElement("div", { className: "dshrc-subtitle" }, /* @__PURE__ */ React.createElement("span", null, "\u8DE8\u4F1A\u8BDD\u4E0A\u4E0B\u6587\u8BB0\u5F55"), /* @__PURE__ */ React.createElement("span", { className: "dshrc-sep" }, "\xB7"), /* @__PURE__ */ React.createElement("span", { className: "dshrc-mono" }, data?.redis?.prefix || "dshctx", ":*"), /* @__PURE__ */ React.createElement(ConnectionPill, { error, loading: loading && !data, redis: data?.redis })))), /* @__PURE__ */ React.createElement("div", { className: "dshrc-actions" }, /* @__PURE__ */ React.createElement("label", { className: "dshrc-auto", title: "\u6BCF 30 \u79D2\u81EA\u52A8\u5237\u65B0" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      checked: autoRefresh,
      onChange: (event) => setAutoRefresh(event.target.checked)
    }
  ), /* @__PURE__ */ React.createElement("span", null, "\u81EA\u52A8\u5237\u65B0")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn", onClick: () => load(true), disabled: refreshing || loading, title: "\u5237\u65B0\u5217\u8868" }, /* @__PURE__ */ React.createElement(Icon, { name: "refresh", size: 14, className: refreshing ? "dshrc-spin" : "" }), " \u5237\u65B0"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn", onClick: handleExport, disabled: entries.length === 0, title: "\u5BFC\u51FA\u5F53\u524D\u7B5B\u9009\u7ED3\u679C" }, /* @__PURE__ */ React.createElement(Icon, { name: "download", size: 14 }), " \u5BFC\u51FA"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-primary", onClick: startCreate }, /* @__PURE__ */ React.createElement(Icon, { name: "plus", size: 14 }), " \u65B0\u5EFA\u8BB0\u5F55"))), error && data ? /* @__PURE__ */ React.createElement("div", { className: "dshrc-banner dshrc-banner-error" }, /* @__PURE__ */ React.createElement(Icon, { name: "alert", size: 15 }), /* @__PURE__ */ React.createElement("span", null, "\u5237\u65B0\u5931\u8D25\uFF1A", error), /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-link-btn", onClick: () => load(true) }, "\u91CD\u8BD5")) : null, /* @__PURE__ */ React.createElement("div", { className: "dshrc-stats" }, /* @__PURE__ */ React.createElement(
    StatCard,
    {
      icon: "database",
      label: "\u8BB0\u5F55\u603B\u6570",
      value: formatNumber(stats.total),
      sub: data?.truncated ? `\u5F53\u524D\u8F7D\u5165\u524D ${entries.length} \u6761` : "\u5168\u90E8 namespace"
    }
  ), /* @__PURE__ */ React.createElement(
    StatCard,
    {
      icon: "layers",
      label: "\u5206\u533A",
      value: formatNumber(stats.namespaceCount),
      sub: namespaces.slice(0, 2).map((item) => item.name).join("\u3001") || "\u6682\u65E0\u5206\u533A"
    }
  ), /* @__PURE__ */ React.createElement(
    StatCard,
    {
      icon: "tag",
      label: "\u6807\u7B7E",
      value: formatNumber(stats.tagCount),
      sub: allTags.slice(0, 3).map((item) => `#${item.name}`).join(" ") || "\u6682\u65E0\u6807\u7B7E"
    }
  ), /* @__PURE__ */ React.createElement(
    StatCard,
    {
      icon: "clock",
      label: "\u5E26 TTL",
      value: formatNumber(stats.ttlCount),
      sub: stats.expiringSoon > 0 ? `${stats.expiringSoon} \u6761 24 \u5C0F\u65F6\u5185\u8FC7\u671F` : "\u6682\u65E0\u5373\u5C06\u8FC7\u671F",
      tone: stats.expiringSoon > 0 ? "warn" : ""
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "dshrc-toolbar" }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-search" }, /* @__PURE__ */ React.createElement(Icon, { name: "search", size: 15 }), /* @__PURE__ */ React.createElement(
    "input",
    {
      value: query,
      onChange: (event) => setQuery(event.target.value),
      placeholder: "\u641C\u7D22 key\u3001\u6B63\u6587\u3001\u6807\u7B7E\u6216 namespace\u2026",
      "aria-label": "\u641C\u7D22\u8BB0\u5F55"
    }
  ), query ? /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-clear", onClick: () => setQuery(""), "aria-label": "\u6E05\u7A7A\u641C\u7D22" }, /* @__PURE__ */ React.createElement(Icon, { name: "close", size: 13 })) : null), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: "dshrc-select",
      value: tagFilter,
      onChange: (event) => setTagFilter(event.target.value),
      "aria-label": "\u6309\u6807\u7B7E\u7B5B\u9009"
    },
    /* @__PURE__ */ React.createElement("option", { value: ALL }, "\u5168\u90E8\u6807\u7B7E"),
    allTags.map((item) => /* @__PURE__ */ React.createElement("option", { key: item.name, value: item.name }, "#", item.name, " (", item.count, ")"))
  ), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: "dshrc-select",
      value: sort,
      onChange: (event) => setSort(event.target.value),
      "aria-label": "\u6392\u5E8F\u65B9\u5F0F"
    },
    /* @__PURE__ */ React.createElement("option", { value: "updated_desc" }, "\u6700\u8FD1\u66F4\u65B0"),
    /* @__PURE__ */ React.createElement("option", { value: "importance_desc" }, "\u91CD\u8981\u5EA6\u4F18\u5148"),
    /* @__PURE__ */ React.createElement("option", { value: "created_desc" }, "\u6700\u8FD1\u521B\u5EFA"),
    /* @__PURE__ */ React.createElement("option", { value: "key_asc" }, "Key A \u2192 Z"),
    /* @__PURE__ */ React.createElement("option", { value: "namespace_asc" }, "\u6309\u5206\u533A")
  ), hasFilters ? /* @__PURE__ */ React.createElement("button", { type: "button", className: "dshrc-btn dshrc-btn-ghost", onClick: resetFilters }, "\u6E05\u9664\u7B5B\u9009") : null), /* @__PURE__ */ React.createElement("div", { className: "dshrc-nsbar" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: `dshrc-chip ${namespaceFilter === ALL ? "active" : ""}`,
      onClick: () => setNamespaceFilter(ALL)
    },
    "\u5168\u90E8 ",
    /* @__PURE__ */ React.createElement("span", { className: "dshrc-chip-count" }, entries.length)
  ), namespaces.map((item) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key: item.name,
      className: `dshrc-chip ${namespaceFilter === item.name ? "active" : ""}`,
      onClick: () => setNamespaceFilter(item.name)
    },
    item.name,
    " ",
    /* @__PURE__ */ React.createElement("span", { className: "dshrc-chip-count" }, item.count)
  )), /* @__PURE__ */ React.createElement("span", { className: "dshrc-result-count" }, "\u663E\u793A ", filtered.length, " / ", entries.length, " \u6761", stats.latest ? ` \xB7 \u6700\u8FD1\u66F4\u65B0 ${formatRelative(stats.latest, now)}` : "")), /* @__PURE__ */ React.createElement("div", { className: `dshrc-content ${detailOpen ? "has-detail" : ""}` }, /* @__PURE__ */ React.createElement("div", { className: "dshrc-list" }, loading && !data ? /* @__PURE__ */ React.createElement(LoadingState, null) : error && !data ? /* @__PURE__ */ React.createElement(ErrorState, { message: error, onRetry: () => load() }) : filtered.length === 0 ? /* @__PURE__ */ React.createElement(
    EmptyState,
    {
      hasAny: entries.length > 0,
      hasFilters,
      onReset: resetFilters,
      onCreate: startCreate
    }
  ) : filtered.map((entry) => /* @__PURE__ */ React.createElement(
    RecordCard,
    {
      key: `${entry.namespace}\0${entry.key}`,
      entry,
      active: Boolean(selected && selected.namespace === entry.namespace && selected.key === entry.key),
      now,
      fetchedAt,
      onOpen: openEntry,
      onEdit: startEdit,
      onDelete: handleDeleteFromCard
    }
  )), data?.truncated ? /* @__PURE__ */ React.createElement("div", { className: "dshrc-note" }, "\u8BB0\u5F55\u8D85\u8FC7 ", entries.length, " \u6761\uFF0C\u5F53\u524D\u4EC5\u663E\u793A\u524D ", entries.length, " \u6761\u3002") : null), detailOpen ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "dshrc-detail-backdrop", onClick: closeDetail }), /* @__PURE__ */ React.createElement("aside", { className: "dshrc-detail", "aria-label": "\u8BB0\u5F55\u8BE6\u60C5" }, /* @__PURE__ */ React.createElement(
    DetailPanel,
    {
      entry: selectedEntry,
      mode,
      form,
      updateForm,
      onClose: closeDetail,
      onEdit: () => selectedEntry && startEdit(selectedEntry),
      onDelete: handleDelete,
      confirmDelete,
      setConfirmDelete,
      onSave: handleSave,
      onCancelEdit: cancelEdit,
      saving,
      onCopy: () => selectedEntry && handleCopy(selectedEntry),
      now,
      fetchedAt,
      namespaces,
      allTags
    }
  ))) : null)), toast ? /* @__PURE__ */ React.createElement("div", { className: `dshrc-toast ${toast.type || "info"}`, role: "status" }, /* @__PURE__ */ React.createElement(Icon, { name: toast.type === "error" ? "alert" : "check", size: 15 }), /* @__PURE__ */ React.createElement("span", null, toast.message)) : null);
}
function SidebarIcon({ size = 16, active }) {
  return /* @__PURE__ */ React.createElement("span", { className: `dshrc-sidebar-icon ${active ? "active" : ""}` }, /* @__PURE__ */ React.createElement(Icon, { name: "database", size }));
}
var CSS_TEXT = `
.dshrc-root {
  height: 100%;
  box-sizing: border-box;
  overflow-y: auto;
  padding: 16px 18px 32px;
  background: var(--dsw-alias-bg-base, transparent);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 13px;
  --dshrc-card: var(--dsw-alias-bg-layer-1, #ffffff);
  --dshrc-subtle: var(--dsw-alias-bg-layer-2, #f5f6f8);
  --dshrc-border: var(--dsw-alias-border-l2, #e5e7eb);
  --dshrc-border-soft: var(--dsw-alias-border-l3, #edf0f4);
  --dshrc-primary: var(--dsw-alias-label-primary, #111827);
  --dshrc-secondary: var(--dsw-alias-label-secondary, #4b5563);
  --dshrc-tertiary: var(--dsw-alias-label-tertiary, #8b93a1);
  --dshrc-brand: var(--dsw-alias-brand-primary, #4d6bfe);
  --dshrc-brand-text: var(--dsw-alias-brand-text, var(--dshrc-primary));
  --dshrc-success: var(--dsw-alias-state-success-primary, #16a34a);
  --dshrc-warn: var(--dsw-alias-state-warn-primary, #d97706);
  --dshrc-error: var(--dsw-alias-state-error-primary, #dc2626);
}
.dshrc-root *, .dshrc-root *::before, .dshrc-root *::after { box-sizing: border-box; }
.dshrc-shell { max-width: 1320px; margin: 0 auto; display: flex; flex-direction: column; gap: 13px; }
.dshrc-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dshrc-title-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dshrc-logo { width: 42px; height: 42px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex: none; color: var(--dshrc-brand); background: color-mix(in srgb, var(--dshrc-brand) 14%, transparent); }
.dshrc-title-block { min-width: 0; }
.dshrc-title { font-size: 21px; line-height: 1.25; font-weight: 680; letter-spacing: -0.01em; }
.dshrc-subtitle { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 3px; color: var(--dshrc-tertiary); font-size: 11.5px; line-height: 1.5; }
.dshrc-sep { opacity: .45; }
.dshrc-mono { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); }
.dshrc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.dshrc-auto { display: inline-flex; align-items: center; gap: 5px; color: var(--dshrc-tertiary); font-size: 11.5px; cursor: pointer; user-select: none; }
.dshrc-auto input { accent-color: var(--dshrc-brand); margin: 0; }
.dshrc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-card); color: var(--dshrc-primary); padding: 7px 11px; font: inherit; font-size: 12.5px; line-height: 1.25; cursor: pointer; transition: background .15s, border-color .15s, color .15s; white-space: nowrap; }
.dshrc-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }
.dshrc-btn:disabled { opacity: .45; cursor: not-allowed; }
.dshrc-btn-primary { background: var(--dsw-alias-button-primary-fill, var(--dshrc-brand)); border-color: transparent; color: var(--dsw-alias-label-on-color, #ffffff); font-weight: 600; }
.dshrc-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dshrc-brand)); }
.dshrc-btn-ghost { border-color: transparent; background: transparent; color: var(--dshrc-secondary); }
.dshrc-btn-danger { color: var(--dshrc-error); }
.dshrc-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(220,38,38,.08)); }
.dshrc-btn-danger-solid { background: var(--dshrc-error); border-color: transparent; color: #ffffff; font-weight: 600; }
.dshrc-btn-danger-solid:hover:not(:disabled) { background: var(--dshrc-error); opacity: .9; }
.dshrc-icon { flex: none; display: block; }
.dshrc-spin { animation: dshrc-spin .8s linear infinite; }
@keyframes dshrc-spin { to { transform: rotate(360deg); } }
.dshrc-conn { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 2px 8px; border: 1px solid var(--dshrc-border); border-radius: 999px; background: var(--dshrc-card); color: var(--dshrc-secondary); font-size: 11px; line-height: 1.6; }
.dshrc-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--dshrc-tertiary); flex: none; }
.dshrc-dot.on { background: var(--dshrc-success); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-success) 18%, transparent); }
.dshrc-dot.off { background: var(--dshrc-error); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-error) 18%, transparent); }
.dshrc-dot.loading { background: var(--dshrc-warn); }
.dshrc-conn-url { color: var(--dshrc-tertiary); max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshrc-banner { display: flex; align-items: center; gap: 7px; padding: 8px 10px; border-radius: 9px; font-size: 12px; }
.dshrc-banner-error { color: var(--dshrc-error); background: color-mix(in srgb, var(--dshrc-error) 9%, var(--dshrc-card)); border: 1px solid color-mix(in srgb, var(--dshrc-error) 22%, transparent); }
.dshrc-link-btn { margin-left: auto; border: none; background: transparent; color: inherit; text-decoration: underline; cursor: pointer; font: inherit; padding: 0; }
.dshrc-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.dshrc-stat { min-width: 0; display: flex; flex-direction: column; gap: 3px; padding: 11px 13px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); }
.dshrc-stat-warn { border-color: color-mix(in srgb, var(--dshrc-warn) 30%, var(--dshrc-border)); }
.dshrc-stat-label { display: flex; align-items: center; gap: 5px; color: var(--dshrc-tertiary); font-size: 11.5px; }
.dshrc-stat-value { font-size: 22px; line-height: 1.15; font-weight: 680; font-variant-numeric: tabular-nums; }
.dshrc-stat-sub { color: var(--dshrc-tertiary); font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dshrc-stat-warn .dshrc-stat-sub { color: var(--dshrc-warn); }
.dshrc-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 9px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); }
.dshrc-search { flex: 1 1 230px; min-width: 170px; display: flex; align-items: center; gap: 6px; padding: 0 9px; border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-subtle); color: var(--dshrc-tertiary); }
.dshrc-search:focus-within { border-color: var(--dsw-alias-state-business-primary, var(--dshrc-brand)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 15%, transparent); }
.dshrc-search input { flex: 1; min-width: 0; width: 100%; border: none; outline: none; background: transparent; color: var(--dshrc-primary); padding: 7px 0; font: inherit; font-size: 12.5px; }
.dshrc-search input::placeholder { color: var(--dshrc-tertiary); }
.dshrc-clear { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border: none; border-radius: 6px; background: transparent; color: var(--dshrc-tertiary); cursor: pointer; padding: 0; }
.dshrc-clear:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); color: var(--dshrc-primary); }
.dshrc-select { border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-subtle); color: var(--dshrc-primary); padding: 7px 9px; font: inherit; font-size: 12px; outline: none; max-width: 100%; }
.dshrc-select:focus { border-color: var(--dsw-alias-state-business-primary, var(--dshrc-brand)); }
.dshrc-select-full { width: 100%; }
.dshrc-nsbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dshrc-chip { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--dshrc-border); border-radius: 999px; background: var(--dshrc-card); color: var(--dshrc-secondary); padding: 4px 9px; font: inherit; font-size: 11.5px; line-height: 1.45; cursor: pointer; transition: background .15s, border-color .15s, color .15s; }
.dshrc-chip:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); }
.dshrc-chip.active { color: var(--dshrc-brand-text); background: color-mix(in srgb, var(--dshrc-brand) 13%, var(--dshrc-card)); border-color: color-mix(in srgb, var(--dshrc-brand) 45%, transparent); font-weight: 600; }
.dshrc-chip-count { opacity: .65; font-variant-numeric: tabular-nums; }
.dshrc-result-count { margin-left: auto; color: var(--dshrc-tertiary); font-size: 11.5px; white-space: nowrap; }
.dshrc-content { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-items: start; }
.dshrc-list { min-width: 0; display: flex; flex-direction: column; gap: 9px; }
.dshrc-card { position: relative; padding: 12px 14px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); cursor: pointer; outline: none; transition: border-color .15s, background .15s, box-shadow .15s; }
.dshrc-card:hover { border-color: color-mix(in srgb, var(--dshrc-brand) 35%, var(--dshrc-border)); background: var(--dsw-alias-card-fill-hover, var(--dshrc-card)); }
.dshrc-card:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 30%, transparent); }
.dshrc-card.active { border-color: color-mix(in srgb, var(--dshrc-brand) 60%, transparent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 14%, transparent); }
.dshrc-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 9px; }
.dshrc-key { min-width: 0; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); font-size: 13.5px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
.dshrc-imp { display: inline-flex; align-items: center; gap: 2.5px; flex: none; padding-top: 4px; color: var(--dshrc-brand); }
.dshrc-imp.high { color: var(--dshrc-warn); }
.dshrc-imp.low { color: var(--dshrc-tertiary); }
.dshrc-imp-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: .22; }
.dshrc-imp-dot.on { opacity: 1; }
.dshrc-card-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 7px; color: var(--dshrc-tertiary); font-size: 11px; }
.dshrc-ns-badge { display: inline-block; max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--dshrc-brand) 20%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--dshrc-brand) 11%, transparent); color: var(--dshrc-brand-text); font-size: 11px; line-height: 1.6; }
.dshrc-ttl { display: inline-flex; align-items: center; gap: 3px; }
.dshrc-ttl.warn { color: var(--dshrc-warn); font-weight: 600; }
.dshrc-meta-char { opacity: .8; }
.dshrc-card-content { margin-top: 7px; color: var(--dshrc-secondary); font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.dshrc-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.dshrc-tag { max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 6px; border: 1px solid var(--dshrc-border-soft); border-radius: 6px; background: var(--dshrc-subtle); color: var(--dshrc-secondary); font-size: 11px; line-height: 1.55; }
.dshrc-tag-more { color: var(--dshrc-tertiary); }
.dshrc-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 9px; }
.dshrc-card-time { display: inline-flex; align-items: center; gap: 4px; color: var(--dshrc-tertiary); font-size: 11px; }
.dshrc-card-actions { display: inline-flex; align-items: center; gap: 2px; }
.dshrc-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: none; border-radius: 7px; background: transparent; color: var(--dshrc-tertiary); cursor: pointer; }
.dshrc-icon-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05)); color: var(--dshrc-primary); }
.dshrc-icon-btn.danger:hover { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(220,38,38,.08)); color: var(--dshrc-error); }
.dshrc-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; min-height: 260px; padding: 34px 20px; border: 1px dashed var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); text-align: center; }
.dshrc-empty-error { border-style: solid; border-color: color-mix(in srgb, var(--dshrc-error) 25%, var(--dshrc-border)); }
.dshrc-empty-icon { display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 12px; background: var(--dshrc-subtle); color: var(--dshrc-tertiary); }
.dshrc-empty-error .dshrc-empty-icon { color: var(--dshrc-error); background: color-mix(in srgb, var(--dshrc-error) 10%, transparent); }
.dshrc-empty-title { font-size: 14px; font-weight: 650; }
.dshrc-empty-text { max-width: 480px; color: var(--dshrc-secondary); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
.dshrc-empty .dshrc-btn { margin-top: 6px; }
.dshrc-spinner { width: 24px; height: 24px; border: 2px solid color-mix(in srgb, var(--dshrc-brand) 20%, transparent); border-top-color: var(--dshrc-brand); border-radius: 50%; animation: dshrc-spin .8s linear infinite; }
.dshrc-note { padding: 8px 10px; border-radius: 8px; background: var(--dshrc-subtle); color: var(--dshrc-tertiary); font-size: 11.5px; text-align: center; }
.dshrc-detail-backdrop { display: none; }
.dshrc-detail { min-width: 0; padding: 14px; border: 1px solid var(--dshrc-border); border-radius: 12px; background: var(--dshrc-card); }
.dshrc-detail-inner { min-width: 0; }
.dshrc-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.dshrc-detail-heading { min-width: 0; }
.dshrc-detail-title { font-size: 15px; font-weight: 680; line-height: 1.4; overflow-wrap: anywhere; }
.dshrc-detail-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 5px; }
.dshrc-muted { margin-top: 3px; color: var(--dshrc-tertiary); font-size: 11.5px; line-height: 1.55; }
.dshrc-meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 8px; margin: 9px 0; }
.dshrc-meta-item { min-width: 0; padding: 7px 8px; border-radius: 8px; background: var(--dshrc-subtle); }
.dshrc-meta-label { margin-bottom: 2px; color: var(--dshrc-tertiary); font-size: 10.5px; }
.dshrc-meta-value { color: var(--dshrc-primary); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.dshrc-warn-text { color: var(--dshrc-warn); font-weight: 600; }
.dshrc-detail-tags { margin-bottom: 8px; }
.dshrc-section-label { margin: 9px 0 5px; color: var(--dshrc-secondary); font-size: 11.5px; font-weight: 600; }
.dshrc-content-box { max-height: 390px; overflow-y: auto; padding: 10px 11px; border: 1px solid var(--dshrc-border-soft); border-radius: 10px; background: var(--dshrc-subtle); color: var(--dshrc-primary); font-size: 12.5px; line-height: 1.68; white-space: pre-wrap; overflow-wrap: anywhere; }
.dshrc-detail-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
.dshrc-confirm { margin-top: 10px; padding: 10px; border: 1px solid color-mix(in srgb, var(--dshrc-error) 28%, transparent); border-radius: 9px; background: color-mix(in srgb, var(--dshrc-error) 7%, var(--dshrc-card)); }
.dshrc-confirm-text { display: flex; align-items: center; gap: 6px; color: var(--dshrc-error); font-size: 12px; line-height: 1.5; }
.dshrc-confirm-actions { display: flex; justify-content: flex-end; gap: 7px; margin-top: 9px; }
.dshrc-form { min-width: 0; }
.dshrc-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; margin-bottom: 10px; }
.dshrc-label { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--dshrc-secondary); font-size: 11.5px; font-weight: 550; }
.dshrc-hint { color: var(--dshrc-tertiary); font-weight: 400; font-size: 10.5px; }
.dshrc-input, .dshrc-textarea { width: 100%; min-width: 0; padding: 8px 9px; border: 1px solid var(--dshrc-border); border-radius: 8px; background: var(--dshrc-card); color: var(--dshrc-primary); font: inherit; font-size: 12.5px; outline: none; }
.dshrc-input:focus, .dshrc-textarea:focus { border-color: var(--dsw-alias-state-business-primary, var(--dshrc-brand)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dshrc-brand) 15%, transparent); }
.dshrc-textarea { min-height: 190px; resize: vertical; line-height: 1.6; white-space: pre-wrap; }
.dshrc-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; }
.dshrc-row-2 > .dshrc-field { flex: 1 1 140px; }
.dshrc-tag-suggest { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
.dshrc-tag-suggest-item { border: 1px dashed var(--dshrc-border); border-radius: 6px; background: transparent; color: var(--dshrc-tertiary); padding: 2px 6px; font: inherit; font-size: 10.5px; cursor: pointer; }
.dshrc-tag-suggest-item:hover { color: var(--dshrc-brand-text); border-color: color-mix(in srgb, var(--dshrc-brand) 45%, transparent); background: color-mix(in srgb, var(--dshrc-brand) 8%, transparent); }
.dshrc-ttl-presets { display: flex; flex-wrap: wrap; gap: 5px; margin: -1px 0 12px; }
.dshrc-form-actions { display: flex; justify-content: flex-end; gap: 7px; padding-top: 2px; }
.dshrc-toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 120; display: flex; align-items: center; gap: 7px; max-width: min(92vw, 540px); padding: 9px 14px; border-radius: 10px; background: #1f2937; color: #ffffff; font-size: 12.5px; line-height: 1.45; box-shadow: 0 10px 30px rgba(0,0,0,.22); }
.dshrc-toast.success { background: var(--dshrc-success); }
.dshrc-toast.error { background: var(--dshrc-error); }
.dshrc-sidebar-icon { display: inline-flex; align-items: center; justify-content: center; }
@media (min-width: 980px) {
  .dshrc-content.has-detail { grid-template-columns: minmax(0, 1fr) 430px; }
  .dshrc-detail { position: sticky; top: 12px; max-height: calc(100vh - 110px); overflow-y: auto; }
}
@media (max-width: 979px) {
  .dshrc-root { padding: 13px 12px 28px; }
  .dshrc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dshrc-result-count { width: 100%; margin-left: 0; }
  .dshrc-content.has-detail { grid-template-columns: minmax(0, 1fr); }
  .dshrc-detail-backdrop { display: block; position: fixed; inset: 0; z-index: 80; background: rgba(0,0,0,.36); }
  .dshrc-detail { position: fixed; left: 0; right: 0; bottom: 0; z-index: 81; max-height: 88vh; overflow-y: auto; border-radius: 16px 16px 0 0; border-bottom: none; padding: 15px 15px calc(18px + env(safe-area-inset-bottom, 0px)); box-shadow: 0 -10px 36px rgba(0,0,0,.2); }
}
@media (max-width: 560px) {
  .dshrc-title { font-size: 19px; }
  .dshrc-actions { width: 100%; }
  .dshrc-actions .dshrc-btn { flex: 1 1 auto; }
  .dshrc-auto { flex: 1 1 100%; }
  .dshrc-toolbar .dshrc-select { flex: 1 1 140px; }
  .dshrc-meta-grid { grid-template-columns: minmax(0, 1fr); }
  .dshrc-card { padding: 11px 12px; }
}
`;
function injectStyles() {
  if (typeof document === "undefined") return null;
  const existing = document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`);
  if (existing) return existing;
  const style = document.createElement("style");
  style.dataset.plugin = "dsh-redis-context";
  style.dataset.pluginCss = STYLE_ID;
  style.textContent = CSS_TEXT;
  document.head.appendChild(style);
  return style;
}
var name = "dsh-redis-context";
var inject = ["slots"];
function apply(ctx) {
  ctx.effect(() => {
    const style = injectStyles();
    return () => {
      if (style && style.parentNode) style.parentNode.removeChild(style);
    };
  }, "dsh-redis-context: styles");
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      {
        name: "sidebar.panellist",
        id: "dsh-redis-context",
        order: 30,
        label: () => "Redis \u8BB0\u5FC6"
      },
      SidebarIcon
    )
  );
  ctx.slots.inject(
    "main",
    () => ctx.slots.register(
      {
        name: "main",
        key: "dsh-redis-context"
      },
      MainPanel
    )
  );
}

return module.exports;}});

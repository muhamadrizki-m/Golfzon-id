import { useSyncExternalStore } from "react";
import english from "./en.js";

const STORAGE_KEY = "golfzon-language";
const subscribers = new Set();

function readLanguage() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

let language = readLanguage();
if (typeof document !== "undefined") document.documentElement.lang = language;

function subscribe(listener) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, () => language, () => "id");
}

export function setLanguage(next) {
  if ((next !== "en" && next !== "id") || language === next) return;
  language = next;
  document.documentElement.lang = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // The current session can still use the selection.
  }
  subscribers.forEach((listener) => listener());
}

export function getLocale() {
  return language === "en" ? "en-GB" : "id-ID";
}

function lookup(text) {
  if (language !== "en" || typeof text !== "string") return text;
  const key = text.trim().replace(/\s+/g, " ");
  return Object.hasOwn(english, key) ? english[key] : text;
}

export function t(text, ...values) {
  if (!Array.isArray(text)) return lookup(text);
  const original = text.reduce((copy, part, index) => copy + part + (index < values.length ? values[index] ?? "" : ""), "");
  if (language !== "en") return original;
  const key = text.reduce((copy, part, index) => copy + part + (index < values.length ? "{" + index + "}" : ""), "");
  const label = lookup(key);
  if (label === key) return lookup(original);
  return label.replace(/\{(\d+)\}/g, (_match, index) => String(values[index] ?? ""));
}

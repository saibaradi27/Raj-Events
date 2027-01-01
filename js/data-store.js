/**
 * Raj Events & Decorations — Client Data Store & Owner Auth Layer
 * Combines:
 *  - Default seed data from data/site-data.js
 *  - Owner edits saved in localStorage
 *  - Uploaded image files stored in IndexedDB (handles large photos smoothly)
 *  - SHA-256 password hash verification via Web Crypto API
 */
(function () {
  const STORAGE_KEY = "raj_events_site_data_v1";
  const AUTH_HASH_KEY = "raj_events_owner_hash_v1";
  const SESSION_KEY = "raj_events_owner_session_v1";
  const DEFAULT_PIN = "raj2025";

  const DB_NAME = "raj_events_media_db";
  const DB_STORE = "images";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB not supported"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveImageBlob(id, dataUrl) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put({ id, dataUrl, savedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getImageBlob(id) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const req = tx.objectStore(DB_STORE).get(id);
      req.onsuccess = () => resolve(req.result ? req.result.dataUrl : null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteImageBlob(id) {
    try {
      const db = await openMediaDB();
      return new Promise((resolve) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  async function getAllImageBlobs() {
    try {
      const db = await openMediaDB();
      return new Promise((resolve) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).getAll();
        req.onsuccess = () => {
          const map = {};
          (req.result || []).forEach((item) => {
            map[item.id] = item.dataUrl;
          });
          resolve(map);
        };
        req.onerror = () => resolve({});
      });
    } catch {
      return {};
    }
  }

  async function hashText(text) {
    if (window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder().encode("raj-events-salt::" + text);
      const buf = await crypto.subtle.digest("SHA-256", enc);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    // Minimal fallback hash for non-HTTPS file:// contexts where subtle might be unavailable
    let h = 2166136261;
    const s = "raj-events-salt::" + text;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fnv-" + (h >>> 0).toString(16);
  }

  function loadData() {
    const base = clone(window.RAJ_DEFAULT_DATA || {});
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      return {
        brand: Object.assign({}, base.brand, saved.brand || {}),
        contact: Object.assign({}, base.contact, saved.contact || {}),
        collaborations: Array.isArray(saved.collaborations) ? saved.collaborations : base.collaborations,
        services: Array.isArray(saved.services) ? saved.services : base.services,
        gallery: Array.isArray(saved.gallery) ? saved.gallery : base.gallery
      };
    } catch {
      return base;
    }
  }

  function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function resetData() {
    localStorage.removeItem(STORAGE_KEY);
  }

  async function resolveImageSrc(imageField) {
    if (!imageField) return "";
    if (typeof imageField === "string" && imageField.startsWith("idb:")) {
      const id = imageField.slice(4);
      const stored = await getImageBlob(id);
      return stored || "";
    }
    return imageField;
  }

  async function compressImageFile(file, maxWidth = 1400, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = () => reject(new Error("Could not read image"));
        img.src = ev.target.result;
      };
      reader.onerror = () => reject(new Error("Could not load file"));
      reader.readAsDataURL(file);
    });
  }

  async function verifyPassword(input) {
    const storedHash = localStorage.getItem(AUTH_HASH_KEY);
    const inputHash = await hashText(input);
    if (!storedHash) {
      const defaultHash = await hashText(DEFAULT_PIN);
      return inputHash === defaultHash;
    }
    return inputHash === storedHash;
  }

  async function setPassword(newPin) {
    const h = await hashText(newPin);
    localStorage.setItem(AUTH_HASH_KEY, h);
  }

  function isDefaultPassword() {
    return !localStorage.getItem(AUTH_HASH_KEY);
  }

  function isAuthenticated() {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  }

  function setAuthenticated(val) {
    if (val) {
      sessionStorage.setItem(SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }

  window.RajStore = {
    DEFAULT_PIN,
    loadData,
    saveData,
    resetData,
    saveImageBlob,
    getImageBlob,
    deleteImageBlob,
    getAllImageBlobs,
    resolveImageSrc,
    compressImageFile,
    verifyPassword,
    setPassword,
    isDefaultPassword,
    isAuthenticated,
    setAuthenticated
  };
})();

/**
 * Raj Events & Decorations — Live Cloud Data Store (Supabase + Local Fallback)
 * - Public visitors read live data from Supabase `site_settings` (id = 1)
 * - Owner logs in with real Supabase Auth (Email + Password)
 * - Changes to details, services, collaborations, photos & password update EVERYWHERE instantly
 */
(function () {
  const CACHE_KEY = "raj_events_site_cache_v2";
  const cfg = window.RAJ_SUPABASE_CONFIG || {};
  const hasSupabase = Boolean(window.supabase && cfg.url && cfg.anonKey);
  const client = hasSupabase ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeWithDefaults(saved) {
    const base = clone(window.RAJ_DEFAULT_DATA || {});
    if (!saved || typeof saved !== "object") return base;
    return {
      brand: Object.assign({}, base.brand, saved.brand || {}),
      contact: Object.assign({}, base.contact, saved.contact || {}),
      collaborations: Array.isArray(saved.collaborations) ? saved.collaborations : base.collaborations,
      services: Array.isArray(saved.services) ? saved.services : base.services,
      gallery: Array.isArray(saved.gallery) ? saved.gallery : base.gallery
    };
  }

  function loadCachedData() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) return mergeWithDefaults(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
    return mergeWithDefaults(null);
  }

  function setCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }

  // Fetch latest live data from Supabase cloud
  async function loadDataAsync() {
    if (!client) return loadCachedData();
    try {
      const { data, error } = await client
        .from(cfg.table || "site_settings")
        .select("data")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        console.warn("Supabase read fallback:", error.message);
        return loadCachedData();
      }
      if (data && data.data && Object.keys(data.data).length > 0) {
        const merged = mergeWithDefaults(data.data);
        setCache(merged);
        return merged;
      }
      return loadCachedData();
    } catch (err) {
      console.warn("Supabase network fallback:", err);
      return loadCachedData();
    }
  }

  // Save live data to Supabase cloud (owner must be authenticated)
  async function saveDataAsync(siteData) {
    setCache(siteData);
    if (!client) throw new Error("Supabase is not configured.");

    const clean = clone(siteData);
    delete clean.ownerPasswordHash;

    const { error } = await client
      .from(cfg.table || "site_settings")
      .upsert(
        {
          id: 1,
          data: clean,
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      );

    if (error) throw error;
    return true;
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
          canvas.toBlob(
            (blob) => {
              if (!blob) reject(new Error("Image compression failed"));
              else resolve(blob);
            },
            "image/jpeg",
            quality
          );
        };
        img.onerror = () => reject(new Error("Could not read image"));
        img.src = ev.target.result;
      };
      reader.onerror = () => reject(new Error("Could not load file"));
      reader.readAsDataURL(file);
    });
  }

  // Upload compressed image directly to Supabase Storage bucket
  async function uploadPhotoToCloud(file) {
    if (!client) throw new Error("Supabase is not configured.");
    const blob = await compressImageFile(file);
    const bucket = cfg.bucket || "event-photos";
    const fileName = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(fileName, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { data } = client.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  }

  // Best-effort remove image from Supabase Storage if it belongs to our bucket
  async function deletePhotoFromCloud(publicUrl) {
    if (!client || !publicUrl) return;
    const bucket = cfg.bucket || "event-photos";
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return;
    const path = decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
    try {
      await client.storage.from(bucket).remove([path]);
    } catch {
      // ignore cleanup error
    }
  }

  // Real Supabase Auth (Owner Email + Password)
  async function signIn(email, password) {
    if (!client) throw new Error("Supabase is not configured.");
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) throw error;
    return data.session;
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
  }

  async function getSession() {
    if (!client) return null;
    const { data } = await client.auth.getSession();
    return data ? data.session : null;
  }

  async function updatePassword(newPassword) {
    if (!client) throw new Error("Supabase is not configured.");
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return true;
  }

  function resolveImageSrc(imageField) {
    return imageField || "";
  }

  window.RajStore = {
    hasSupabase,
    client,
    loadData: loadCachedData,
    loadDataAsync,
    saveDataAsync,
    uploadPhotoToCloud,
    deletePhotoFromCloud,
    resolveImageSrc,
    signIn,
    signOut,
    getSession,
    updatePassword,
    mergeWithDefaults
  };
})();

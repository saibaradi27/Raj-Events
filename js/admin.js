/**
 * Raj Events & Decorations — Live Cloud Owner Admin Controller (Supabase)
 */
(function () {
  let data = window.RajStore.loadData();

  function toast(msg, isError = false) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.style.background = isError ? "#b91c1c" : "var(--teal-deep)";
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setBusy(btn, busy, busyLabel) {
    if (!btn) return;
    if (busy) {
      btn.dataset.origLabel = btn.textContent;
      btn.textContent = busyLabel || "Saving...";
      btn.disabled = true;
    } else {
      btn.textContent = btn.dataset.origLabel || btn.textContent;
      btn.disabled = false;
    }
  }

  async function showDashboard() {
    document.getElementById("loginView").hidden = true;
    document.getElementById("dashboardView").hidden = false;
    data = await window.RajStore.loadDataAsync();
    populateDetailsForm();
    renderAdminGallery();
    renderServicesEditor();
    renderCollabsEditor();
  }

  function showLogin() {
    document.getElementById("dashboardView").hidden = true;
    document.getElementById("loginView").hidden = false;
  }

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === target));
    });
  });

  // Login / Logout (Real Supabase Auth)
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("ownerEmail").value.trim();
    const pin = document.getElementById("ownerPin").value;
    const err = document.getElementById("loginError");
    const btn = document.getElementById("loginSubmitBtn");

    err.textContent = "";
    setBusy(btn, true, "Signing in...");
    try {
      await window.RajStore.signIn(email, pin);
      document.getElementById("ownerPin").value = "";
      await showDashboard();
      toast("Welcome back! Connected to live cloud.");
    } catch (error) {
      err.textContent = error.message || "Invalid email or password.";
    } finally {
      setBusy(btn, false);
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await window.RajStore.signOut();
    showLogin();
  });

  // Business Details Form
  function populateDetailsForm() {
    const b = data.brand;
    const c = data.contact;
    document.getElementById("fBrandName").value = b.name || "";
    document.getElementById("fTagline").value = b.tagline || "";
    document.getElementById("fHeroSubtitle").value = b.heroSubtitle || "";
    document.getElementById("fHeroBadge").value = b.heroBadge || "";
    document.getElementById("fServiceAreas").value = b.serviceAreas || "";
    document.getElementById("fExpYears").value = b.experienceYears || "";
    document.getElementById("fEventsCount").value = b.eventsCompleted || "";
    document.getElementById("fOwnerName").value = c.ownerName || "";
    document.getElementById("fPhone").value = c.phone || "";
    document.getElementById("fWhatsapp").value = c.whatsappNumber || "";
    document.getElementById("fHours").value = c.hours || "";
    document.getElementById("fInstagram").value = c.instagram || "";
    document.getElementById("fEmail").value = c.email || "";
  }

  document.getElementById("detailsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("saveDetailsBtn");
    setBusy(btn, true, "Saving live...");

    data.brand.name = document.getElementById("fBrandName").value.trim();
    data.brand.tagline = document.getElementById("fTagline").value.trim();
    data.brand.heroSubtitle = document.getElementById("fHeroSubtitle").value.trim();
    data.brand.heroBadge = document.getElementById("fHeroBadge").value.trim();
    data.brand.serviceAreas = document.getElementById("fServiceAreas").value.trim();
    data.brand.experienceYears = document.getElementById("fExpYears").value.trim();
    data.brand.eventsCompleted = document.getElementById("fEventsCount").value.trim();

    data.contact.ownerName = document.getElementById("fOwnerName").value.trim();
    data.contact.phone = document.getElementById("fPhone").value.trim();
    data.contact.whatsappNumber = document.getElementById("fWhatsapp").value.trim();
    data.contact.hours = document.getElementById("fHours").value.trim();
    data.contact.instagram = document.getElementById("fInstagram").value.trim();
    data.contact.email = document.getElementById("fEmail").value.trim();

    try {
      await window.RajStore.saveDataAsync(data);
      toast("Live everywhere! Business details updated.");
    } catch (err) {
      toast("Save failed: " + (err.message || "Check Supabase setup SQL"), true);
    } finally {
      setBusy(btn, false);
    }
  });

  // Gallery Manager
  function renderAdminGallery() {
    const grid = document.getElementById("adminGalleryGrid");
    const items = data.gallery || [];

    grid.innerHTML = items
      .map(
        (item, idx) => `
      <div class="admin-photo-card">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <div class="admin-photo-body">
          <h4>${escapeHtml(item.title)}</h4>
          <div class="admin-photo-meta">${escapeHtml(item.category)} • ${escapeHtml(item.venue || "")}</div>
          <div class="admin-photo-actions">
            <button type="button" class="btn btn-outline btn-sm" data-hero="${idx}">
              ${data.brand.heroImage === item.image ? "★ Hero Photo" : "Set as Hero"}
            </button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${idx}">Delete</button>
          </div>
        </div>
      </div>`
      )
      .join("");

    grid.querySelectorAll("[data-hero]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-hero"));
        data.brand.heroImage = data.gallery[idx].image;
        try {
          await window.RajStore.saveDataAsync(data);
          renderAdminGallery();
          toast("Hero banner updated live everywhere!");
        } catch (err) {
          toast("Failed: " + err.message, true);
        }
      });
    });

    grid.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-del"));
        const removed = data.gallery[idx];
        if (!confirm(`Delete "${removed.title}" from the live gallery?`)) return;
        data.gallery.splice(idx, 1);
        try {
          await window.RajStore.saveDataAsync(data);
          await window.RajStore.deletePhotoFromCloud(removed.image);
          renderAdminGallery();
          toast("Photo deleted live.");
        } catch (err) {
          toast("Delete failed: " + err.message, true);
        }
      });
    });
  }

  document.getElementById("addPhotoForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("uploadPhotoBtn");
    const title = document.getElementById("pTitle").value.trim();
    const category = document.getElementById("pCategory").value;
    const venue = document.getElementById("pVenue").value.trim();
    const desc = document.getElementById("pDesc").value.trim();
    const urlInput = document.getElementById("pUrl").value.trim();
    const file = document.getElementById("pFile").files[0];

    if (!file && !urlInput) {
      toast("Please choose an image file or paste an image URL.", true);
      return;
    }

    setBusy(btn, true, "Uploading live...");
    try {
      let imageField = urlInput;
      if (file) {
        imageField = await window.RajStore.uploadPhotoToCloud(file);
      }

      data.gallery.unshift({
        id: "gal-" + Date.now(),
        title,
        category,
        venue: venue || data.brand.serviceAreas,
        description: desc,
        image: imageField,
        featured: true
      });

      await window.RajStore.saveDataAsync(data);
      e.target.reset();
      renderAdminGallery();
      toast("Photo published live everywhere!");
    } catch (err) {
      toast("Upload failed: " + (err.message || "Check Supabase storage bucket"), true);
    } finally {
      setBusy(btn, false);
    }
  });

  // Services Manager
  function renderServicesEditor() {
    const list = document.getElementById("adminServicesList");
    list.innerHTML = (data.services || [])
      .map(
        (srv, idx) => `
      <div class="editable-row" data-srv-idx="${idx}">
        <div class="form-grid">
          <div class="form-field">
            <label>Service Title</label>
            <input type="text" class="srv-title" value="${escapeHtml(srv.title)}" />
          </div>
          <div class="form-field">
            <label>Icon Style</label>
            <select class="srv-icon">
              ${["mandapam", "balloons", "cradle", "lotus", "music", "car", "default"]
                .map((ic) => `<option value="${ic}" ${srv.icon === ic ? "selected" : ""}>${ic}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-field full">
            <label>Description</label>
            <input type="text" class="srv-desc" value="${escapeHtml(srv.description)}" />
          </div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-srv="${idx}">Remove</button>
      </div>`
      )
      .join("");

    list.querySelectorAll("[data-del-srv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        data.services.splice(Number(btn.getAttribute("data-del-srv")), 1);
        renderServicesEditor();
      });
    });
  }

  document.getElementById("addServiceBtn").addEventListener("click", () => {
    data.services.push({
      id: "srv-" + Date.now(),
      title: "New Service",
      category: "Events",
      icon: "default",
      description: "Custom decoration and event setup tailored to your celebration."
    });
    renderServicesEditor();
  });

  document.getElementById("saveServicesBtn").addEventListener("click", async () => {
    const btn = document.getElementById("saveServicesBtn");
    setBusy(btn, true, "Saving live...");
    const rows = document.querySelectorAll("[data-srv-idx]");
    data.services = Array.from(rows).map((row, idx) => ({
      id: (data.services[idx] && data.services[idx].id) || "srv-" + idx,
      title: row.querySelector(".srv-title").value.trim(),
      icon: row.querySelector(".srv-icon").value,
      description: row.querySelector(".srv-desc").value.trim()
    }));
    try {
      await window.RajStore.saveDataAsync(data);
      toast("Services updated live everywhere!");
    } catch (err) {
      toast("Save failed: " + err.message, true);
    } finally {
      setBusy(btn, false);
    }
  });

  // Collaborations Manager
  function renderCollabsEditor() {
    const list = document.getElementById("adminCollabsList");
    list.innerHTML = (data.collaborations || [])
      .map(
        (col, idx) => `
      <div class="editable-row" data-col-idx="${idx}">
        <div class="form-grid">
          <div class="form-field">
            <label>Convention Hall / Partner Name</label>
            <input type="text" class="col-name" value="${escapeHtml(col.name)}" />
          </div>
          <div class="form-field">
            <label>Location</label>
            <input type="text" class="col-loc" value="${escapeHtml(col.location)}" />
          </div>
          <div class="form-field">
            <label>Badge / Role</label>
            <input type="text" class="col-role" value="${escapeHtml(col.role)}" />
          </div>
          <div class="form-field">
            <label>Description</label>
            <input type="text" class="col-desc" value="${escapeHtml(col.description)}" />
          </div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-del-col="${idx}">Remove</button>
      </div>`
      )
      .join("");

    list.querySelectorAll("[data-del-col]").forEach((btn) => {
      btn.addEventListener("click", () => {
        data.collaborations.splice(Number(btn.getAttribute("data-del-col")), 1);
        renderCollabsEditor();
      });
    });
  }

  document.getElementById("addCollabBtn").addEventListener("click", () => {
    data.collaborations.push({
      id: "col-" + Date.now(),
      name: "New Convention Hall",
      location: "Perkit / Armoor / Nizamabad",
      role: "Official Decoration Partner",
      description: "Custom stage, floral, and event decoration collaboration."
    });
    renderCollabsEditor();
  });

  document.getElementById("saveCollabsBtn").addEventListener("click", async () => {
    const btn = document.getElementById("saveCollabsBtn");
    setBusy(btn, true, "Saving live...");
    const rows = document.querySelectorAll("[data-col-idx]");
    data.collaborations = Array.from(rows).map((row, idx) => ({
      id: (data.collaborations[idx] && data.collaborations[idx].id) || "col-" + idx,
      name: row.querySelector(".col-name").value.trim(),
      location: row.querySelector(".col-loc").value.trim(),
      role: row.querySelector(".col-role").value.trim(),
      description: row.querySelector(".col-desc").value.trim()
    }));
    try {
      await window.RajStore.saveDataAsync(data);
      toast("Venue collaborations updated live!");
    } catch (err) {
      toast("Save failed: " + err.message, true);
    } finally {
      setBusy(btn, false);
    }
  });

  // Real Cloud Password Update (updates everywhere instantly!)
  document.getElementById("changePinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = document.getElementById("newPin").value;
    const p2 = document.getElementById("confirmPin").value;
    const btn = document.getElementById("updatePinBtn");
    if (p1 !== p2) {
      toast("Passwords do not match.", true);
      return;
    }
    setBusy(btn, true, "Updating...");
    try {
      await window.RajStore.updatePassword(p1);
      e.target.reset();
      toast("Password updated everywhere immediately!");
    } catch (err) {
      toast("Password update failed: " + err.message, true);
    } finally {
      setBusy(btn, false);
    }
  });

  // Backup / Restore JSON
  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  document.getElementById("exportJsonBtn").addEventListener("click", () => {
    downloadFile("raj-events-backup.json", JSON.stringify(data, null, 2), "application/json");
    toast("Backup JSON downloaded!");
  });

  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const imported = window.RajStore.mergeWithDefaults(JSON.parse(reader.result));
        await window.RajStore.saveDataAsync(imported);
        data = imported;
        populateDetailsForm();
        renderAdminGallery();
        renderServicesEditor();
        renderCollabsEditor();
        toast("Backup restored live everywhere!");
      } catch (err) {
        toast("Import failed: " + err.message, true);
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("resetDataBtn").addEventListener("click", async () => {
    if (!confirm("Reset live cloud data back to default photos & text?")) return;
    try {
      const defaults = window.RajStore.mergeWithDefaults(null);
      await window.RajStore.saveDataAsync(defaults);
      data = defaults;
      populateDetailsForm();
      renderAdminGallery();
      renderServicesEditor();
      renderCollabsEditor();
      toast("Live site reset to defaults.");
    } catch (err) {
      toast("Reset failed: " + err.message, true);
    }
  });

  // Boot — restore existing Supabase session automatically
  (async function boot() {
    const session = await window.RajStore.getSession();
    if (session) {
      await showDashboard();
    } else {
      showLogin();
    }
  })();
})();

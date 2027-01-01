/**
 * Raj Events & Decorations — Owner Admin Panel Controller
 */
(function () {
  let data = window.RajStore.loadData();

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showDashboard() {
    document.getElementById("loginView").hidden = true;
    document.getElementById("dashboardView").hidden = false;
    populateDetailsForm();
    renderAdminGallery();
    renderServicesEditor();
    renderCollabsEditor();
  }

  function showLogin() {
    document.getElementById("dashboardView").hidden = true;
    document.getElementById("loginView").hidden = false;
    const hint = document.getElementById("defaultPinHint");
    if (hint) hint.hidden = !window.RajStore.isDefaultPassword();
  }

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === target));
    });
  });

  // Login / Logout
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pin = document.getElementById("ownerPin").value.trim();
    const err = document.getElementById("loginError");
    const ok = await window.RajStore.verifyPassword(pin);
    if (!ok) {
      err.textContent = "Incorrect password. Please try again.";
      return;
    }
    err.textContent = "";
    window.RajStore.setAuthenticated(true);
    document.getElementById("ownerPin").value = "";
    showDashboard();
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    window.RajStore.setAuthenticated(false);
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

  document.getElementById("detailsForm").addEventListener("submit", (e) => {
    e.preventDefault();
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

    window.RajStore.saveData(data);
    toast("Business details saved!");
  });

  // Gallery Manager
  async function renderAdminGallery() {
    const grid = document.getElementById("adminGalleryGrid");
    const items = await Promise.all(
      (data.gallery || []).map(async (item) => ({
        ...item,
        src: await window.RajStore.resolveImageSrc(item.image)
      }))
    );

    grid.innerHTML = items
      .map(
        (item, idx) => `
      <div class="admin-photo-card">
        <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.title)}" />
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
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-hero"));
        data.brand.heroImage = data.gallery[idx].image;
        window.RajStore.saveData(data);
        renderAdminGallery();
        toast("Hero banner photo updated!");
      });
    });

    grid.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-del"));
        const removed = data.gallery[idx];
        if (!confirm(`Delete "${removed.title}" from the gallery?`)) return;
        if (removed.image && removed.image.startsWith("idb:")) {
          await window.RajStore.deleteImageBlob(removed.image.slice(4));
        }
        data.gallery.splice(idx, 1);
        window.RajStore.saveData(data);
        renderAdminGallery();
        toast("Photo removed.");
      });
    });
  }

  document.getElementById("addPhotoForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("pTitle").value.trim();
    const category = document.getElementById("pCategory").value;
    const venue = document.getElementById("pVenue").value.trim();
    const desc = document.getElementById("pDesc").value.trim();
    const urlInput = document.getElementById("pUrl").value.trim();
    const file = document.getElementById("pFile").files[0];

    let imageField = "";
    if (file) {
      try {
        const dataUrl = await window.RajStore.compressImageFile(file);
        const mediaId = "photo_" + Date.now();
        await window.RajStore.saveImageBlob(mediaId, dataUrl);
        imageField = "idb:" + mediaId;
      } catch (err) {
        toast("Failed to process image file.");
        return;
      }
    } else if (urlInput) {
      imageField = urlInput;
    } else {
      toast("Please upload an image file or paste an image URL.");
      return;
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

    window.RajStore.saveData(data);
    e.target.reset();
    renderAdminGallery();
    toast("New photo added to gallery!");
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

  document.getElementById("saveServicesBtn").addEventListener("click", () => {
    const rows = document.querySelectorAll("[data-srv-idx]");
    data.services = Array.from(rows).map((row, idx) => ({
      id: (data.services[idx] && data.services[idx].id) || "srv-" + idx,
      title: row.querySelector(".srv-title").value.trim(),
      icon: row.querySelector(".srv-icon").value,
      description: row.querySelector(".srv-desc").value.trim()
    }));
    window.RajStore.saveData(data);
    toast("Services updated!");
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

  document.getElementById("saveCollabsBtn").addEventListener("click", () => {
    const rows = document.querySelectorAll("[data-col-idx]");
    data.collaborations = Array.from(rows).map((row, idx) => ({
      id: (data.collaborations[idx] && data.collaborations[idx].id) || "col-" + idx,
      name: row.querySelector(".col-name").value.trim(),
      location: row.querySelector(".col-loc").value.trim(),
      role: row.querySelector(".col-role").value.trim(),
      description: row.querySelector(".col-desc").value.trim()
    }));
    window.RajStore.saveData(data);
    toast("Venue collaborations saved!");
  });

  // Security & Password Change
  document.getElementById("changePinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = document.getElementById("newPin").value;
    const p2 = document.getElementById("confirmPin").value;
    if (p1 !== p2) {
      toast("Passwords do not match.");
      return;
    }
    await window.RajStore.setPassword(p1);
    e.target.reset();
    const hint = document.getElementById("defaultPinHint");
    if (hint) hint.hidden = true;
    toast("Owner password updated successfully!");
  });

  // Export Helper (inlines any IndexedDB uploaded images so file is portable)
  async function buildPortableData() {
    const clone = JSON.parse(JSON.stringify(data));
    if (clone.brand.heroImage && clone.brand.heroImage.startsWith("idb:")) {
      const blob = await window.RajStore.getImageBlob(clone.brand.heroImage.slice(4));
      if (blob) clone.brand.heroImage = blob;
    }
    for (const item of clone.gallery) {
      if (item.image && item.image.startsWith("idb:")) {
        const blob = await window.RajStore.getImageBlob(item.image.slice(4));
        if (blob) item.image = blob;
      }
    }
    return clone;
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  document.getElementById("exportJsBtn").addEventListener("click", async () => {
    const portable = await buildPortableData();
    const js = `/**\n * Raj Events & Decorations — Exported Website Data\n */\nwindow.RAJ_DEFAULT_DATA = ${JSON.stringify(portable, null, 2)};\n`;
    downloadFile("site-data.js", js, "application/javascript");
    toast("Exported site-data.js! Replace data/site-data.js to publish.");
  });

  document.getElementById("exportJsonBtn").addEventListener("click", async () => {
    const portable = await buildPortableData();
    downloadFile("raj-events-backup.json", JSON.stringify(portable, null, 2), "application/json");
    toast("Backup JSON downloaded!");
  });

  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        data = imported;
        window.RajStore.saveData(data);
        showDashboard();
        toast("Backup imported successfully!");
      } catch {
        toast("Invalid backup JSON file.");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("resetDataBtn").addEventListener("click", () => {
    if (!confirm("Reset all website text, gallery items, and edits back to default?")) return;
    window.RajStore.resetData();
    data = window.RajStore.loadData();
    showDashboard();
    toast("Website reset to defaults.");
  });

  // Boot
  if (window.RajStore.isAuthenticated()) {
    showDashboard();
  } else {
    showLogin();
  }
})();

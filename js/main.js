/**
 * Raj Events & Decorations — Main Frontend Interactivity
 * Hydrates dynamic content, gallery filters, lightbox dialog,
 * ambient petals, scroll reveals & WhatsApp booking submission.
 */
(function () {
  const ICONS = {
    mandapam: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M5 20V9"/><path d="M19 20V9"/><path d="M2 9l10-6 10 6"/><path d="M9 20v-5a3 3 0 0 1 6 0v5"/></svg>`,
    balloons: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="9" cy="8" rx="4" ry="5"/><ellipse cx="16" cy="9" rx="3.5" ry="4.5"/><path d="M9 13v7"/><path d="M16 13.5c0 2.5-2 3.5-2 6.5"/></svg>`,
    cradle: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-4Z"/><path d="M7 10V6"/><path d="M17 10V6"/><path d="M5 21c3.5-2 10.5-2 14 0"/></svg>`,
    lotus: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4c-2.5 3-3.5 6-3.5 8.5a3.5 3.5 0 0 0 7 0C15.5 10 14.5 7 12 4Z"/><path d="M12 16c-3.5-.4-6.5-2.6-8-6 2.8.2 5 1.8 6.4 4"/><path d="M12 16c3.5-.4 6.5-2.6 8-6-2.8.2-5 1.8-6.4 4"/><path d="M6 20h12"/></svg>`,
    music: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    car: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14v-5l-2-5H7l-2 5v5Z"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/><path d="M5 12h14"/></svg>`,
    default: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.9 6.6L22 9.3l-5.4 4.7L18.2 21 12 17.3 5.8 21l1.6-7L2 9.3l7.1-.7L12 2Z"/></svg>`
  };

  let siteData = window.RajStore.loadData();
  let resolvedGallery = [];
  let filteredGallery = [];
  let activeCategory = "All";
  let currentLightboxIndex = 0;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function createAmbientPetals() {
    const host = document.getElementById("ambientPetals");
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["gold", "rose", "teal"];
    for (let i = 0; i < 12; i++) {
      const p = document.createElement("span");
      p.className = `petal ${colors[i % colors.length]}`;
      p.style.left = `${(i * 8.7 + 4) % 96}%`;
      p.style.animationDuration = `${16 + (i % 5) * 3.5}s`;
      p.style.animationDelay = `${-i * 1.9}s`;
      p.style.width = `${10 + (i % 3) * 4}px`;
      p.style.height = `${10 + (i % 3) * 4}px`;
      host.appendChild(p);
    }
  }

  function applyTextBindings() {
    const { brand, contact, collaborations } = siteData;
    document.title = `${brand.name} — ${brand.serviceAreas}`;

    const bindings = {
      brandName: brand.name,
      heroSubtitle: brand.heroSubtitle,
      heroBadge: brand.heroBadge,
      experienceYears: brand.experienceYears,
      eventsCompleted: brand.eventsCompleted,
      collabCount: String((collaborations || []).length),
      serviceAreas: brand.serviceAreas,
      serviceAreasPill: `Serving ${brand.serviceAreas.replace(/,&|\s*&\s*/g, " • ").replace(/,\s*/g, " • ")}`,
      ownerName: contact.ownerName,
      phone: contact.phone,
      hours: contact.hours
    };

    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (bindings[key] !== undefined) el.textContent = bindings[key];
    });

    const headline = document.getElementById("heroHeadline");
    if (headline && brand.tagline) {
      const words = brand.tagline.trim().split(/\s+/);
      if (words.length >= 3) {
        const last = words.pop();
        const highlight = words.pop();
        headline.innerHTML = `${escapeHtml(words.join(" "))} <span class="accent-word">${escapeHtml(highlight)}</span> ${escapeHtml(last)}`;
      } else {
        headline.textContent = brand.tagline;
      }
    }

    const phoneClean = (contact.phone || "").replace(/\D/g, "");
    const waClean = (contact.whatsappNumber || phoneClean).replace(/\D/g, "");
    const waUrl = `https://wa.me/${waClean}?text=${encodeURIComponent(contact.whatsappGreeting || "Hello! I would like to inquire about event decoration.")}`;

    const callCard = document.getElementById("callLinkCard");
    if (callCard) callCard.href = `tel:+91${phoneClean.slice(-10)}`;
    const footerCall = document.getElementById("footerCallBtn");
    if (footerCall) footerCall.href = `tel:+91${phoneClean.slice(-10)}`;
    const mobCall = document.getElementById("mobCallBtn");
    if (mobCall) mobCall.href = `tel:+91${phoneClean.slice(-10)}`;
    const waCard = document.getElementById("waLinkCard");
    if (waCard) waCard.href = waUrl;
    const mobWa = document.getElementById("mobWaBtn");
    if (mobWa) mobWa.href = waUrl;
    const fabWa = document.getElementById("fabWhatsapp");
    if (fabWa) fabWa.href = waUrl;

    const ig = document.getElementById("footerInstagram");
    if (ig) {
      if (contact.instagram) {
        ig.href = contact.instagram.startsWith("http") ? contact.instagram : `https://instagram.com/${contact.instagram.replace("@", "")}`;
        ig.hidden = false;
      } else {
        ig.hidden = true;
      }
    }

    const emailEl = document.getElementById("footerEmail");
    if (emailEl) {
      if (contact.email) {
        emailEl.href = `mailto:${contact.email}`;
        emailEl.textContent = contact.email;
        emailEl.hidden = false;
      } else {
        emailEl.hidden = true;
      }
    }

    document.getElementById("currentYear").textContent = new Date().getFullYear();
  }

  async function applyHeroImage() {
    const imgEl = document.getElementById("heroImage");
    if (!imgEl) return;
    const src = await window.RajStore.resolveImageSrc(siteData.brand.heroImage);
    if (src) imgEl.src = src;
  }

  function renderServices() {
    const grid = document.getElementById("servicesGrid");
    const dots = document.getElementById("servicesDots");
    if (!grid) return;
    const services = siteData.services || [];
    grid.innerHTML = services
      .map(
        (srv, idx) => `
      <article class="service-card pop-reveal delay-${(idx % 6) + 1}">
        <div class="service-icon" aria-hidden="true">${ICONS[srv.icon] || ICONS.default}</div>
        <h3>${escapeHtml(srv.title)}</h3>
        <p>${escapeHtml(srv.description)}</p>
      </article>`
      )
      .join("");

    if (dots && services.length > 1) {
      dots.innerHTML = services
        .map((_, idx) => `<button type="button" class="${idx === 0 ? "active" : ""}" aria-label="Go to service ${idx + 1}"></button>`)
        .join("");

      const cards = grid.querySelectorAll(".service-card");
      const dotBtns = dots.querySelectorAll("button");

      dotBtns.forEach((btn, idx) => {
        btn.addEventListener("click", () => {
          cards[idx].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        });
      });

      grid.addEventListener(
        "scroll",
        () => {
          const mid = grid.scrollLeft + grid.clientWidth / 2;
          let activeIdx = 0;
          let bestDist = Infinity;
          cards.forEach((card, i) => {
            const cMid = card.offsetLeft + card.offsetWidth / 2;
            const d = Math.abs(cMid - mid);
            if (d < bestDist) {
              bestDist = d;
              activeIdx = i;
            }
          });
          dotBtns.forEach((b, i) => b.classList.toggle("active", i === activeIdx));
        },
        { passive: true }
      );
    }
  }

  function renderCollaborations() {
    const grid = document.getElementById("collabGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.collaborations || [])
      .map(
        (col, idx) => `
      <article class="collab-card reveal reveal-delay-${(idx % 2) + 1}">
        <span class="collab-pill">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L14.9 8.6L22 9.3L16.6 14L18.2 21L12 17.3L5.8 21L7.4 14L2 9.3L9.1 8.6L12 2Z"/></svg>
          ${escapeHtml(col.role || "Venue Partner")}
        </span>
        <h3>${escapeHtml(col.name)}</h3>
        <div class="collab-location">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          ${escapeHtml(col.location)}
        </div>
        <p>${escapeHtml(col.description)}</p>
      </article>`
      )
      .join("");
  }

  async function prepareGallery() {
    const list = siteData.gallery || [];
    resolvedGallery = await Promise.all(
      list.map(async (item) => ({
        ...item,
        resolvedSrc: await window.RajStore.resolveImageSrc(item.image)
      }))
    );
    renderFilterBar();
    renderGallery();
  }

  function renderFilterBar() {
    const bar = document.getElementById("filterBar");
    if (!bar) return;
    const cats = ["All", ...new Set(resolvedGallery.map((g) => g.category).filter(Boolean))];
    bar.innerHTML = cats
      .map(
        (cat) => `
      <button type="button" class="filter-btn ${cat === activeCategory ? "active" : ""}" data-cat="${escapeHtml(cat)}">
        ${escapeHtml(cat)}
      </button>`
      )
      .join("");

    bar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-cat");
        bar.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderGallery();
      });
    });
  }

  function renderGallery() {
    const grid = document.getElementById("galleryGrid");
    if (!grid) return;

    filteredGallery = activeCategory === "All"
      ? resolvedGallery
      : resolvedGallery.filter((g) => g.category === activeCategory);

    if (!filteredGallery.length) {
      grid.innerHTML = `<div class="gallery-empty">No photos in this category yet. Check back soon!</div>`;
      return;
    }

    grid.innerHTML = filteredGallery
      .map((item, idx) => {
        const isWide = activeCategory === "All" && idx === 0 && filteredGallery.length >= 4;
        return `
        <article class="gallery-card ${isWide ? "wide" : ""} reveal is-visible" data-index="${idx}" tabindex="0" role="button" aria-label="View ${escapeHtml(item.title)}">
          <img src="${escapeHtml(item.resolvedSrc)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <div class="gallery-overlay">
            <span class="gallery-tag">${escapeHtml(item.category || "Event")}</span>
            <h3>${escapeHtml(item.title)}</h3>
            <span class="gallery-meta">${escapeHtml(item.venue || siteData.brand.serviceAreas)}</span>
          </div>
        </article>`;
      })
      .join("");

    grid.querySelectorAll(".gallery-card").forEach((card) => {
      const open = () => openLightbox(Number(card.getAttribute("data-index")));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function setupLightbox() {
    const dialog = document.getElementById("galleryLightbox");
    if (!dialog) return;

    const closeBtn = document.getElementById("lightboxClose");
    const prevBtn = document.getElementById("lightboxPrev");
    const nextBtn = document.getElementById("lightboxNext");
    const bookBtn = document.getElementById("lightboxBookBtn");

    closeBtn.addEventListener("click", () => dialog.close());
    prevBtn.addEventListener("click", () => stepLightbox(-1));
    nextBtn.addEventListener("click", () => stepLightbox(1));

    bookBtn.addEventListener("click", () => {
      const item = filteredGallery[currentLightboxIndex];
      dialog.close();
      if (item) {
        const notes = document.getElementById("eventNotes");
        if (notes) notes.value = `I liked the "${item.title}" theme from your gallery.`;
      }
    });

    // Backdrop click fallback for browsers without closedby="any"
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });

    // Touch swipe support for mobile lightbox
    let touchStartX = 0;
    dialog.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].screenX;
      },
      { passive: true }
    );
    dialog.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(dx) > 50) {
          stepLightbox(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

    document.addEventListener("keydown", (e) => {
      if (!dialog.open) return;
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });
  }

  function openLightbox(index) {
    const dialog = document.getElementById("galleryLightbox");
    if (!dialog || !filteredGallery[index]) return;
    currentLightboxIndex = index;
    updateLightboxContent();
    dialog.showModal();
  }

  function stepLightbox(delta) {
    if (!filteredGallery.length) return;
    currentLightboxIndex = (currentLightboxIndex + delta + filteredGallery.length) % filteredGallery.length;
    updateLightboxContent();
  }

  function updateLightboxContent() {
    const item = filteredGallery[currentLightboxIndex];
    if (!item) return;
    const img = document.getElementById("lightboxImg");
    img.src = item.resolvedSrc;
    img.alt = item.title;
    document.getElementById("lightboxTitle").textContent = item.title;
    document.getElementById("lightboxDesc").textContent = [item.description, item.venue].filter(Boolean).join(" • ");
  }

  function setupBookingForm() {
    const form = document.getElementById("bookingForm");
    if (!form) return;

    const dateInput = document.getElementById("eventDate");
    if (dateInput) {
      dateInput.min = new Date().toISOString().split("T")[0];
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("custName").value.trim();
      const phone = document.getElementById("custPhone").value.trim();
      const type = document.getElementById("eventType").value;
      const date = document.getElementById("eventDate").value;
      const venue = document.getElementById("eventVenue").value;
      const notes = document.getElementById("eventNotes").value.trim();

      const waClean = (siteData.contact.whatsappNumber || siteData.contact.phone || "919966144277").replace(/\D/g, "");
      const msg = [
        `Namaste ${siteData.contact.ownerName}!`,
        `New Booking Inquiry — ${siteData.brand.name}`,
        `--------------------------------`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Event Type: ${type}`,
        `Event Date: ${date}`,
        `Venue / Area: ${venue}`,
        notes ? `Details: ${notes}` : ""
      ]
        .filter(Boolean)
        .join("\n");

      window.open(`https://wa.me/${waClean}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    });
  }

  function setupHeaderAndNav() {
    const header = document.getElementById("siteHeader");
    const toggle = document.getElementById("mobileToggle");
    const navLinks = document.getElementById("navLinks");

    window.addEventListener("scroll", () => {
      header.classList.toggle("scrolled", window.scrollY > 24);
    });

    if (toggle && navLinks) {
      toggle.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(isOpen));
      });
      navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          navLinks.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Active section highlight
    const sections = document.querySelectorAll("main section[id], footer[id]");
    const anchors = document.querySelectorAll(".nav-links a");
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          anchors.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  function setupRevealObserver() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll(".reveal:not(.is-visible), .pop-reveal:not(.is-visible)").forEach((el) => observer.observe(el));
  }

  async function init() {
    createAmbientPetals();
    applyTextBindings();
    renderServices();
    renderCollaborations();
    setupHeaderAndNav();
    setupLightbox();
    setupBookingForm();
    setupRevealObserver();
    await Promise.all([applyHeroImage(), prepareGallery()]);

    // Fetch latest live cloud data from Supabase & refresh view seamlessly
    if (window.RajStore.loadDataAsync) {
      const liveData = await window.RajStore.loadDataAsync();
      siteData = liveData;
      applyTextBindings();
      renderServices();
      renderCollaborations();
      setupRevealObserver();
      await Promise.all([applyHeroImage(), prepareGallery()]);
    }
  }

  init();
})();

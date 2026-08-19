(() => {
  "use strict";

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

  document.addEventListener("DOMContentLoaded", () => {
    const nav = $(".fixed-nav");
    const backToTop = $("#backToTop");
    const toastEl = $("#siteToast");
    const toast = toastEl && window.bootstrap ? new bootstrap.Toast(toastEl, { delay: 4200 }) : null;

    const showToast = (message) => {
      const messageEl = $("#toastMessage");
      if (messageEl) messageEl.textContent = message;
      toast?.show();
    };

    /* Navigation state */
    const handleScroll = () => {
      const y = window.scrollY;
      nav?.classList.toggle("scrolled", y > 60);
      backToTop?.classList.toggle("show", y > 600);

      let currentId = "";
      $$("main section[id]").forEach((section) => {
        if (y >= section.offsetTop - 180) currentId = section.id;
      });
      $$(".navbar .nav-link").forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    $$(".navbar .nav-link").forEach((link) => link.addEventListener("click", () => {
      const collapseEl = $("#mainNav");
      if (collapseEl?.classList.contains("show") && window.bootstrap) bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
    }));

    /* Scroll reveals */
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px" });
    $$(".reveal").forEach((el) => revealObserver.observe(el));

    /* Animated impact numbers */
    const countObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.target || 0);
        const duration = 1300;
        const start = performance.now();
        const tick = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(target * eased).toLocaleString("en-IN");
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        observer.unobserve(el);
      });
    }, { threshold: 0.6 });
    $$(".count-up").forEach((el) => countObserver.observe(el));

    /* Interactive Delhi map */
    const zoneData = {
      central: { code: "DEL · 01", title: "Central Delhi", copy: "Dense, historic and mixed-use communities balancing heritage, mobility, public space and modern residential needs.", types: ["Plotted colonies", "Apartment associations", "Federations"] },
      north: { code: "DEL · 02", title: "North Delhi", copy: "Established colonies, education hubs and rapidly evolving residential pockets working across infrastructure, green space and safety.", types: ["DDA pockets", "Plotted colonies", "Large communities"] },
      south: { code: "DEL · 03", title: "South Delhi", copy: "A varied residential landscape of planned colonies, cooperative societies and dense neighbourhoods with strong civic participation.", types: ["CGHS", "Plotted colonies", "Apartment associations"] },
      east: { code: "DEL · 04", title: "East Delhi", copy: "High-density residential communities addressing waste, mobility, waterlogging, safety and shared public infrastructure.", types: ["DDA housing", "EWS communities", "Federations"] },
      west: { code: "DEL · 05", title: "West Delhi", copy: "Large residential clusters, mature colonies and community networks improving public space, parking, water and local governance.", types: ["Large communities", "DDA pockets", "Plotted colonies"] }
    };
    const zoneDetail = $("#zoneDetail");
    $$(".zone-shape").forEach((button) => button.addEventListener("click", () => {
      $$(".zone-shape").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      const data = zoneData[button.dataset.zone];
      if (!data || !zoneDetail) return;
      zoneDetail.animate([{ opacity: .15, transform: "translateY(7px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
      zoneDetail.innerHTML = `<span class="zone-code">${data.code}</span><h3>${data.title}</h3><p>${data.copy}</p><ul>${data.types.map((type) => `<li>${type}</li>`).join("")}</ul>`;
    }));

    /* Auto-moving, manually draggable story and award tracks */
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $$('[data-drag-track]').forEach((shell) => {
      const track = shell.firstElementChild;
      if (!track || !track.children.length) return;

      const originals = [...track.children];
      originals.forEach((child) => {
        const clone = child.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.tabIndex = -1;
        track.appendChild(clone);
      });

      const reverse = track.classList.contains("award-reverse");
      let paused = false;
      let dragging = false;
      let startX = 0;
      let startScroll = 0;
      let lastTime = performance.now();

      requestAnimationFrame(() => {
        if (reverse) shell.scrollLeft = track.scrollWidth / 2;
      });

      const animate = (time) => {
        const dt = Math.min(time - lastTime, 32);
        lastTime = time;
        if (!paused && !dragging && !reduceMotion) {
          const speed = shell.classList.contains("cinematic-track-wrap") ? 0.027 : 0.023;
          shell.scrollLeft += (reverse ? -1 : 1) * dt * speed;
          const midpoint = track.scrollWidth / 2;
          if (!reverse && shell.scrollLeft >= midpoint) shell.scrollLeft -= midpoint;
          if (reverse && shell.scrollLeft <= 1) shell.scrollLeft += midpoint;
        }
        requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);

      shell.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        dragging = true;
        startX = event.clientX;
        startScroll = shell.scrollLeft;
        shell.classList.add("is-dragging");
        shell.setPointerCapture?.(event.pointerId);
      });
      shell.addEventListener("pointermove", (event) => {
        if (!dragging) return;
        shell.scrollLeft = startScroll - (event.clientX - startX) * 1.2;
      });
      const stopDrag = () => { dragging = false; shell.classList.remove("is-dragging"); };
      shell.addEventListener("pointerup", stopDrag);
      shell.addEventListener("pointercancel", stopDrag);
      shell.addEventListener("mouseenter", () => { paused = true; });
      shell.addEventListener("mouseleave", () => { paused = false; stopDrag(); });
      shell.addEventListener("focusin", () => { paused = true; });
      shell.addEventListener("focusout", () => { paused = false; });
    });

    /* Classification and award information modals */
    const categoryCopy = {
      "Plotted Colony RWA": "For independent-house colonies, blocks and neighbourhood associations with resident-led management.",
      "DDA Housing RWA": "For registered resident associations representing DDA flats, residential pockets or schemes.",
      "CGHS and Apartment Association": "For cooperative group housing societies and resident-managed multi-storey apartment communities.",
      "Large Residential Community": "For large complexes and integrated residential townships with formal resident representation.",
      "Affordable and EWS Community": "For associations serving affordable, rehabilitation or economically weaker-section housing.",
      "Federation of RWAs": "For bodies formally representing multiple RWAs, blocks, sectors or residential communities.",
      "Emerging RWA": "For a newly established resident association showing credible leadership and strong early impact."
    };
    const categoryModalEl = $("#categoryModal");
    const awardModalEl = $("#awardModal");
    $$('[data-category-info]').forEach((button) => button.addEventListener("click", () => {
      const title = button.dataset.categoryInfo;
      $("#categoryModalTitle").textContent = title;
      $("#categoryModalCopy").textContent = categoryCopy[title] || "Our team can help confirm the most relevant classification for this RWA.";
      if (window.bootstrap) bootstrap.Modal.getOrCreateInstance(categoryModalEl).show();
    }));
    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-award]");
      if (!button || button.getAttribute("aria-hidden") === "true") return;
      $("#awardModalTitle").textContent = button.dataset.award;
      $("#awardModalCopy").textContent = button.dataset.awardCopy;
      if (window.bootstrap) bootstrap.Modal.getOrCreateInstance(awardModalEl).show();
    });

    /* Partner deck request state */
    $$('[data-partner-action="deck"]').forEach((button) => button.addEventListener("click", () => {
      setTimeout(() => { const select = $("#partnershipInterest"); if (select) select.value = "deck"; }, 200);
    }));

    /* Generic demonstration forms */
    $$(".demo-form").forEach((form) => form.addEventListener("submit", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
      }
      showToast(form.dataset.success || "Thank you. Your details have been received.");
      const modal = form.closest(".modal");
      if (modal && window.bootstrap) bootstrap.Modal.getOrCreateInstance(modal).hide();
      form.reset();
      form.classList.remove("was-validated");
    }));

    /* Multi-step nomination form */
    const nominationForm = $("#nominationForm");
    if (nominationForm) {
      let currentStep = 1;
      const maxStep = 4;
      const prevButton = $("#prevStep");
      const nextButton = $("#nextStep");
      const submitButton = $("#submitNomination");

      const validateStep = (step) => {
        const panel = $(`.form-step[data-step="${step}"]`, nominationForm);
        const required = $$('input[required], select[required], textarea[required]', panel);
        let valid = true;
        required.forEach((field) => {
          field.classList.toggle("is-invalid", !field.checkValidity());
          if (!field.checkValidity()) valid = false;
        });
        if (!valid) required.find((field) => !field.checkValidity())?.focus();
        return valid;
      };

      const updateStep = () => {
        $$(".form-step", nominationForm).forEach((panel) => panel.classList.toggle("active", Number(panel.dataset.step) === currentStep));
        $$(".nomination-progress button").forEach((button, index) => {
          const step = index + 1;
          button.classList.toggle("active", step === currentStep);
          button.classList.toggle("done", step < currentStep);
        });
        const progress = $("#nominationProgress");
        if (progress) progress.style.width = `${((currentStep - 1) / (maxStep - 1)) * 100}%`;
        prevButton.classList.toggle("d-none", currentStep === 1);
        nextButton.classList.toggle("d-none", currentStep === maxStep);
        submitButton.classList.toggle("d-none", currentStep !== maxStep);
        $(".nomination-modal .modal-body")?.scrollTo({ top: 0, behavior: "smooth" });
      };

      nextButton?.addEventListener("click", () => { if (validateStep(currentStep) && currentStep < maxStep) { currentStep += 1; updateStep(); } });
      prevButton?.addEventListener("click", () => { if (currentStep > 1) { currentStep -= 1; updateStep(); } });
      $$(".nomination-progress button").forEach((button, index) => button.addEventListener("click", () => {
        const target = index + 1;
        if (target < currentStep || validateStep(currentStep)) { currentStep = target; updateStep(); }
      }));
      nominationForm.addEventListener("input", (event) => event.target.classList.remove("is-invalid"));

      const story = $('textarea[name="impact_story"]', nominationForm);
      story?.addEventListener("input", () => {
        const words = story.value.trim() ? story.value.trim().split(/\s+/).length : 0;
        $("#wordCount").textContent = Math.min(words, 300);
        if (words > 300) story.value = story.value.trim().split(/\s+/).slice(0, 300).join(" ");
      });

      $("#saveDraft")?.addEventListener("click", () => {
        const data = {};
        new FormData(nominationForm).forEach((value, key) => { if (typeof value === "string") data[key] = value; });
        try {
          localStorage.setItem("rwaDelhiNominationDraft", JSON.stringify(data));
          showToast("Demo nomination draft saved on this device.");
        } catch {
          showToast("Draft is ready. Browser storage is not available in this mode.");
        }
      });

      nominationForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!validateStep(currentStep)) return;
        showToast("Nomination demo submitted successfully. Connect a backend before public launch.");
        if (window.bootstrap) bootstrap.Modal.getOrCreateInstance($("#nominationModal")).hide();
        nominationForm.reset();
        $("#wordCount").textContent = "0";
        currentStep = 1;
        updateStep();
      });
      updateStep();
    }

    /* Friendly file-selection labels */
    $$(".upload-box input[type='file']").forEach((input) => input.addEventListener("change", () => {
      const hint = input.parentElement.querySelector("span");
      if (hint && input.files.length) hint.textContent = `${input.files.length} file${input.files.length > 1 ? "s" : ""} selected`;
    }));
  });
})();

(function () {
  const STORAGE_KEY = "offline_resume_pro_saved_v1";
  const D = window.APP_DATA;
  const R = window.RESUME_RENDERER;

  const state = {
    screen: "home", // "home" | "editor" | "preview"
    homeTab: "posts", // "posts" | "templates" | "saved"
    category: "school", // "school" | "mnc"
    editorTab: 0, // 0..4
    savedResumes: [],
    current: null,
    exportBusy: false
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.add("hidden"), 2500);
  }

  function loadStore() {
    let raw = "[]";
    if (window.AndroidBridge && AndroidBridge.loadResumesStore) {
      raw = AndroidBridge.loadResumesStore();
    } else {
      raw = localStorage.getItem(STORAGE_KEY) || "[]";
    }
    try {
      const parsed = JSON.parse(raw);
      state.savedResumes = Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      state.savedResumes = [];
    }
  }

  function persistStore() {
    const raw = JSON.stringify(state.savedResumes);
    try {
      localStorage.setItem(STORAGE_KEY, raw);
    } catch (_) {}
    if (window.AndroidBridge && AndroidBridge.saveResumesStore) {
      AndroidBridge.saveResumesStore(raw);
    }
  }

  function saveCurrentResume(silent) {
    if (!state.current) return;
    const c = state.current;
    const role = D.getRole(c.rolePresetId);
    c.profileTitle = (c.fullName || "").trim()
      ? `${c.fullName.trim()} - ${(c.postAppliedFor || role.shortLabel).trim()}`
      : `${role.title} Draft`;
    c.updatedAtIso = new Date().toISOString();

    const idx = state.savedResumes.findIndex((x) => x.id === c.id);
    if (idx >= 0) {
      state.savedResumes[idx] = JSON.parse(JSON.stringify(c));
    } else {
      state.savedResumes.unshift(JSON.parse(JSON.stringify(c)));
    }
    persistStore();
    if (!silent) showToast("Saved offline on your phone.");
  }

  function sanitizeFileName(ext) {
    const c = state.current;
    const base = ((c.fullName || "").trim() || (c.profileTitle || "").trim() || "Resume")
      .replace(/[^a-zA-Z0-9_\- ]/g, "")
      .replace(/\s+/g, "_");
    return `${base || "Resume"}_A4.${ext}`;
  }

  function closeModal() {
    document.getElementById("modalRoot").innerHTML = "";
  }

  function openModal(innerHtml) {
    const root = document.getElementById("modalRoot");
    root.innerHTML = `<div class="modal-backdrop" id="modalBackdrop"><div class="modal-sheet">${innerHtml}</div></div>`;
    document.getElementById("modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    });
  }

  // Android Native Callbacks
  window.__onMediaPicked = function (target, base64) {
    if (!state.current) return;
    if (target === "signature") {
      state.current.signatureBase64 = base64;
    } else {
      state.current.photoBase64 = base64;
      state.current.showPhoto = true;
    }
    saveCurrentResume(true);
    render();
    showToast(target === "signature" ? "Signature image added." : "Candidate photo added.");
  };

  window.__onExportDone = function (jsonPayload) {
    state.exportBusy = false;
    try {
      const res = JSON.parse(jsonPayload);
      if (!res.ok) {
        render();
        showToast("Export failed: " + (res.error || "Unknown error"));
        return;
      }
      render();
      openModal(`
        <h3>Saved Successfully (A4 ${res.format === "docx" ? "MS Word" : "PDF"})</h3>
        <p style="font-size:13px;color:#5a6573;margin:0 0 14px;">Saved offline to:<br/><strong>${esc(res.displayPath)}</strong></p>
        <div class="row-2">
          <button class="btn btn-outline" id="mShareBtn">Share File</button>
          <button class="btn btn-primary" id="mOpenBtn">Open File</button>
        </div>
        <button class="btn btn-tonal btn-block" style="margin-top:8px;" id="mCloseBtn">Done</button>
      `);
      document.getElementById("mCloseBtn").onclick = closeModal;
      document.getElementById("mOpenBtn").onclick = () => {
        closeModal();
        AndroidBridge.openExportedFile(res.uriOrPath, res.mimeType);
      };
      document.getElementById("mShareBtn").onclick = () => {
        closeModal();
        AndroidBridge.shareExportedFile(res.format, JSON.stringify(state.current), res.fileName);
      };
    } catch (_) {
      render();
    }
  };

  window.__handleBack = function () {
    if (document.getElementById("modalRoot").innerHTML.trim() !== "") {
      closeModal();
      return "HANDLED";
    }
    if (state.screen === "preview") {
      state.screen = "editor";
      render();
      return "HANDLED";
    }
    if (state.screen === "editor") {
      saveCurrentResume(true);
      state.screen = "home";
      render();
      return "HANDLED";
    }
    return "EXIT";
  };

  function showRoleStarterSheet(roleId, overrideTemplate) {
    const role = D.getRole(roleId);
    const tpl = D.getTemplate(overrideTemplate || role.recommendedTemplate);
    openModal(`
      <h3>${esc(role.title)}</h3>
      <div class="role-badge" style="margin-bottom:10px;">${esc(role.badge)}</div>
      <div style="font-weight:700;font-size:13.5px;margin-bottom:8px;">How a ${esc(role.shortLabel)} Resume is Made:</div>
      ${role.tips.map((t) => `<div class="tip-item"><span class="tip-check">✓</span><span>${esc(t)}</span></div>`).join("")}
      <div style="font-size:12px;color:#5a6573;margin:10px 0 14px;">Template: <strong>${esc(tpl.name)}</strong> (A4 • Photo • Date & Place)</div>
      <button class="btn btn-primary btn-block" id="btnStartGuided">Start Guided Form (Fill Sought Fields)</button>
      <button class="btn btn-tonal btn-block" style="margin-top:8px;" id="btnLoadSample">Load Complete Prefilled Sample & Edit</button>
    `);
    document.getElementById("btnStartGuided").onclick = () => {
      closeModal();
      state.current = D.createGuidedStarter(role, overrideTemplate);
      state.editorTab = 1;
      state.screen = "editor";
      saveCurrentResume(true);
      render();
    };
    document.getElementById("btnLoadSample").onclick = () => {
      closeModal();
      state.current = D.createFullSample(role, overrideTemplate);
      state.editorTab = 1;
      state.screen = "editor";
      saveCurrentResume(true);
      render();
    };
  }

  function render() {
    const app = document.getElementById("app");
    if (state.screen === "home") renderHome(app);
    else if (state.screen === "editor") renderEditor(app);
    else renderPreview(app);
  }

  function renderHome(app) {
    let body = "";
    if (state.homeTab === "posts") {
      const roles = D.ROLES.filter((r) => r.category === state.category);
      body = `
        ${state.savedResumes.length ? `
          <div class="row-between" style="margin-bottom:6px;">
            <strong style="font-size:14px;">Recent Resumes</strong>
            <button class="btn btn-sm btn-tonal" id="btnGoSaved">View All (${state.savedResumes.length})</button>
          </div>
          <div class="recent-strip">
            ${state.savedResumes.slice(0, 5).map((r) => `
              <div class="recent-item" data-open-id="${esc(r.id)}">
                <div style="font-weight:700;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.profileTitle)}</div>
                <div style="font-size:11.5px;color:${esc(r.accentColorHex)};margin:4px 0;">${esc(D.getTemplate(r.templateStyle).name)}</div>
                <div style="font-size:11px;color:#5a6573;">Tap to edit or print A4</div>
              </div>
            `).join("")}
          </div>
        ` : ""}
        <div class="hero-card">
          <h2>Pick Your Target Post (School or MNC)</h2>
          <p>Pre-filled guides &amp; templates for Principal, Teacher, Manager &amp; corporate posts with photo, Date, Place, PDF &amp; Word (.docx) export.</p>
        </div>
        <div class="segmented">
          <button class="seg-btn ${state.category === "school" ? "active" : ""}" id="catSchool">School &amp; Education</button>
          <button class="seg-btn ${state.category === "mnc" ? "active" : ""}" id="catMnc">MNC &amp; Corporate</button>
        </div>
        ${roles.map((r) => `
          <div class="card role-card" data-role-id="${esc(r.id)}">
            <div>
              <div class="role-title">${esc(r.title)}</div>
              <div class="role-badge">${esc(r.badge)}</div>
              <div class="role-hint">${esc(r.domainFocusHint)}</div>
            </div>
            <div class="arrow">›</div>
          </div>
        `).join("")}
      `;
    } else if (state.homeTab === "templates") {
      body = `
        <strong style="font-size:15px;">8 Pre-Designed A4 Resume Templates</strong>
        <p style="font-size:12.5px;color:#5a6573;margin:4px 0 12px;">All templates run offline and export to A4 Print, PDF, and MS Word (.docx) with Photo, Date &amp; Place.</p>
        ${D.TEMPLATES.map((t) => `
          <div class="card role-card" data-tpl-id="${esc(t.id)}">
            <div>
              <div class="role-title">${esc(t.name)}</div>
              <div class="role-hint">${esc(t.subtitle)}</div>
              <div style="font-size:11.5px;color:${esc(t.accent)};font-weight:600;margin-top:3px;">Best for: ${esc(t.bestFor)}</div>
            </div>
            <button class="btn btn-sm btn-tonal">Use</button>
          </div>
        `).join("")}
      `;
    } else {
      body = state.savedResumes.length === 0
        ? `<div class="card" style="text-align:center;padding:28px 16px;">
            <div style="font-weight:700;font-size:16px;margin-bottom:6px;">No Saved Resumes Yet</div>
            <p style="font-size:13px;color:#5a6573;margin:0 0 14px;">Pick any School or MNC post to load a guided form or prefilled sample.</p>
            <button class="btn btn-primary" id="btnBrowsePosts">Browse Posts &amp; Guides</button>
          </div>`
        : state.savedResumes.map((r) => `
            <div class="card">
              <div class="row-between">
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:700;font-size:14.5px;">${esc(r.profileTitle)}</div>
                  <div style="font-size:12px;color:#5a6573;">${esc(D.getTemplate(r.templateStyle).name)}</div>
                </div>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-sm btn-tonal" data-edit-id="${esc(r.id)}">Edit</button>
                  <button class="btn btn-sm btn-primary" data-prev-id="${esc(r.id)}">A4</button>
                  <button class="btn btn-sm btn-danger" data-del-id="${esc(r.id)}">✕</button>
                </div>
              </div>
            </div>
          `).join("");
    }

    app.innerHTML = `
      <div class="topbar">
        <div>
          <div class="topbar-title">Offline Resume Pro</div>
          <div class="topbar-sub">100% Offline • A4 PDF, Print &amp; MS Word (.docx)</div>
        </div>
        <span class="offline-pill">● Offline</span>
      </div>
      <div class="main-scroll">${body}</div>
      <div class="bottom-nav">
        <button class="nav-btn ${state.homeTab === "posts" ? "active" : ""}" data-nav="posts"><span class="nav-icon">💼</span>Posts &amp; Guides</button>
        <button class="nav-btn ${state.homeTab === "templates" ? "active" : ""}" data-nav="templates"><span class="nav-icon">📄</span>8 Templates</button>
        <button class="nav-btn ${state.homeTab === "saved" ? "active" : ""}" data-nav="saved"><span class="nav-icon">📁</span>My Resumes (${state.savedResumes.length})</button>
      </div>
    `;

    app.querySelectorAll("[data-nav]").forEach((b) => (b.onclick = () => { state.homeTab = b.dataset.nav; render(); }));
    const cs = document.getElementById("catSchool");
    const cm = document.getElementById("catMnc");
    if (cs) cs.onclick = () => { state.category = "school"; render(); };
    if (cm) cm.onclick = () => { state.category = "mnc"; render(); };
    const gs = document.getElementById("btnGoSaved");
    if (gs) gs.onclick = () => { state.homeTab = "saved"; render(); };
    const bp = document.getElementById("btnBrowsePosts");
    if (bp) bp.onclick = () => { state.homeTab = "posts"; render(); };

    app.querySelectorAll("[data-role-id]").forEach((el) => (el.onclick = () => showRoleStarterSheet(el.dataset.roleId)));
    app.querySelectorAll("[data-open-id]").forEach((el) => (el.onclick = () => {
      const found = state.savedResumes.find((x) => x.id === el.dataset.openId);
      if (found) { state.current = JSON.parse(JSON.stringify(found)); state.screen = "editor"; state.editorTab = 1; render(); }
    }));
    app.querySelectorAll("[data-edit-id]").forEach((el) => (el.onclick = () => {
      const found = state.savedResumes.find((x) => x.id === el.dataset.editId);
      if (found) { state.current = JSON.parse(JSON.stringify(found)); state.screen = "editor"; state.editorTab = 1; render(); }
    }));
    app.querySelectorAll("[data-prev-id]").forEach((el) => (el.onclick = () => {
      const found = state.savedResumes.find((x) => x.id === el.dataset.prevId);
      if (found) { state.current = JSON.parse(JSON.stringify(found)); state.screen = "preview"; render(); }
    }));
    app.querySelectorAll("[data-del-id]").forEach((el) => (el.onclick = () => {
      state.savedResumes = state.savedResumes.filter((x) => x.id !== el.dataset.delId);
      persistStore();
      render();
    }));
    app.querySelectorAll("[data-tpl-id]").forEach((el) => (el.onclick = () => {
      const tplId = el.dataset.tplId;
      openModal(`
        <h3>Select Post for "${esc(D.getTemplate(tplId).name)}"</h3>
        <div style="max-height:55vh;overflow-y:auto;">
          ${D.ROLES.map((r) => `
            <div class="card role-card" data-pick-role="${esc(r.id)}">
              <div><div class="role-title">${esc(r.title)}</div><div class="role-badge">${esc(r.badge)}</div></div>
              <div class="arrow">›</div>
            </div>
          `).join("")}
        </div>
      `);
      document.querySelectorAll("[data-pick-role]").forEach((card) => {
        card.onclick = () => { closeModal(); showRoleStarterSheet(card.dataset.pickRole, tplId); };
      });
    }));
  }

  function renderEditor(app) {
    const c = state.current;
    const role = D.getRole(c.rolePresetId);
    const tabs = ["1. Template", "2. Personal & Photo", "3. Objective & Work", "4. Education & Skills", "5. Date, Place & Sign"];

    let tabBody = "";
    if (state.editorTab === 0) tabBody = renderTemplateTab(c, role);
    else if (state.editorTab === 1) tabBody = renderPersonalTab(c, role);
    else if (state.editorTab === 2) tabBody = renderWorkTab(c, role);
    else if (state.editorTab === 3) tabBody = renderEduSkillsTab(c, role);
    else tabBody = renderSignOffTab(c);

    app.innerHTML = `
      <div class="topbar" style="background:${esc(c.accentColorHex)};">
        <div style="display:flex;align-items:center;gap:10px;">
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;" id="btnBackHome">←</button>
          <div>
            <div class="topbar-title">${esc(role.shortLabel)}</div>
            <div class="topbar-sub">Offline Draft • A4 Ready</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;" id="btnRoleTips">Tips</button>
          <button class="btn btn-sm" style="background:#fff;color:${esc(c.accentColorHex)};" id="btnGoPreview">Preview A4</button>
        </div>
      </div>
      <div class="editor-tabs">
        ${tabs.map((t, idx) => `<button class="ed-tab ${state.editorTab === idx ? "active" : ""}" data-etab="${idx}">${t}</button>`).join("")}
      </div>
      <div class="main-scroll">${tabBody}</div>
      <div class="action-bar">
        <button class="btn btn-outline" id="btnSaveDraft">Save Offline</button>
        <button class="btn btn-primary" style="flex:2;background:${esc(c.accentColorHex)};" id="btnPreviewBottom">A4 Preview, Print &amp; Word</button>
      </div>
    `;

    document.getElementById("btnBackHome").onclick = () => { saveCurrentResume(true); state.screen = "home"; render(); };
    document.getElementById("btnSaveDraft").onclick = () => saveCurrentResume(false);
    const goPreview = () => { saveCurrentResume(true); state.screen = "preview"; render(); };
    document.getElementById("btnGoPreview").onclick = goPreview;
    document.getElementById("btnPreviewBottom").onclick = goPreview;
    document.getElementById("btnRoleTips").onclick = () => openRoleGuideModal(role);
    app.querySelectorAll("[data-etab]").forEach((b) => (b.onclick = () => { state.editorTab = Number(b.dataset.etab); render(); }));

    bindEditorEvents(c, role);
  }

  function openRoleGuideModal(role) {
    openModal(`
      <h3>How a ${esc(role.title)} Resume is Made</h3>
      <div class="role-badge" style="margin-bottom:10px;">${esc(role.badge)}</div>
      ${role.tips.map((t) => `<div class="tip-item"><span class="tip-check">✓</span><span>${esc(t)}</span></div>`).join("")}
      <hr style="border:none;border-top:1px solid #dce2ea;margin:12px 0;" />
      <div style="font-weight:700;font-size:13px;margin-bottom:8px;">Switch Role Guide (keeps your personal fields)</div>
      <div class="chips">
        ${D.ROLES.map((r) => `<button class="chip ${r.id === state.current.rolePresetId ? "active" : ""}" data-switch-role="${esc(r.id)}">${esc(r.shortLabel)}</button>`).join("")}
      </div>
    `);
    document.querySelectorAll("[data-switch-role]").forEach((b) => {
      b.onclick = () => {
        const nextRole = D.getRole(b.dataset.switchRole);
        state.current.rolePresetId = nextRole.id;
        if (!state.current.postAppliedFor.trim()) state.current.postAppliedFor = nextRole.title;
        closeModal();
        saveCurrentResume(true);
        render();
        showToast("Role tips switched to " + nextRole.shortLabel);
      };
    });
  }

  function renderTemplateTab(c, role) {
    return `
      <div class="card" style="background:#eef3f9;">
        <div style="font-weight:700;margin-bottom:4px;">Selected Role: ${esc(role.title)}</div>
        <div style="font-size:12.5px;">${esc(role.tips[0])}</div>
      </div>
      <strong style="font-size:14.5px;">Choose A4 Template (8 Built-in)</strong>
      <div style="margin-top:8px;">
        ${D.TEMPLATES.map((t) => `
          <div class="card" data-pick-tpl="${esc(t.id)}" style="cursor:pointer;border:${c.templateStyle === t.id ? `2px solid ${c.accentColorHex}` : "1px solid #dce2ea"};">
            <div class="row-between">
              <div>
                <div style="font-weight:700;">${esc(t.name)}</div>
                <div style="font-size:12px;color:#5a6573;">${esc(t.subtitle)} • Best for: ${esc(t.bestFor)}</div>
              </div>
              <input type="radio" name="tpl" ${c.templateStyle === t.id ? "checked" : ""} />
            </div>
          </div>
        `).join("")}
      </div>
      <strong style="font-size:14.5px;">Accent Color Theme</strong>
      <div class="chips" style="margin:8px 0 14px;">
        ${D.ACCENTS.map((a) => `
          <button class="chip ${c.accentColorHex === a.hex ? "active" : ""}" data-pick-color="${esc(a.hex)}">
            <span class="chip-dot" style="background:${esc(a.hex)};"></span>${esc(a.label)}
          </button>
        `).join("")}
      </div>
      <div class="card">
        <div class="switch-row">
          <span>Show Candidate Photograph Box</span>
          <input type="checkbox" id="swShowPhoto" ${c.showPhoto ? "checked" : ""} />
        </div>
        <div class="switch-row">
          <span>Show Declaration at Bottom</span>
          <input type="checkbox" id="swShowDecl" ${c.showDeclaration ? "checked" : ""} />
        </div>
        <div class="switch-row">
          <span>Show Date, Place &amp; Signature Block</span>
          <input type="checkbox" id="swShowDate" ${c.showDateAndPlace ? "checked" : ""} />
        </div>
      </div>
    `;
  }

  function renderPersonalTab(c, role) {
    const pd = c.personalDetails || {};
    const photoSrc = c.photoBase64
      ? (c.photoBase64.startsWith("data:") ? c.photoBase64 : "data:image/jpeg;base64," + c.photoBase64)
      : "";
    const rad = c.photoShape === "circle" ? "50%" : c.photoShape === "rounded" ? "10px" : "3px";

    return `
      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <strong>Candidate Photograph</strong>
          <label style="font-size:12.5px;"><input type="checkbox" id="chkPhotoOn" ${c.showPhoto ? "checked" : ""} /> Show on Resume</label>
        </div>
        <div class="photo-editor-row">
          <div class="photo-thumb" style="border-radius:${rad};">
            ${photoSrc ? `<img src="${photoSrc}" />` : "<span>Passport<br/>Photo</span>"}
          </div>
          <div style="flex:1;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
              <button class="btn btn-sm btn-tonal" id="btnPickGallery">Gallery</button>
              <button class="btn btn-sm btn-tonal" id="btnPickCamera">Camera</button>
              ${photoSrc ? `<button class="btn btn-sm btn-danger" id="btnRemovePhoto">Remove</button>` : ""}
            </div>
            <div class="chips">
              <button class="chip ${c.photoShape === "rectangle" ? "active" : ""}" data-pshape="rectangle">Rect</button>
              <button class="chip ${c.photoShape === "rounded" ? "active" : ""}" data-pshape="rounded">Round</button>
              <button class="chip ${c.photoShape === "circle" ? "active" : ""}" data-pshape="circle">Circle</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="field"><label>Full Name *</label><input id="fFullName" value="${esc(c.fullName)}" placeholder="e.g. Dr. Rajesh Kumar Verma" /></div>
        <div class="field"><label>Post Applied For *</label><input id="fPost" value="${esc(c.postAppliedFor)}" placeholder="e.g. ${esc(role.title)}" /></div>
        <div class="field"><label>Headline Credentials / Summary Tagline</label><input id="fTagline" value="${esc(c.tagline)}" placeholder="e.g. M.Sc., M.Ed., Ph.D. • 16+ Yrs Experience" /></div>
        <div class="field"><label>Subjects / Core Domain Focus</label><input id="fFocus" value="${esc(c.subjectsOrDomainFocus)}" placeholder="${esc(role.domainFocusHint)}" /></div>
        <div class="row-2">
          <div class="field"><label>Mobile / Phone *</label><input id="fPhone" value="${esc(c.phone)}" placeholder="+91 98XXXXXXXX" /></div>
          <div class="field"><label>City, State *</label><input id="fCity" value="${esc(c.cityState)}" placeholder="New Delhi, India" /></div>
        </div>
        <div class="field"><label>Email Address *</label><input id="fEmail" value="${esc(c.email)}" placeholder="name@example.com" /></div>
        <div class="field"><label>Full Address (Recommended for Schools)</label><textarea id="fAddress" style="min-height:58px;">${esc(c.fullAddress)}</textarea></div>
        <div class="field"><label>LinkedIn / Website (Optional)</label><input id="fLinkedIn" value="${esc(c.linkedInOrWebsite)}" /></div>
      </div>

      <div class="card">
        <div class="switch-row">
          <strong>Include Personal Bio-Data Table</strong>
          <input type="checkbox" id="swShowPersonal" ${pd.showPersonalDetails ? "checked" : ""} />
        </div>
        <div class="${pd.showPersonalDetails ? "" : "hidden"}" style="margin-top:8px;">
          <div class="field"><label>Father's / Spouse's Name</label><input id="pdFather" value="${esc(pd.fatherOrSpouseName)}" /></div>
          <div class="row-2">
            <div class="field"><label>Date of Birth</label><input id="pdDob" value="${esc(pd.dateOfBirth)}" placeholder="14 Aug 1985" /></div>
            <div class="field"><label>Gender</label><input id="pdGender" value="${esc(pd.gender)}" placeholder="Male / Female" /></div>
          </div>
          <div class="row-2">
            <div class="field"><label>Marital Status</label><input id="pdMarital" value="${esc(pd.maritalStatus)}" /></div>
            <div class="field"><label>Nationality</label><input id="pdNationality" value="${esc(pd.nationality || "Indian")}" /></div>
          </div>
          <div class="field"><label>Languages Known</label><input id="pdLang" value="${esc(pd.languagesKnown)}" placeholder="English, Hindi" /></div>
        </div>
      </div>
    `;
  }

  function renderWorkTab(c, role) {
    return `
      <div class="card">
        <div class="row-between" style="margin-bottom:6px;">
          <strong>Career Objective / Executive Summary</strong>
          <button class="btn btn-sm btn-tonal" id="btnSampleObjectives">Pre-written Samples</button>
        </div>
        <div class="field" style="margin-bottom:0;">
          <textarea id="fObjective" style="min-height:110px;">${esc(c.careerObjective)}</textarea>
        </div>
      </div>
      <div class="row-between" style="margin:12px 0 8px;">
        <strong>Work Experience</strong>
        <button class="btn btn-sm btn-primary" id="btnAddExp">+ Add Role</button>
      </div>
      ${c.experiences.map((e, i) => `
        <div class="card">
          <div class="row-between">
            <strong>${esc(e.jobTitle || "Role")}</strong>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm btn-tonal" data-edit-exp="${i}">Edit</button>
              <button class="btn btn-sm btn-danger" data-del-exp="${i}">✕</button>
            </div>
          </div>
          <div style="font-size:12.5px;color:#5a6573;margin:2px 0 6px;">${esc(e.organization)}${e.location ? ", " + esc(e.location) : ""} (${esc(e.startDate)} – ${esc(e.endDate)})</div>
          ${(e.bullets || []).map((b) => `<div style="font-size:12.5px;margin-bottom:2px;">• ${esc(b)}</div>`).join("")}
        </div>
      `).join("")}
    `;
  }

  function renderEduSkillsTab(c, role) {
    return `
      <div class="row-between" style="margin-bottom:8px;">
        <strong>Academic &amp; Professional Qualifications</strong>
        <button class="btn btn-sm btn-primary" id="btnAddEdu">+ Add</button>
      </div>
      ${c.education.map((e, i) => `
        <div class="card">
          <div class="row-between">
            <div>
              <strong>${esc(e.degree)}</strong>
              <div style="font-size:12.5px;color:#5a6573;">${esc(e.institution)} • ${esc(e.boardOrUniversity)} (${esc(e.year)}) ${esc(e.scoreOrDivision)}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm btn-tonal" data-edit-edu="${i}">Edit</button>
              <button class="btn btn-sm btn-danger" data-del-edu="${i}">✕</button>
            </div>
          </div>
        </div>
      `).join("")}

      <div class="card">
        <strong style="display:block;margin-bottom:8px;">Core Skills &amp; Competencies</strong>
        <div class="chips" style="margin-bottom:8px;">
          ${c.skills.map((s, i) => `<button class="chip active" data-rem-skill="${i}">${esc(s)} ✕</button>`).join("")}
        </div>
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <input id="fNewSkill" placeholder="Add custom skill..." style="flex:1;padding:8px 10px;border:1px solid #cbd4df;border-radius:8px;" />
          <button class="btn btn-sm btn-primary" id="btnAddSkill">Add</button>
        </div>
        <div style="font-size:11.5px;color:#5a6573;margin-bottom:6px;">Tap to add recommended skills for ${esc(role.shortLabel)}:</div>
        <div class="chips">
          ${role.skills.filter((s) => !c.skills.includes(s)).map((s) => `<button class="chip" data-add-sug-skill="${esc(s)}">+ ${esc(s)}</button>`).join("")}
        </div>
      </div>

      <div class="card">
        <strong style="display:block;margin-bottom:8px;">Achievements &amp; Awards</strong>
        ${c.achievements.map((a, i) => `<div class="row-between" style="margin-bottom:5px;font-size:13px;"><span>• ${esc(a)}</span><button class="btn btn-sm btn-danger" data-del-ach="${i}">✕</button></div>`).join("")}
        <div style="display:flex;gap:8px;margin-top:6px;">
          <input id="fNewAch" placeholder="Add achievement..." style="flex:1;padding:8px 10px;border:1px solid #cbd4df;border-radius:8px;" />
          <button class="btn btn-sm btn-tonal" id="btnAddAch">Add</button>
        </div>
      </div>

      <div class="card">
        <strong style="display:block;margin-bottom:8px;">Certifications &amp; Workshops</strong>
        ${c.certifications.map((a, i) => `<div class="row-between" style="margin-bottom:5px;font-size:13px;"><span>• ${esc(a)}</span><button class="btn btn-sm btn-danger" data-del-cert="${i}">✕</button></div>`).join("")}
        <div style="display:flex;gap:8px;margin-top:6px;">
          <input id="fNewCert" placeholder="Add certification..." style="flex:1;padding:8px 10px;border:1px solid #cbd4df;border-radius:8px;" />
          <button class="btn btn-sm btn-tonal" id="btnAddCert">Add</button>
        </div>
      </div>
    `;
  }

  function renderSignOffTab(c) {
    const sigSrc = c.signatureBase64
      ? (c.signatureBase64.startsWith("data:") ? c.signatureBase64 : "data:image/png;base64," + c.signatureBase64)
      : "";
    return `
      <div class="card">
        <div class="switch-row">
          <strong>Include Formal Declaration</strong>
          <input type="checkbox" id="swDecl2" ${c.showDeclaration ? "checked" : ""} />
        </div>
        <div class="field" style="margin-top:8px;">
          <label>Declaration Text</label>
          <textarea id="fDeclText" ${c.showDeclaration ? "" : "disabled"}>${esc(c.declarationText)}</textarea>
        </div>
        <button class="btn btn-sm btn-tonal" id="btnResetDecl">Reset Standard Declaration</button>
      </div>

      <div class="card">
        <div class="switch-row">
          <strong>Include Date, Place &amp; Signature</strong>
          <input type="checkbox" id="swDatePlace2" ${c.showDateAndPlace ? "checked" : ""} />
        </div>
        <div style="margin-top:10px;">
          <div class="field">
            <label>Date on Resume</label>
            <div style="display:flex;gap:8px;">
              <input id="fResumeDate" value="${esc(c.resumeDate || D.todayFormatted())}" style="flex:1;" />
              <input type="date" id="fDatePicker" style="width:44px;padding:4px;" />
              <button class="btn btn-sm btn-tonal" id="btnTodayDate">Today</button>
            </div>
          </div>
          <div class="field">
            <label>Place</label>
            <div style="display:flex;gap:8px;">
              <input id="fResumePlace" value="${esc(c.resumePlace)}" placeholder="e.g. New Delhi" style="flex:1;" />
              <button class="btn btn-sm btn-tonal" id="btnCopyCity">Use City</button>
            </div>
          </div>
          <div class="field">
            <label>Printed Name Under Signature</label>
            <input id="fSigName" value="${esc(c.signatureName)}" placeholder="${esc(c.fullName || "Defaults to Full Name")}" />
          </div>
          <label style="display:block;font-size:12.5px;font-weight:600;color:#5a6573;margin-bottom:6px;">Optional Scanned Signature Image</label>
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:120px;height:44px;border:1px solid #cbd4df;border-radius:6px;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:11px;color:#5a6573;">
              ${sigSrc ? `<img src="${sigSrc}" style="max-height:100%;max-width:100%;" />` : "No image"}
            </div>
            <button class="btn btn-sm btn-tonal" id="btnPickSig">Pick Sign</button>
            ${sigSrc ? `<button class="btn btn-sm btn-danger" id="btnDelSig">Remove</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function bindEditorEvents(c, role) {
    const bindInput = (id, setter) => {
      const el = document.getElementById(id);
      if (el) el.oninput = () => { setter(el.value); saveCurrentResume(true); };
    };
    const bindCheck = (id, setter) => {
      const el = document.getElementById(id);
      if (el) el.onchange = () => { setter(el.checked); saveCurrentResume(true); render(); };
    };

    if (state.editorTab === 0) {
      document.querySelectorAll("[data-pick-tpl]").forEach((el) => (el.onclick = () => { c.templateStyle = el.dataset.pickTpl; saveCurrentResume(true); render(); }));
      document.querySelectorAll("[data-pick-color]").forEach((el) => (el.onclick = () => { c.accentColorHex = el.dataset.pickColor; saveCurrentResume(true); render(); }));
      bindCheck("swShowPhoto", (v) => (c.showPhoto = v));
      bindCheck("swShowDecl", (v) => (c.showDeclaration = v));
      bindCheck("swShowDate", (v) => (c.showDateAndPlace = v));
    } else if (state.editorTab === 1) {
      bindCheck("chkPhotoOn", (v) => (c.showPhoto = v));
      const pg = document.getElementById("btnPickGallery");
      if (pg) pg.onclick = () => window.AndroidBridge && AndroidBridge.pickPhoto("gallery");
      const pc = document.getElementById("btnPickCamera");
      if (pc) pc.onclick = () => window.AndroidBridge && AndroidBridge.pickPhoto("camera");
      const rp = document.getElementById("btnRemovePhoto");
      if (rp) rp.onclick = () => { c.photoBase64 = null; saveCurrentResume(true); render(); };
      document.querySelectorAll("[data-pshape]").forEach((el) => (el.onclick = () => { c.photoShape = el.dataset.pshape; saveCurrentResume(true); render(); }));

      bindInput("fFullName", (v) => (c.fullName = v));
      bindInput("fPost", (v) => (c.postAppliedFor = v));
      bindInput("fTagline", (v) => (c.tagline = v));
      bindInput("fFocus", (v) => (c.subjectsOrDomainFocus = v));
      bindInput("fPhone", (v) => (c.phone = v));
      bindInput("fCity", (v) => (c.cityState = v));
      bindInput("fEmail", (v) => (c.email = v));
      bindInput("fAddress", (v) => (c.fullAddress = v));
      bindInput("fLinkedIn", (v) => (c.linkedInOrWebsite = v));

      bindCheck("swShowPersonal", (v) => (c.personalDetails.showPersonalDetails = v));
      bindInput("pdFather", (v) => (c.personalDetails.fatherOrSpouseName = v));
      bindInput("pdDob", (v) => (c.personalDetails.dateOfBirth = v));
      bindInput("pdGender", (v) => (c.personalDetails.gender = v));
      bindInput("pdMarital", (v) => (c.personalDetails.maritalStatus = v));
      bindInput("pdNationality", (v) => (c.personalDetails.nationality = v));
      bindInput("pdLang", (v) => (c.personalDetails.languagesKnown = v));
    } else if (state.editorTab === 2) {
      bindInput("fObjective", (v) => (c.careerObjective = v));
      const so = document.getElementById("btnSampleObjectives");
      if (so) so.onclick = () => {
        openModal(`
          <h3>Pre-written Summaries (${esc(role.shortLabel)})</h3>
          ${role.objectives.map((o, idx) => `<div class="card" data-pick-obj="${idx}" style="cursor:pointer;font-size:13px;">${esc(o)}</div>`).join("")}
        `);
        document.querySelectorAll("[data-pick-obj]").forEach((card) => {
          card.onclick = () => { c.careerObjective = role.objectives[Number(card.dataset.pickObj)]; closeModal(); saveCurrentResume(true); render(); };
        });
      };
      const ae = document.getElementById("btnAddExp");
      if (ae) ae.onclick = () => openExperienceModal(null, role);
      document.querySelectorAll("[data-edit-exp]").forEach((b) => (b.onclick = () => openExperienceModal(Number(b.dataset.editExp), role)));
      document.querySelectorAll("[data-del-exp]").forEach((b) => (b.onclick = () => { c.experiences.splice(Number(b.dataset.delExp), 1); saveCurrentResume(true); render(); }));
    } else if (state.editorTab === 3) {
      const aed = document.getElementById("btnAddEdu");
      if (aed) aed.onclick = () => openEducationModal(null, role);
      document.querySelectorAll("[data-edit-edu]").forEach((b) => (b.onclick = () => openEducationModal(Number(b.dataset.editEdu), role)));
      document.querySelectorAll("[data-del-edu]").forEach((b) => (b.onclick = () => { c.education.splice(Number(b.dataset.delEdu), 1); saveCurrentResume(true); render(); }));
      document.querySelectorAll("[data-rem-skill]").forEach((b) => (b.onclick = () => { c.skills.splice(Number(b.dataset.remSkill), 1); saveCurrentResume(true); render(); }));
      document.querySelectorAll("[data-add-sug-skill]").forEach((b) => (b.onclick = () => { c.skills.push(b.dataset.addSugSkill); saveCurrentResume(true); render(); }));
      document.getElementById("btnAddSkill").onclick = () => {
        const val = document.getElementById("fNewSkill").value.trim();
        if (val && !c.skills.includes(val)) { c.skills.push(val); saveCurrentResume(true); render(); }
      };
      document.querySelectorAll("[data-del-ach]").forEach((b) => (b.onclick = () => { c.achievements.splice(Number(b.dataset.delAch), 1); saveCurrentResume(true); render(); }));
      document.getElementById("btnAddAch").onclick = () => {
        const val = document.getElementById("fNewAch").value.trim();
        if (val) { c.achievements.push(val); saveCurrentResume(true); render(); }
      };
      document.querySelectorAll("[data-del-cert]").forEach((b) => (b.onclick = () => { c.certifications.splice(Number(b.dataset.delCert), 1); saveCurrentResume(true); render(); }));
      document.getElementById("btnAddCert").onclick = () => {
        const val = document.getElementById("fNewCert").value.trim();
        if (val) { c.certifications.push(val); saveCurrentResume(true); render(); }
      };
    } else if (state.editorTab === 4) {
      bindCheck("swDecl2", (v) => (c.showDeclaration = v));
      bindCheck("swDatePlace2", (v) => (c.showDateAndPlace = v));
      bindInput("fDeclText", (v) => (c.declarationText = v));
      bindInput("fResumeDate", (v) => (c.resumeDate = v));
      bindInput("fResumePlace", (v) => (c.resumePlace = v));
      bindInput("fSigName", (v) => (c.signatureName = v));
      document.getElementById("btnResetDecl").onclick = () => { c.declarationText = D.DEFAULT_DECLARATION; saveCurrentResume(true); render(); };
      document.getElementById("btnTodayDate").onclick = () => { c.resumeDate = D.todayFormatted(); saveCurrentResume(true); render(); };
      document.getElementById("btnCopyCity").onclick = () => {
        const city = (c.cityState || "").split(",")[0].trim();
        if (city) { c.resumePlace = city; saveCurrentResume(true); render(); }
      };
      document.getElementById("fDatePicker").onchange = (ev) => {
        if (!ev.target.value) return;
        const dt = new Date(ev.target.value + "T00:00:00");
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        c.resumeDate = `${String(dt.getDate()).padStart(2, "0")} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
        saveCurrentResume(true);
        render();
      };
      document.getElementById("btnPickSig").onclick = () => window.AndroidBridge && AndroidBridge.pickSignature();
      const ds = document.getElementById("btnDelSig");
      if (ds) ds.onclick = () => { c.signatureBase64 = null; saveCurrentResume(true); render(); };
    }
  }

  function openExperienceModal(index, role) {
    const existing = index !== null ? state.current.experiences[index] : {
      id: "exp_" + Date.now(), jobTitle: role.title, organization: "", location: "", startDate: "", endDate: "Present", bullets: []
    };
    const draftBullets = (existing.bullets || []).slice();

    function paintModal() {
      openModal(`
        <h3>${index !== null ? "Edit Experience" : "Add Experience"}</h3>
        <div class="field"><label>Designation / Post Held *</label><input id="mExpTitle" value="${esc(existing.jobTitle)}" /></div>
        <div class="field"><label>School / Organization / MNC *</label><input id="mExpOrg" value="${esc(existing.organization)}" /></div>
        <div class="row-2">
          <div class="field"><label>From</label><input id="mExpStart" value="${esc(existing.startDate)}" placeholder="Apr 2020" /></div>
          <div class="field"><label>To</label><input id="mExpEnd" value="${esc(existing.endDate)}" placeholder="Present" /></div>
        </div>
        <div class="field"><label>City / Location</label><input id="mExpLoc" value="${esc(existing.location)}" /></div>
        <div class="row-between" style="margin:6px 0;">
          <strong>Responsibilities &amp; Impact</strong>
          <button class="btn btn-sm btn-tonal" id="mSugBullets">Suggest Role Bullets</button>
        </div>
        <div id="mBulletList">
          ${draftBullets.map((b, bi) => `<div class="row-between" style="font-size:12.5px;margin-bottom:4px;"><span>• ${esc(b)}</span><button class="btn btn-sm btn-danger" data-db="${bi}">✕</button></div>`).join("")}
        </div>
        <div style="display:flex;gap:8px;margin:8px 0 14px;">
          <input id="mNewB" placeholder="Add bullet point..." style="flex:1;padding:8px;border:1px solid #cbd4df;border-radius:8px;" />
          <button class="btn btn-sm btn-tonal" id="mAddB">Add</button>
        </div>
        <div class="row-2">
          <button class="btn btn-outline" id="mCancelExp">Cancel</button>
          <button class="btn btn-primary" id="mSaveExp">Save Role</button>
        </div>
      `);

      const captureFields = () => {
        existing.jobTitle = document.getElementById("mExpTitle").value.trim();
        existing.organization = document.getElementById("mExpOrg").value.trim();
        existing.startDate = document.getElementById("mExpStart").value.trim();
        existing.endDate = document.getElementById("mExpEnd").value.trim();
        existing.location = document.getElementById("mExpLoc").value.trim();
      };
      document.querySelectorAll("[data-db]").forEach((btn) => (btn.onclick = () => { captureFields(); draftBullets.splice(Number(btn.dataset.db), 1); paintModal(); }));
      document.getElementById("mAddB").onclick = () => {
        captureFields();
        const txt = document.getElementById("mNewB").value.trim();
        if (txt) { draftBullets.push(txt); paintModal(); }
      };
      document.getElementById("mSugBullets").onclick = () => {
        captureFields();
        openModal(`
          <h3>Tap Bullets to Add (${esc(role.shortLabel)})</h3>
          ${role.bullets.map((b, idx) => `<div class="card" data-sb="${idx}" style="cursor:pointer;font-size:12.5px;">+ ${esc(b)}</div>`).join("")}
          <button class="btn btn-primary btn-block" id="mBackExp">Back to Role</button>
        `);
        document.querySelectorAll("[data-sb]").forEach((card) => {
          card.onclick = () => {
            const txt = role.bullets[Number(card.dataset.sb)];
            if (!draftBullets.includes(txt)) draftBullets.push(txt);
            card.style.background = "#e8eef6";
          };
        });
        document.getElementById("mBackExp").onclick = paintModal;
      };
      document.getElementById("mCancelExp").onclick = closeModal;
      document.getElementById("mSaveExp").onclick = () => {
        captureFields();
        const extra = document.getElementById("mNewB").value.trim();
        if (extra) draftBullets.push(extra);
        existing.bullets = draftBullets;
        if (index !== null) state.current.experiences[index] = existing;
        else state.current.experiences.unshift(existing);
        closeModal();
        saveCurrentResume(true);
        render();
      };
    }
    paintModal();
  }

  function openEducationModal(index, role) {
    const existing = index !== null ? state.current.education[index] : {
      id: "edu_" + Date.now(), degree: "", institution: "", boardOrUniversity: "", year: "", scoreOrDivision: ""
    };
    const quick = role.category === "school"
      ? ["Ph.D.", "M.Ed.", "B.Ed.", "M.Sc.", "M.A.", "CTET", "D.El.Ed."]
      : ["MBA", "PGDM", "B.Tech", "B.E.", "CA", "B.Com (Hons.)"];

    openModal(`
      <h3>${index !== null ? "Edit Qualification" : "Add Qualification"}</h3>
      <div class="chips" style="margin-bottom:10px;">
        ${quick.map((q) => `<button class="chip" data-qdeg="${esc(q)}">${esc(q)}</button>`).join("")}
      </div>
      <div class="field"><label>Degree / Qualification *</label><input id="mEduDeg" value="${esc(existing.degree)}" /></div>
      <div class="field"><label>School / College / Institute</label><input id="mEduInst" value="${esc(existing.institution)}" /></div>
      <div class="field"><label>Board / University</label><input id="mEduBoard" value="${esc(existing.boardOrUniversity)}" /></div>
      <div class="row-2">
        <div class="field"><label>Year</label><input id="mEduYear" value="${esc(existing.year)}" placeholder="2018" /></div>
        <div class="field"><label>% / CGPA / Division</label><input id="mEduScore" value="${esc(existing.scoreOrDivision)}" placeholder="76% / 1st Div" /></div>
      </div>
      <div class="row-2">
        <button class="btn btn-outline" id="mCancelEdu">Cancel</button>
        <button class="btn btn-primary" id="mSaveEdu">Save</button>
      </div>
    `);
    document.querySelectorAll("[data-qdeg]").forEach((b) => (b.onclick = () => { document.getElementById("mEduDeg").value = b.dataset.qdeg; }));
    document.getElementById("mCancelEdu").onclick = closeModal;
    document.getElementById("mSaveEdu").onclick = () => {
      const deg = document.getElementById("mEduDeg").value.trim();
      if (!deg) return;
      existing.degree = deg;
      existing.institution = document.getElementById("mEduInst").value.trim();
      existing.boardOrUniversity = document.getElementById("mEduBoard").value.trim();
      existing.year = document.getElementById("mEduYear").value.trim();
      existing.scoreOrDivision = document.getElementById("mEduScore").value.trim();
      if (index !== null) state.current.education[index] = existing;
      else state.current.education.push(existing);
      closeModal();
      saveCurrentResume(true);
      render();
    };
  }

  function renderPreview(app) {
    const c = state.current;
    app.innerHTML = `
      <div class="topbar" style="background:${esc(c.accentColorHex)};">
        <div style="display:flex;align-items:center;gap:10px;">
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;" id="btnBackEdit">← Edit</button>
          <div>
            <div class="topbar-title">A4 Preview &amp; Export</div>
            <div class="topbar-sub">${esc(D.getTemplate(c.templateStyle).name)}</div>
          </div>
        </div>
        <button class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;" id="btnShareAny">Share</button>
      </div>
      <div class="preview-controls">
        <div class="h-scroll">
          ${D.TEMPLATES.map((t) => `<button class="chip ${c.templateStyle === t.id ? "active" : ""}" data-ptpl="${esc(t.id)}">${esc(t.name)}</button>`).join("")}
        </div>
        <div class="h-scroll" style="margin-top:4px;">
          ${D.ACCENTS.map((a) => `<button class="chip ${c.accentColorHex === a.hex ? "active" : ""}" data-pcol="${esc(a.hex)}"><span class="chip-dot" style="background:${esc(a.hex)};"></span>${esc(a.label)}</button>`).join("")}
        </div>
      </div>
      <div class="preview-stage" id="previewStage">
        <div class="a4-scaler-wrap" id="a4Wrap">
          <div class="a4-sheet" id="a4Sheet">${R.renderResumeInnerHtml(c)}</div>
        </div>
      </div>
      <div class="action-bar">
        <button class="btn btn-outline" id="btnPrintA4">Print A4</button>
        <button class="btn btn-primary" style="background:${esc(c.accentColorHex)};" id="btnSavePdf">${state.exportBusy ? "Working..." : "Save PDF"}</button>
        <button class="btn btn-tonal" id="btnSaveDocx">${state.exportBusy ? "Working..." : "Save Word"}</button>
      </div>
    `;

    // Fit 794px A4 sheet cleanly inside the phone screen width
    requestAnimationFrame(() => {
      const stage = document.getElementById("previewStage");
      const sheet = document.getElementById("a4Sheet");
      const wrap = document.getElementById("a4Wrap");
      if (stage && sheet && wrap) {
        const avail = Math.max(260, stage.clientWidth - 20);
        const scale = Math.min(1, avail / 794);
        sheet.style.transform = `scale(${scale})`;
        wrap.style.height = Math.ceil(sheet.offsetHeight * scale) + "px";
      }
    });

    document.getElementById("btnBackEdit").onclick = () => { state.screen = "editor"; render(); };
    app.querySelectorAll("[data-ptpl]").forEach((b) => (b.onclick = () => { c.templateStyle = b.dataset.ptpl; saveCurrentResume(true); render(); }));
    app.querySelectorAll("[data-pcol]").forEach((b) => (b.onclick = () => { c.accentColorHex = b.dataset.pcol; saveCurrentResume(true); render(); }));

    document.getElementById("btnPrintA4").onclick = () => {
      const html = R.buildStandalonePrintHtml(c);
      if (window.AndroidBridge && AndroidBridge.printA4) {
        AndroidBridge.printA4(html, sanitizeFileName("pdf"));
      } else {
        window.print();
      }
    };
    document.getElementById("btnSavePdf").onclick = () => {
      if (state.exportBusy) return;
      state.exportBusy = true;
      render();
      if (window.AndroidBridge && AndroidBridge.savePdfA4) {
        AndroidBridge.savePdfA4(JSON.stringify(c), sanitizeFileName("pdf"));
      }
    };
    document.getElementById("btnSaveDocx").onclick = () => {
      if (state.exportBusy) return;
      state.exportBusy = true;
      render();
      if (window.AndroidBridge && AndroidBridge.saveDocxA4) {
        AndroidBridge.saveDocxA4(JSON.stringify(c), sanitizeFileName("docx"));
      }
    };
    document.getElementById("btnShareAny").onclick = () => {
      openModal(`
        <h3>Share A4 Resume File</h3>
        <p style="font-size:13px;color:#5a6573;margin:0 0 12px;">Generate and share offline via WhatsApp, Email, Drive, or other apps:</p>
        <button class="btn btn-primary btn-block" id="shPdf">Share A4 PDF (.pdf)</button>
        <button class="btn btn-tonal btn-block" style="margin-top:8px;" id="shDocx">Share MS Word (.docx)</button>
      `);
      document.getElementById("shPdf").onclick = () => {
        closeModal();
        AndroidBridge && AndroidBridge.shareExportedFile("pdf", JSON.stringify(c), sanitizeFileName("pdf"));
      };
      document.getElementById("shDocx").onclick = () => {
        closeModal();
        AndroidBridge && AndroidBridge.shareExportedFile("docx", JSON.stringify(c), sanitizeFileName("docx"));
      };
    };
  }

  loadStore();
  render();
})();

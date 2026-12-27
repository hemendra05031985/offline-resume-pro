window.RESUME_RENDERER = (function () {
  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function tintHex(hex, factorToWhite) {
    const clean = (hex || "#1B365D").replace("#", "");
    const num = parseInt(clean, 16) || 0x1b365d;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    const nr = Math.round(r + (255 - r) * factorToWhite);
    const ng = Math.round(g + (255 - g) * factorToWhite);
    const nb = Math.round(b + (255 - b) * factorToWhite);
    return "#" + [nr, ng, nb].map((x) => x.toString(16).padStart(2, "0")).join("");
  }

  function photoHtml(data, accent, softBg, darkSide) {
    if (!data.showPhoto) return "";
    const shape = data.photoShape || "rectangle";
    const radius = shape === "circle" ? "50%" : shape === "rounded" ? "8px" : "2px";
    const w = darkSide ? 116 : 96;
    const h = shape === "circle" ? w : darkSide ? 142 : 118;
    const borderCol = darkSide ? "#ffffff" : accent;
    const bgCol = darkSide ? "rgba(255,255,255,0.14)" : softBg;
    const txtCol = darkSide ? "#ffffff" : "#525d6a";

    if (data.photoBase64) {
      const src = data.photoBase64.startsWith("data:")
        ? data.photoBase64
        : "data:image/jpeg;base64," + data.photoBase64;
      return `<div style="width:${w}px;height:${h}px;border-radius:${radius};overflow:hidden;border:1.5px solid ${borderCol};flex-shrink:0;${darkSide ? "margin:0 auto 16px;" : ""}">
        <img src="${src}" style="width:100%;height:100%;object-fit:cover;display:block;" />
      </div>`;
    }
    return `<div style="width:${w}px;height:${h}px;border-radius:${radius};border:1.2px dashed ${borderCol};background:${bgCol};color:${txtCol};display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:700;letter-spacing:0.6px;flex-shrink:0;${darkSide ? "margin:0 auto 16px;" : ""}">
      <span>PASSPORT</span><span>PHOTO</span>
    </div>`;
  }

  function sectionHeadingHtml(title, style, accent, soft, mid, headingFont) {
    if (style === "classicFormal" || style === "comprehensiveBio") {
      return `<div style="background:${soft};border-left:4px solid ${accent};padding:5px 10px;margin:14px 0 8px;font-weight:700;font-size:12.5px;letter-spacing:0.8px;color:${accent};font-family:${headingFont};">${esc(title)}</div>`;
    }
    return `<div style="border-bottom:1.4px solid ${mid};padding-bottom:3px;margin:14px 0 8px;font-weight:700;font-size:12.5px;letter-spacing:0.8px;color:${accent};font-family:${headingFont};">${esc(title)}</div>`;
  }

  function signOffHtml(data, accent, borderLight) {
    if (!data.showDeclaration && !data.showDateAndPlace) return "";
    const placeVal = (data.resumePlace || data.cityState || "").trim() || "________________";
    const dateVal = (data.resumeDate || "").trim() || window.APP_DATA.todayFormatted();
    const sigName = (data.signatureName || data.fullName || "").trim() || "Candidate Signature";
    const sigImg = data.signatureBase64
      ? `<img src="${data.signatureBase64.startsWith("data:") ? data.signatureBase64 : "data:image/png;base64," + data.signatureBase64}" style="max-height:36px;max-width:140px;display:block;margin:0 auto 4px;" />`
      : `<div style="height:26px;"></div>`;

    return `
      <div style="margin-top:16px;padding-top:10px;border-top:1px solid ${borderLight};break-inside:avoid;page-break-inside:avoid;">
        ${data.showDeclaration && data.declarationText ? `
          <div style="font-weight:700;font-size:11.5px;color:${accent};letter-spacing:0.7px;margin-bottom:4px;">DECLARATION</div>
          <div style="font-style:italic;font-size:11.5px;line-height:1.45;margin-bottom:14px;">${esc(data.declarationText)}</div>
        ` : ""}
        ${data.showDateAndPlace ? `
          <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;">
            <div style="font-size:12px;font-weight:700;line-height:1.7;">
              <div>Date: ${esc(dateVal)}</div>
              <div>Place: ${esc(placeVal)}</div>
            </div>
            <div style="text-align:center;min-width:170px;">
              ${sigImg}
              <div style="border-top:1px solid #525d6a;padding-top:4px;font-size:12px;font-weight:700;">${esc(sigName)}</div>
              <div style="font-size:10px;color:#525d6a;">(Signature)</div>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderResumeInnerHtml(data) {
    const style = data.templateStyle || "academicExecutive";
    const accent = data.accentColorHex || "#1B365D";
    const soft = tintHex(accent, 0.92);
    const mid = tintHex(accent, 0.74);
    const borderLight = "#d5dce4";
    const useSerif = ["academicExecutive", "classicFormal", "educatorTable", "comprehensiveBio"].includes(style);
    const headingFont = useSerif ? "Georgia, 'Times New Roman', serif" : "Roboto, Arial, sans-serif";
    const bodyFont = "Roboto, Arial, sans-serif";

    const contacts = [
      data.phone ? `Ph: ${data.phone}` : "",
      data.email || "",
      data.cityState || "",
      data.linkedInOrWebsite || ""
    ].filter(Boolean);

    if (style === "twoColumnSidebar") {
      const pd = data.personalDetails || {};
      const hasPd = pd.showPersonalDetails && (pd.dateOfBirth || pd.languagesKnown || pd.nationality);
      return `
        <div style="display:flex;min-height:1123px;font-family:${bodyFont};color:#1f242b;font-size:12px;line-height:1.45;">
          <div style="width:240px;background:${accent};color:#fff;padding:28px 18px;flex-shrink:0;">
            ${photoHtml(data, accent, soft, true)}
            <div style="font-weight:700;font-size:11.5px;letter-spacing:0.8px;border-bottom:1px solid rgba(255,255,255,0.7);padding-bottom:3px;margin-bottom:7px;">CONTACT</div>
            ${data.phone ? `<div style="font-size:11px;margin-bottom:4px;color:#e6eef5;">Ph: ${esc(data.phone)}</div>` : ""}
            ${data.email ? `<div style="font-size:11px;margin-bottom:4px;color:#e6eef5;word-break:break-all;">${esc(data.email)}</div>` : ""}
            ${data.cityState ? `<div style="font-size:11px;margin-bottom:4px;color:#e6eef5;">${esc(data.cityState)}</div>` : ""}
            ${data.fullAddress ? `<div style="font-size:10.5px;margin-bottom:4px;color:#d5e0eb;">${esc(data.fullAddress)}</div>` : ""}
            ${data.linkedInOrWebsite ? `<div style="font-size:10.5px;margin-bottom:8px;color:#d5e0eb;word-break:break-all;">${esc(data.linkedInOrWebsite)}</div>` : ""}
            ${data.skills && data.skills.length ? `
              <div style="font-weight:700;font-size:11.5px;letter-spacing:0.8px;border-bottom:1px solid rgba(255,255,255,0.7);padding-bottom:3px;margin:16px 0 7px;">KEY SKILLS</div>
              ${data.skills.map((s) => `<div style="font-size:11px;margin-bottom:4px;color:#eef3f9;">• ${esc(s)}</div>`).join("")}
            ` : ""}
            ${data.certifications && data.certifications.length ? `
              <div style="font-weight:700;font-size:11.5px;letter-spacing:0.8px;border-bottom:1px solid rgba(255,255,255,0.7);padding-bottom:3px;margin:16px 0 7px;">CERTIFICATIONS</div>
              ${data.certifications.map((c) => `<div style="font-size:11px;margin-bottom:4px;color:#eef3f9;">• ${esc(c)}</div>`).join("")}
            ` : ""}
            ${hasPd ? `
              <div style="font-weight:700;font-size:11.5px;letter-spacing:0.8px;border-bottom:1px solid rgba(255,255,255,0.7);padding-bottom:3px;margin:16px 0 7px;">PERSONAL</div>
              ${pd.dateOfBirth ? `<div style="font-size:11px;margin-bottom:3px;color:#e6eef5;">DOB: ${esc(pd.dateOfBirth)}</div>` : ""}
              ${pd.languagesKnown ? `<div style="font-size:11px;margin-bottom:3px;color:#e6eef5;">Languages: ${esc(pd.languagesKnown)}</div>` : ""}
              ${pd.nationality ? `<div style="font-size:11px;margin-bottom:3px;color:#e6eef5;">Nationality: ${esc(pd.nationality)}</div>` : ""}
            ` : ""}
          </div>
          <div style="flex:1;padding:28px 26px;">
            <div style="font-size:25px;font-weight:800;color:${accent};letter-spacing:0.5px;">${esc((data.fullName || "CANDIDATE NAME").toUpperCase())}</div>
            ${data.postAppliedFor ? `<div style="font-size:14px;font-weight:700;margin-top:3px;">${esc(data.postAppliedFor)}</div>` : ""}
            ${data.tagline ? `<div style="font-size:11.5px;font-style:italic;color:#525d6a;margin-top:2px;">${esc(data.tagline)}</div>` : ""}
            <hr style="border:none;border-top:1.5px solid ${mid};margin:10px 0 12px;" />
            ${data.subjectsOrDomainFocus ? `<div style="background:${soft};border:1px solid ${mid};border-radius:4px;padding:6px 10px;font-size:11.5px;font-weight:700;color:${accent};margin-bottom:12px;">${esc(data.subjectsOrDomainFocus)}</div>` : ""}
            ${data.careerObjective ? `${sectionHeadingHtml("EXECUTIVE SUMMARY", style, accent, soft, mid, headingFont)}<div style="text-align:justify;">${esc(data.careerObjective)}</div>` : ""}
            ${renderExperiencesHtml(data.experiences, accent)}
            ${renderEducationListHtml(data.education, accent, false, borderLight)}
            ${renderBulletsSectionHtml("KEY ACHIEVEMENTS", data.achievements, style, accent, soft, mid, headingFont)}
            ${signOffHtml(data, accent, borderLight)}
          </div>
        </div>
      `;
    }

    const isBoxHeader = style === "academicExecutive" || style === "corporateAccent";
    const isTableEdu = ["classicFormal", "educatorTable", "comprehensiveBio", "academicExecutive"].includes(style);
    const isChipSkills = style === "modernCorporate" || style === "corporateAccent";
    const outerBorder = (style === "classicFormal" || style === "comprehensiveBio") ? `border:1px solid ${borderLight};` : "";
    const topBar = style === "modernCorporate" ? `<div style="height:8px;background:${accent};margin:-30px -34px 18px;"></div>` : "";

    return `
      <div style="padding:30px 34px;font-family:${bodyFont};color:#1f242b;font-size:12px;line-height:1.45;min-height:1123px;${outerBorder}">
        ${topBar}
        <div style="${isBoxHeader ? `background:${soft};border-left:4px solid ${accent};padding:14px 16px;border-bottom:1px solid ${mid};` : `padding-bottom:12px;border-bottom:2px solid ${accent};`}display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
          <div style="flex:1;">
            ${(style === "classicFormal" || style === "comprehensiveBio") ? `<div style="font-size:11px;font-weight:700;letter-spacing:2px;color:${accent};margin-bottom:4px;">${style === "comprehensiveBio" ? "CURRICULUM VITAE" : "RESUME"}</div>` : ""}
            <div style="font-family:${headingFont};font-size:${style === "minimalistLeader" ? 26 : 24}px;font-weight:700;color:${accent};">${esc(data.fullName || "Candidate Name")}</div>
            ${data.postAppliedFor ? `<div style="font-size:13.5px;font-weight:700;margin-top:3px;">Application for the Post of: ${esc(data.postAppliedFor)}</div>` : ""}
            ${data.tagline ? `<div style="font-size:11.5px;font-style:italic;color:#525d6a;margin-top:2px;">${esc(data.tagline)}</div>` : ""}
            ${contacts.length ? `<div style="font-size:11.5px;margin-top:7px;">${esc(contacts.join("  |  "))}</div>` : ""}
            ${data.fullAddress ? `<div style="font-size:11px;color:#525d6a;margin-top:3px;">Address: ${esc(data.fullAddress)}</div>` : ""}
          </div>
          ${photoHtml(data, accent, soft, false)}
        </div>

        ${data.subjectsOrDomainFocus ? `<div style="background:${soft};border:1px solid ${mid};border-radius:4px;padding:7px 11px;font-size:11.5px;font-weight:700;color:${accent};margin-top:12px;">${esc(data.subjectsOrDomainFocus)}</div>` : ""}

        ${data.careerObjective ? `
          ${sectionHeadingHtml(["modernCorporate", "minimalistLeader", "corporateAccent"].includes(style) ? "EXECUTIVE SUMMARY" : "CAREER OBJECTIVE & PROFILE", style, accent, soft, mid, headingFont)}
          <div style="${style === "modernCorporate" ? `border-left:3px solid ${accent};padding-left:12px;` : ""}text-align:justify;">${esc(data.careerObjective)}</div>
        ` : ""}

        ${renderExperiencesHtml(data.experiences, accent, style, soft, mid, headingFont)}
        ${renderEducationListHtml(data.education, accent, isTableEdu, borderLight, style, soft, mid, headingFont)}
        ${renderSkillsHtml(data.skills, isChipSkills, accent, soft, mid, style, headingFont)}
        ${renderBulletsSectionHtml("KEY ACHIEVEMENTS & AWARDS", data.achievements, style, accent, soft, mid, headingFont)}
        ${renderBulletsSectionHtml("CERTIFICATIONS & WORKSHOPS", data.certifications, style, accent, soft, mid, headingFont)}
        ${renderPersonalDetailsHtml(data.personalDetails, soft, borderLight, style, accent, mid, headingFont)}
        ${signOffHtml(data, accent, borderLight)}
      </div>
    `;
  }

  function renderExperiencesHtml(experiences, accent, style, soft, mid, headingFont) {
    if (!experiences || !experiences.length) return "";
    const heading = style ? sectionHeadingHtml("PROFESSIONAL EXPERIENCE", style, accent, soft, mid, headingFont) : "";
    return heading + experiences.map((e) => {
      const period = [e.startDate, e.endDate].filter(Boolean).join(" – ");
      const org = [e.organization, e.location].filter(Boolean).join(", ");
      return `
        <div style="margin-bottom:10px;break-inside:avoid;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
            <div style="font-weight:700;font-size:12.5px;">${esc(e.jobTitle || "Role")}</div>
            <div style="font-weight:700;font-size:11.5px;color:${accent};white-space:nowrap;">${esc(period)}</div>
          </div>
          ${org ? `<div style="font-style:italic;color:#525d6a;font-size:11.5px;margin:1px 0 4px;">${esc(org)}</div>` : ""}
          ${(e.bullets || []).map((b) => `<div style="display:flex;gap:7px;margin-bottom:3px;"><span style="color:${accent};font-weight:700;">•</span><span>${esc(b)}</span></div>`).join("")}
        </div>
      `;
    }).join("");
  }

  function renderEducationListHtml(education, accent, asTable, borderLight, style, soft, mid, headingFont) {
    if (!education || !education.length) return "";
    const heading = style ? sectionHeadingHtml("ACADEMIC & PROFESSIONAL QUALIFICATIONS", style, accent, soft, mid, headingFont) : "";
    if (!asTable) {
      return heading + education.map((e) => {
        const det = [e.institution, e.boardOrUniversity, e.scoreOrDivision].filter(Boolean).join("  •  ");
        return `
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;break-inside:avoid;">
            <div>
              <div style="font-weight:700;font-size:12px;">${esc(e.degree)}</div>
              ${det ? `<div style="font-size:11px;color:#525d6a;">${esc(det)}</div>` : ""}
            </div>
            <div style="font-weight:700;color:${accent};font-size:11.5px;">${esc(e.year)}</div>
          </div>
        `;
      }).join("");
    }
    return heading + `
      <table style="width:100%;border-collapse:collapse;font-size:11.2px;margin-bottom:4px;">
        <thead>
          <tr style="background:${accent};color:#fff;">
            <th style="text-align:left;padding:6px 8px;border:1px solid ${borderLight};">Degree / Qualification</th>
            <th style="text-align:left;padding:6px 8px;border:1px solid ${borderLight};">Institution</th>
            <th style="text-align:left;padding:6px 8px;border:1px solid ${borderLight};">Board / Univ.</th>
            <th style="text-align:left;padding:6px 8px;border:1px solid ${borderLight};">Year</th>
            <th style="text-align:left;padding:6px 8px;border:1px solid ${borderLight};">Score / Div</th>
          </tr>
        </thead>
        <tbody>
          ${education.map((e) => `
            <tr>
              <td style="padding:5px 8px;border:1px solid ${borderLight};font-weight:700;">${esc(e.degree)}</td>
              <td style="padding:5px 8px;border:1px solid ${borderLight};">${esc(e.institution)}</td>
              <td style="padding:5px 8px;border:1px solid ${borderLight};">${esc(e.boardOrUniversity)}</td>
              <td style="padding:5px 8px;border:1px solid ${borderLight};">${esc(e.year)}</td>
              <td style="padding:5px 8px;border:1px solid ${borderLight};">${esc(e.scoreOrDivision)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  function renderSkillsHtml(skills, asChips, accent, soft, mid, style, headingFont) {
    if (!skills || !skills.length) return "";
    const heading = sectionHeadingHtml("CORE COMPETENCIES & SKILLS", style, accent, soft, mid, headingFont);
    if (asChips) {
      return heading + `<div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${skills.map((s) => `<span style="background:${soft};border:1px solid ${mid};border-radius:4px;padding:4px 9px;font-size:11px;font-weight:700;color:${accent};">${esc(s)}</span>`).join("")}
      </div>`;
    }
    return heading + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 16px;">
      ${skills.map((s) => `<div style="display:flex;gap:7px;"><span style="color:${accent};font-weight:700;">•</span><span>${esc(s)}</span></div>`).join("")}
    </div>`;
  }

  function renderBulletsSectionHtml(title, items, style, accent, soft, mid, headingFont) {
    if (!items || !items.length) return "";
    return sectionHeadingHtml(title, style, accent, soft, mid, headingFont) +
      items.map((x) => `<div style="display:flex;gap:7px;margin-bottom:3px;"><span style="color:${accent};font-weight:700;">•</span><span>${esc(x)}</span></div>`).join("");
  }

  function renderPersonalDetailsHtml(pd, soft, borderLight, style, accent, mid, headingFont) {
    if (!pd || !pd.showPersonalDetails) return "";
    const rows = [
      pd.fatherOrSpouseName ? ["Father's / Spouse's Name", pd.fatherOrSpouseName] : null,
      pd.dateOfBirth ? ["Date of Birth", pd.dateOfBirth] : null,
      pd.gender ? ["Gender", pd.gender] : null,
      pd.maritalStatus ? ["Marital Status", pd.maritalStatus] : null,
      pd.nationality ? ["Nationality", pd.nationality] : null,
      pd.languagesKnown ? ["Languages Known", pd.languagesKnown] : null
    ].filter(Boolean);
    if (!rows.length) return "";
    return sectionHeadingHtml("PERSONAL DETAILS", style, accent, soft, mid, headingFont) + `
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
        ${rows.map(([k, v]) => `
          <tr>
            <td style="width:35%;background:${soft};padding:5px 9px;border:1px solid ${borderLight};font-weight:700;">${esc(k)}</td>
            <td style="padding:5px 9px;border:1px solid ${borderLight};">${esc(v)}</td>
          </tr>
        `).join("")}
      </table>
    `;
  }

  function buildStandalonePrintHtml(data) {
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  @page { size: A4; margin: 8mm; }
  html, body { margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
</style>
</head>
<body>${renderResumeInnerHtml(data)}</body>
</html>`;
  }

  return { renderResumeInnerHtml, buildStandalonePrintHtml };
})();

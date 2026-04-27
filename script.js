const STORAGE_KEY = "resumint.resume";
const TEMPLATE_KEY = "resumint.template";
const THEME_KEY = "resumint.theme";

const defaultData = {
  photo: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  summary: "",
  skills: "",
  education: [{ school: "", degree: "", year: "", details: "" }],
  experience: [{ company: "", role: "", duration: "", details: "" }],
  projects: [{ title: "", link: "", details: "" }]
};

const sectionFields = {
  education: [
    ["school", "School / University", "State University"],
    ["degree", "Degree", "B.S. Computer Science"],
    ["year", "Year", "2022"],
    ["details", "Details", "Honors, coursework, or achievements", "textarea"]
  ],
  experience: [
    ["company", "Company", "Northstar Labs"],
    ["role", "Role", "Frontend Developer"],
    ["duration", "Duration", "2023 - Present"],
    ["details", "Details", "Led dashboard redesign, improved conversion by 18%", "textarea"]
  ],
  projects: [
    ["title", "Project Name", "Portfolio Analytics"],
    ["link", "Link", "github.com/avery/project"],
    ["details", "Details", "Built a responsive analytics app with charts and auth", "textarea"]
  ]
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initNavigation();
  initTemplateCards();
  initBuilder();
  initPreviewPage();
});

function getResumeData() {
  try {
    return { ...structuredClone(defaultData), ...(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}) };
  } catch {
    return structuredClone(defaultData);
  }
}

function saveResumeData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getTemplate() {
  return localStorage.getItem(TEMPLATE_KEY) || "classic";
}

function saveTemplate(template) {
  localStorage.setItem(TEMPLATE_KEY, template);
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = saved || preferred;
  updateThemeIcon();

  $$(".theme-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem(THEME_KEY, next);
      updateThemeIcon();
    });
  });
}

function updateThemeIcon() {
  const icon = document.documentElement.dataset.theme === "dark" ? "fa-sun" : "fa-moon";
  $$(".theme-toggle i").forEach((node) => {
    node.className = `fa-solid ${icon}`;
  });
}

function initNavigation() {
  const toggle = $(".nav-toggle");
  const links = $(".nav-links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => links.classList.toggle("open"));
}

function initTemplateCards() {
  $$(".template-card").forEach((card) => {
    const template = card.dataset.template;
    card.addEventListener("click", (event) => {
      if (!event.target.closest(".use-template") && event.target.tagName !== "BUTTON") return;
      saveTemplate(template);
      window.location.href = "builder.html";
    });
  });
}

function initBuilder() {
  const form = $("#resumeForm");
  if (!form) return;

  let data = getResumeData();
  renderDynamicSections(data);
  hydrateStaticFields(form, data);
  updatePhotoThumb(data.photo);

  const templateSelect = $("#templateSelect");
  templateSelect.value = getTemplate();
  renderResume($("#resumePreview"), data, templateSelect.value);
  updateProgress(form, data);

  templateSelect.addEventListener("change", () => {
    saveTemplate(templateSelect.value);
    renderResume($("#resumePreview"), collectFormData(form), templateSelect.value);
  });

  form.addEventListener("input", () => {
    data = collectFormData(form);
    saveResumeData(data);
    validateForm(form);
    updateProgress(form, data);
    renderResume($("#resumePreview"), data, getTemplate());
  });

  $("#photoInput")?.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      data = collectFormData(form);
      data.photo = reader.result;
      saveResumeData(data);
      updatePhotoThumb(data.photo);
      renderResume($("#resumePreview"), data, getTemplate());
    });
    reader.readAsDataURL(file);
  });

  $("#removePhoto")?.addEventListener("click", () => {
    data = collectFormData(form);
    data.photo = "";
    const photoInput = $("#photoInput");
    if (photoInput) photoInput.value = "";
    saveResumeData(data);
    updatePhotoThumb("");
    renderResume($("#resumePreview"), data, getTemplate());
  });

  $$(".add-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const section = button.dataset.section;
      data = collectFormData(form);
      data[section].push(blankItem(section));
      saveResumeData(data);
      renderDynamicSections(data);
      hydrateStaticFields(form, data);
      renderResume($("#resumePreview"), data, getTemplate());
      updateProgress(form, data);
    });
  });

  form.addEventListener("click", (event) => {
    const remove = event.target.closest(".remove-btn");
    if (!remove) return;
    const section = remove.dataset.section;
    const index = Number(remove.dataset.index);
    data = collectFormData(form);
    data[section].splice(index, 1);
    if (!data[section].length) data[section].push(blankItem(section));
    saveResumeData(data);
    renderDynamicSections(data);
    hydrateStaticFields(form, data);
    renderResume($("#resumePreview"), data, getTemplate());
    updateProgress(form, data);
  });

  $("#clearData")?.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    data = structuredClone(defaultData);
    renderDynamicSections(data);
    hydrateStaticFields(form, data);
    updatePhotoThumb("");
    saveResumeData(data);
    renderResume($("#resumePreview"), data, getTemplate());
    updateProgress(form, data);
  });
}

function hydrateStaticFields(form, data) {
  ["name", "email", "phone", "address", "summary", "skills"].forEach((name) => {
    const field = form.elements[name];
    if (field) field.value = data[name] || "";
  });
}

function updatePhotoThumb(photo) {
  const thumb = $("#photoThumb");
  if (!thumb) return;
  thumb.innerHTML = photo
    ? `<img src="${photo}" alt="Selected profile photo">`
    : `<i class="fa-solid fa-user"></i>`;
}

function renderDynamicSections(data) {
  Object.keys(sectionFields).forEach((section) => {
    const list = $(`#${section}List`);
    if (!list) return;
    const items = data[section]?.length ? data[section] : [blankItem(section)];
    list.innerHTML = items.map((item, index) => dynamicCard(section, item, index)).join("");
  });
}

function dynamicCard(section, item, index) {
  const fields = sectionFields[section].map(([key, label, placeholder, type]) => {
    const value = escapeHtml(item[key] || "");
    const inputName = `${section}.${index}.${key}`;
    const control = type === "textarea"
      ? `<textarea name="${inputName}" rows="3" placeholder="${placeholder}">${value}</textarea>`
      : `<input type="text" name="${inputName}" placeholder="${placeholder}" value="${value}">`;
    return `<label class="${type === "textarea" ? "full" : ""}">${label}${control}</label>`;
  }).join("");

  return `
    <div class="dynamic-card">
      <button type="button" class="remove-btn" data-section="${section}" data-index="${index}" aria-label="Remove ${section} item">
        <i class="fa-solid fa-trash"></i>
      </button>
      ${fields}
    </div>
  `;
}

function blankItem(section) {
  return Object.fromEntries(sectionFields[section].map(([key]) => [key, ""]));
}

function collectFormData(form) {
  const data = structuredClone(defaultData);
  data.photo = getResumeData().photo || "";
  ["name", "email", "phone", "address", "summary", "skills"].forEach((name) => {
    data[name] = form.elements[name]?.value.trim() || "";
  });

  Object.keys(sectionFields).forEach((section) => {
    const cards = $$(`#${section}List .dynamic-card`);
    data[section] = cards.map((card, index) => {
      const item = blankItem(section);
      Object.keys(item).forEach((key) => {
        item[key] = card.querySelector(`[name="${section}.${index}.${key}"]`)?.value.trim() || "";
      });
      return item;
    });
  });

  return data;
}

function validateForm(form) {
  ["name", "email", "phone"].forEach((name) => {
    const field = form.elements[name];
    if (!field) return;
    field.classList.toggle("invalid", !field.checkValidity() || !field.value.trim());
  });
}

function updateProgress(form, data) {
  const required = ["name", "email", "phone", "summary", "skills"];
  const sectionChecks = ["education", "experience", "projects"].map((section) =>
    data[section]?.some((item) => Object.values(item).some(Boolean))
  );
  const filled = required.filter((field) => data[field]).length + sectionChecks.filter(Boolean).length;
  const total = required.length + sectionChecks.length;
  const progress = Math.round((filled / total) * 100);
  $("#progressBar")?.style.setProperty("width", `${progress}%`);
  if ($("#progressText")) $("#progressText").textContent = `${progress}%`;
  validateForm(form);
}

function initPreviewPage() {
  const output = $("#finalResume");
  if (!output) return;
  renderResume(output, getResumeData(), getTemplate());
  $("#downloadPdf")?.addEventListener("click", () => window.print());
}

function renderResume(target, data, template) {
  if (!target) return;
  target.className = `resume-output template-${template}`;

  const skills = splitList(data.skills);
  const contact = [data.email, data.phone, data.address].filter(Boolean);
  const sidebarTemplates = ["modern", "compact"];
  const photo = data.photo ? `<img class="resume-photo" src="${data.photo}" alt="Profile photo">` : "";
  const header = `
    <header class="resume-header">
      <div>
        <h1>${escapeHtml(data.name) || "Your Name"}</h1>
        <div class="resume-contact">${contact.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
      </div>
      ${photo}
    </header>
  `;

  const summary = data.summary ? sectionBlock("Profile", `<p>${escapeHtml(data.summary)}</p>`) : "";
  const skillsBlock = skills.length ? sectionBlock("Skills", `<ul class="resume-skills">${skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join("")}</ul>`) : "";
  const education = itemSection("Education", data.education, (item) => `
    <div class="resume-item">
      <h3>${escapeHtml(item.degree || "Degree")}</h3>
      <p><strong>${escapeHtml(item.school || "School")}</strong> <span class="resume-date">${escapeHtml(item.year || "")}</span></p>
      ${item.details ? `<p>${escapeHtml(item.details)}</p>` : ""}
    </div>
  `);
  const experience = itemSection("Experience", data.experience, (item) => `
    <div class="resume-item">
      <h3>${escapeHtml(item.role || "Role")}</h3>
      <p><strong>${escapeHtml(item.company || "Company")}</strong> <span class="resume-date">${escapeHtml(item.duration || "")}</span></p>
      ${item.details ? `<p>${escapeHtml(item.details)}</p>` : ""}
    </div>
  `);
  const projects = itemSection("Projects", data.projects, (item) => `
    <div class="resume-item">
      <h3>${escapeHtml(item.title || "Project")}</h3>
      ${item.link ? `<p><strong>${escapeHtml(item.link)}</strong></p>` : ""}
      ${item.details ? `<p>${escapeHtml(item.details)}</p>` : ""}
    </div>
  `);

  if (sidebarTemplates.includes(template)) {
    target.innerHTML = `
      <aside class="resume-sidebar">${header}${skillsBlock}${education}</aside>
      <main class="resume-main">${summary}${experience}${projects}</main>
    `;
    return;
  }

  target.innerHTML = `${header}${summary}${skillsBlock}${experience}${education}${projects}`;
}

function itemSection(title, items, render) {
  const visible = (items || []).filter((item) => Object.values(item).some(Boolean));
  if (!visible.length) return "";
  return sectionBlock(title, visible.map(render).join(""));
}

function sectionBlock(title, html) {
  return `<section><h2>${title}</h2>${html}</section>`;
}

function splitList(value) {
  return (value || "")
    .split(/,|\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

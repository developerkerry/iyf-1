"use strict";

const STORAGE_KEY = "wecan-season-7-reminder";
const COURSE_NAMES = [
  "Computer Packages",
  "Hair and Beauty",
  "Mindset Education",
  "Theology",
  "Sign Language",
  "Electrical Installation",
  "Automotive Engineering",
  "Paramedics",
  "Entrepreneurship",
  "Digital marketing",
  "Dance Choreography",
  "Catering"
];

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const installAppButton = document.querySelector("[data-install-app]");
const installStatus = document.querySelector("[data-install-status]");
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    console.error("Offline support could not be enabled.", error);
    if (installStatus) {
      installStatus.textContent = "Offline support could not be enabled. Open this site over HTTPS and reload.";
    }
  });
}

if (installAppButton && installStatus) {
  let deferredInstallPrompt = window.__wecanInstallPrompt || null;

  if (isStandalone) {
    installAppButton.hidden = true;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    window.__wecanInstallPrompt = event;
    installAppButton.hidden = false;
  });

  installAppButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
      if (window.location.protocol === "file:") {
        installStatus.textContent = "This file preview cannot be installed. Run `python -m http.server 8000` in the project folder, then open http://localhost:8000, or publish the app over HTTPS.";
        return;
      }

      if (!window.isSecureContext) {
        installStatus.textContent = "Installation requires a secure connection. Open this site over HTTPS or from localhost.";
        return;
      }

      const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      installStatus.textContent = isAppleMobile
        ? "To install on iPhone or iPad, use Share, then Add to Home Screen."
        : "Your browser did not offer an install prompt. In Chrome or Edge, open the ⋮ menu and choose Install Wecan Academy or Apps > Install this site as an app.";
      return;
    }

    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      installStatus.textContent = choice.outcome === "accepted"
        ? "Wecan Academy is installed and ready to use offline."
        : "App installation was canceled.";
    } catch (error) {
      console.error("App installation prompt failed.", error);
      installStatus.textContent = "The install prompt could not be opened. Try the install option in your browser menu.";
    } finally {
      deferredInstallPrompt = null;
      window.__wecanInstallPrompt = null;
    }
  });

  window.addEventListener("appinstalled", () => {
    installAppButton.hidden = true;
    installStatus.textContent = "Wecan Academy is installed and ready to use offline.";
    deferredInstallPrompt = null;
    window.__wecanInstallPrompt = null;
  });
}

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");
if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    primaryNav.classList.toggle("is-open", !isOpen);
  });
}

const courseSearch = document.querySelector("#course-search");
if (courseSearch) {
  const cards = Array.from(document.querySelectorAll(".department-card"));
  const noResults = document.querySelector("#no-results");
  const status = document.querySelector("#search-status");
  courseSearch.addEventListener("input", () => {
    const query = courseSearch.value.trim().toLocaleLowerCase();
    let visibleCount = 0;
    cards.forEach((card) => {
      const matches = !query || (card.dataset.search || "").toLocaleLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    noResults.hidden = visibleCount > 0;
    status.textContent = query ? `${visibleCount} ${visibleCount === 1 ? "department" : "departments"} found` : "";
  });
}

const registrationForm = document.querySelector("#registration-form");
if (registrationForm) {
  const nameInput = document.querySelector("#student-name");
  const phoneInput = document.querySelector("#student-phone");
  const courseSelect = document.querySelector("#course-choice");
  const status = document.querySelector("#form-status");
  const clearButton = document.querySelector("#clear-reminder");

  const showSavedReminder = (reminder) => {
    nameInput.value = reminder.name;
    phoneInput.value = reminder.phone;
    courseSelect.value = reminder.course;
    status.textContent = `Reminder saved on this device for ${reminder.name} — ${reminder.course}. Remember to register in person at IYF Centre.`;
    clearButton.hidden = false;
  };

  try {
    const savedReminder = localStorage.getItem(STORAGE_KEY);
    if (savedReminder) {
      const reminder = JSON.parse(savedReminder);
      if (reminder && typeof reminder.name === "string" && typeof reminder.phone === "string" && COURSE_NAMES.includes(reminder.course)) {
        showSavedReminder(reminder);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  } catch (error) {
    status.textContent = "Your browser could not access local storage. You can still use the official registration link.";
  }

  const requestedCourse = new URLSearchParams(window.location.search).get("course");
  if (requestedCourse && COURSE_NAMES.includes(requestedCourse) && !courseSelect.value) {
    courseSelect.value = requestedCourse;
  }

  registrationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!registrationForm.reportValidity()) return;

    const reminder = {
      name: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
      course: courseSelect.value
    };
    if (!reminder.name || !reminder.phone || !COURSE_NAMES.includes(reminder.course)) {
      status.textContent = "Please enter your name and phone number and choose one listed course.";
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reminder));
      showSavedReminder(reminder);
    } catch (error) {
      status.textContent = "We couldn’t save your reminder in this browser. Your details have not been opened in WhatsApp; use the WhatsApp link on this page to contact the academy.";
      return;
    }

    const message = [
      "Hello, I would like to enquire about Wecan Academy Season 7.",
      `Name: ${reminder.name}`,
      `Phone: ${reminder.phone}`,
      `Course: ${reminder.course}`,
      "Please share registration details."
    ].join("\n");
    const whatsappWindow = window.open(`https://wa.me/254705129313?text=${encodeURIComponent(message)}`, "_blank");
    if (!whatsappWindow) {
      status.textContent = "Reminder saved on this device. Your browser blocked WhatsApp from opening; use the WhatsApp link on this page when you have internet.";
    } else if (!navigator.onLine) {
      status.textContent = "Reminder saved on this device. WhatsApp needs an internet connection to send your message.";
    }
  });

  clearButton.addEventListener("click", () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      registrationForm.reset();
      status.textContent = "Saved reminder cleared from this device.";
      clearButton.hidden = true;
    } catch (error) {
      status.textContent = "We couldn’t clear browser storage. Please manage this site’s data in your browser settings.";
    }
  });
}

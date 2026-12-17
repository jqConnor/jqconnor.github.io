(() => {
  const STORAGE_KEY = "jqconnor_tomb_unlocked";
  const TRIGGER_CLICKS_REQUIRED = 3;
  const TRIGGER_WINDOW_MS = 1800;

  const interior = document.getElementById("tomb-interior");
  // Secret word (case-insensitive) is read directly from data-secret in index.html
  const SECRET_WORD = (interior.dataset.secret || "math73").trim().toLowerCase();
  const mobileTrigger = document.getElementById("mobile-trigger");
  const returnBtn = document.getElementById("return-tombstone");
  const modal = document.getElementById("secret-modal");
  const modalCard = modal.querySelector(".modal-card");
  const secretForm = document.getElementById("secret-form");
  const secretInput = document.getElementById("secret-input");
  const secretFeedback = document.getElementById("secret-feedback");
  const modalCancel = document.getElementById("modal-cancel");

  let keyBuffer = "";
  let mathTypesetDone = false;
  let triggerClickCount = 0;
  let triggerResetTimer = null;

  function isUnlocked() {
    return document.body.classList.contains("unlocked");
  }

  function typesetMath() {
    if (mathTypesetDone) return;
    if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
      mathTypesetDone = true;
      window.MathJax.typesetPromise([interior]).catch(() => {
        mathTypesetDone = false;
      });
    }
  }

  function unlock(shouldScroll) {
    if (isUnlocked()) return;
    document.body.classList.add("unlocked");
    interior.hidden = false;

    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch (_) {
      // Ignore storage errors in restricted browsing modes
    }

    typesetMath();

    if (shouldScroll) {
      requestAnimationFrame(() => {
        interior.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function lock() {
    document.body.classList.remove("unlocked");
    interior.hidden = true;
    keyBuffer = "";

    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // Ignore storage errors
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openModal() {
    secretInput.value = "";
    secretFeedback.textContent = "";
    modal.hidden = false;
    requestAnimationFrame(() => {
      secretInput.focus();
    });
  }

  function closeModal() {
    modal.hidden = true;
    secretFeedback.textContent = "";
    modalCard.classList.remove("shake");
  }

  function rejectAttempt() {
    secretFeedback.textContent = "Nothing stirs.";
    modalCard.classList.remove("shake");
    // Trigger reflow so the animation replays cleanly
    void modalCard.offsetWidth;
    modalCard.classList.add("shake");
    secretInput.select();
  }

  // Desktop: type the secret word anywhere on the page
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
      return;
    }

    if (isUnlocked() || !modal.hidden) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (event.key.length === 1) {
      keyBuffer = (keyBuffer + event.key.toLowerCase()).slice(-32);
      if (keyBuffer.endsWith(SECRET_WORD.toLowerCase())) {
        keyBuffer = "";
        unlock(true);
      }
    }
  });

  // Mobile (and mouse): tap/click "wannabe" three times to open the secret-word prompt
  mobileTrigger.addEventListener("click", () => {
    if (isUnlocked()) {
      interior.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    triggerClickCount += 1;
    clearTimeout(triggerResetTimer);

    if (triggerClickCount >= TRIGGER_CLICKS_REQUIRED) {
      triggerClickCount = 0;
      openModal();
    } else {
      triggerResetTimer = setTimeout(() => {
        triggerClickCount = 0;
      }, TRIGGER_WINDOW_MS);
    }
  });

  secretForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const attempt = secretInput.value.trim().toLowerCase();
    if (attempt === SECRET_WORD.toLowerCase()) {
      closeModal();
      unlock(true);
    } else {
      rejectAttempt();
    }
  });

  modalCancel.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  returnBtn.addEventListener("click", lock);

  // Restore unlocked state for the current tab session if already unlocked
  try {
    if (sessionStorage.getItem(STORAGE_KEY) === "1") {
      unlock(false);
    }
  } catch (_) {
    // Ignore storage errors
  }

  // Ensure MathJax typesets hidden content if MathJax finishes loading after unlock
  window.addEventListener("load", () => {
    if (isUnlocked()) {
      typesetMath();
    }
  });
})();

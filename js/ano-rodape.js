document.querySelectorAll("[data-ano-atual]").forEach((alvo) => {
  alvo.textContent = String(new Date().getFullYear());
});

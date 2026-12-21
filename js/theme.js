// thems.js

(() => {
  const storageKey = "dashboard-theme";
  const readTheme = () => {
    try { return localStorage.getItem(storageKey) === "dark"; }
    catch (error) { return false; }
  };
  const applyTheme = dark => {
    document.documentElement.classList.toggle("dark-theme", dark);
    document.body.classList.toggle("dark-theme", dark);
    document.querySelectorAll("[data-theme-toggle]").forEach(button => {
      const label = button.querySelector(".theme-label");
      const symbol = button.querySelector(".theme-symbol");
      if (label) label.textContent = dark ? "حالت روشن" : "حالت تاریک";
      if (symbol) symbol.textContent = dark ? "☀" : "☾";
      button.setAttribute("aria-pressed", String(dark));
    });
  };
  applyTheme(readTheme());
  document.querySelectorAll("[data-theme-toggle]").forEach(button => {
    button.addEventListener("click", () => {
      const dark = !document.documentElement.classList.contains("dark-theme");
      try { localStorage.setItem(storageKey, dark ? "dark" : "light"); } catch (error) {}
      applyTheme(dark);
    });
  });
  window.addEventListener("storage", event => {
    if (event.key === storageKey) applyTheme(event.newValue === "dark");
  });
})();
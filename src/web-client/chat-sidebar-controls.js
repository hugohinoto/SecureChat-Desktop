(() => {
  "use strict";
  const key = "securechat.chatSidebarCollapsed";
  const apply = (collapsed) => {
    const shell = document.querySelector(".app-shell");
    const toggle = document.getElementById("sidebar-collapse-toggle");
    if (!shell || !toggle) return;
    shell.classList.toggle("chat-sidebar-collapsed", collapsed);
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.setAttribute("aria-label", collapsed ? "サイドバーを展開" : "サイドバーを折りたたむ");
    toggle.title = collapsed ? "サイドバーを展開" : "サイドバーを折りたたむ";
    toggle.textContent = collapsed ? "»" : "«";
  };
  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("sidebar-collapse-toggle");
    if (!toggle) return;
    let collapsed = false;
    try { collapsed = localStorage.getItem(key) === "true"; } catch {}
    apply(collapsed);
    toggle.addEventListener("click", () => {
      collapsed = !document.querySelector(".app-shell")?.classList.contains("chat-sidebar-collapsed");
      apply(collapsed);
      try { localStorage.setItem(key, String(collapsed)); } catch {}
    });
  }, { once: true });
})();

(() => {
  const body = document.body;
  if (!body || body.dataset.workspaceSidebarReady === "true") return;
  body.dataset.workspaceSidebarReady = "true";

  const currentPath = window.location.pathname.replace(/\/$/, "") || "/";\n  const currentFile = currentPath.split("/").pop();
  const localFile = window.location.protocol === "file:";
  const route = (web, local) => localFile ? local : web;
  const links = [
    { href: route("/", "index.html"), label: "チャット", icon: "▣", paths: ["/", "/index.html"], files: ["index.html"] },
    { href: route("/secure-drop.html", "secure-drop.html"), label: "SecureDrop", icon: "⇧", paths: ["/secure-drop.html"], files: ["secure-drop.html"] },
    { href: route("/admin", "admin.html"), label: "管理者コンソール", icon: "⚙", paths: ["/admin", "/admin.html"], files: ["admin.html"] },
    { href: route("/bug-report", "bug-report.html"), label: "バグ報告・不具合連絡", icon: "⚑", paths: ["/bug-report", "/bug-report.html"], files: ["bug-report.html"] }
  ];

  const layout = document.createElement("div");
  layout.className = "workspace-sidebar-layout";
  const sidebar = document.createElement("aside");
  sidebar.className = "workspace-sidebar";
  sidebar.setAttribute("aria-label", "SecureChatワークスペース");

  const brand = document.createElement("a");
  brand.className = "workspace-sidebar-brand";
  brand.href = route("/", "index.html");
  brand.innerHTML = '<span class="workspace-sidebar-mark" aria-hidden="true">S</span><span><strong>SecureChat</strong><small>PRIVATE WORKSPACE</small></span>';
  sidebar.append(brand);

  const label = document.createElement("div");
  label.className = "workspace-sidebar-label";
  label.textContent = "WORKSPACE";
  sidebar.append(label);

  const nav = document.createElement("nav");
  nav.className = "workspace-sidebar-nav";
  nav.setAttribute("aria-label", "ワークスペース");
  for (const item of links) {
    const link = document.createElement("a");
    link.className = "workspace-sidebar-link";
    link.href = item.href;
    if (item.paths.includes(currentPath) || item.files.includes(currentFile)) link.setAttribute("aria-current", "page");
    const icon = document.createElement("span");
    icon.className = "workspace-sidebar-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = item.icon;
    link.append(icon, document.createTextNode(item.label));
    nav.append(link);
  }
  sidebar.append(nav);

  const footer = document.createElement("div");
  footer.className = "workspace-sidebar-footer";
  footer.textContent = "SECURECHAT LAB · PRIVATE WORKSPACE";
  sidebar.append(footer);

  const content = document.createElement("div");
  content.className = "workspace-sidebar-content";
  while (body.firstChild) content.append(body.firstChild);
  layout.append(sidebar, content);
  body.append(layout);
})();

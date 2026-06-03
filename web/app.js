(function () {
  const data = window.KNOWLEDGE_BASE;
  const state = {
    query: "",
    activeDocId: ""
  };

  const searchInput = document.getElementById("searchInput");
  const categoryList = document.getElementById("categoryList");
  const homeView = document.getElementById("homeView");
  const documentView = document.getElementById("documentView");
  const documentPath = document.getElementById("documentPath");
  const documentTitle = document.getElementById("documentTitle");
  const documentSummary = document.getElementById("documentSummary");
  const documentSource = document.getElementById("documentSource");
  const documentBody = document.getElementById("documentBody");
  const documentOutline = document.getElementById("documentOutline");
  const pageTitle = document.getElementById("pageTitle");
  const goHomeButton = document.getElementById("goHomeButton");
  const mobileToggle = document.getElementById("mobileToggle");
  const sidebarPanel = document.getElementById("sidebarPanel");

  const categoryTitleById = new Map(data.categories.map((category) => [category.id, category.title]));

  function formatDate(isoDate) {
    return new Intl.DateTimeFormat("zh-CN", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(isoDate));
  }

  function getFilteredDocuments() {
    const query = state.query.trim().toLowerCase();
    if (!query) {
      return data.documents;
    }

    return data.documents.filter((document) => {
      return [document.title, document.summary, document.category, document.searchText]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }

  function getDocumentById(id) {
    return data.documents.find((document) => document.id === id);
  }

  function groupDocuments(documents) {
    return data.categories
      .map((category) => ({
        ...category,
        documents: documents.filter((document) => document.category === category.id)
      }))
      .filter((category) => category.documents.length);
  }

  function renderSidebar() {
    const groups = groupDocuments(getFilteredDocuments());

    if (!groups.length) {
      categoryList.innerHTML = '<div class="empty-state">没有找到匹配的文档，可以换个关键词试试。</div>';
      return;
    }

    categoryList.innerHTML = groups
      .map((group) => {
        const links = group.documents
          .map((document) => {
            const activeClass = document.id === state.activeDocId ? "active" : "";
            return `
              <a class="doc-link ${activeClass}" href="#doc=${encodeURIComponent(document.id)}">
                ${document.title}
              </a>
            `;
          })
          .join("");

        return `
          <section class="category-card">
            <h3 class="category-title">
              <span>${group.title}</span>
              <span class="category-count">${group.documents.length} 篇</span>
            </h3>
            <div class="doc-links">${links}</div>
          </section>
        `;
      })
      .join("");
  }

  function renderHome() {
    const filteredDocuments = getFilteredDocuments();
    const featuredDocs = filteredDocuments.slice(0, 4);
    const categories = groupDocuments(filteredDocuments);
    const primaryDocs = [
      "03-产品与方案/01-产品模块地图.md",
      "04-销售与转化/01-销售漏斗SOP.md",
      "05-实施与交付/01-门店上线实施SOP.md",
      "06-客户成功与续费/01-续费与升购运营SOP.md"
    ]
      .map(getDocumentById)
      .filter(Boolean);

    homeView.innerHTML = `
      <section class="home-hero">
        <div class="hero-panel">
          <p class="eyebrow">Beauty SaaS Command Center</p>
          <h3>美业软件公司的运营系统。</h3>
          <p>
            用一个清晰、可搜索、可复盘的知识中台，把产品方案、销售转化、实施交付和续费增长放进同一套工作流。
          </p>
          <div class="hero-actions">
            ${primaryDocs
              .slice(0, 2)
              .map(
                (document, index) => `
                  <a class="${index === 0 ? "primary-action" : "secondary-action"}" href="#doc=${encodeURIComponent(document.id)}">
                    ${index === 0 ? "查看产品地图" : "进入销售 SOP"}
                  </a>
                `
              )
              .join("")}
          </div>
          <div class="stat-grid">
            <div class="stat-card">
              <strong>${filteredDocuments.length}</strong>
              <span>当前可浏览文档</span>
            </div>
            <div class="stat-card">
              <strong>${categories.length}</strong>
              <span>业务主题分区</span>
            </div>
            <div class="stat-card">
              <strong>${data.stats.totalSops}</strong>
              <span>标准流程文档</span>
            </div>
          </div>
        </div>

        <div class="hero-visual" aria-label="知识中台系统视觉">
          <div class="device-shell">
            <div class="device-top">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <div class="device-screen">
              <div class="screen-column">
                <span class="screen-label">Pipeline</span>
                <strong>销售转化</strong>
                <div class="signal-row"><span></span><span></span><span></span></div>
              </div>
              <div class="screen-column">
                <span class="screen-label">Delivery</span>
                <strong>上线交付</strong>
                <div class="progress-line"><span style="width: 82%"></span></div>
                <div class="progress-line"><span style="width: 64%"></span></div>
                <div class="progress-line"><span style="width: 91%"></span></div>
              </div>
              <div class="screen-column">
                <span class="screen-label">Retention</span>
                <strong>续费增长</strong>
                <div class="metric-orbit">
                  <span>MRR</span>
                </div>
              </div>
            </div>
            <div class="device-caption">
              <span>Generated ${formatDate(data.generatedAt)}</span>
              <span>${data.stats.totalCategories} domains synced</span>
            </div>
          </div>
        </div>
      </section>

      <section class="quick-strip" aria-label="核心工作流">
        ${primaryDocs
          .map(
            (document) => `
              <a class="workflow-link" href="#doc=${encodeURIComponent(document.id)}">
                <span>${categoryTitleById.get(document.category) || document.category}</span>
                <strong>${document.title}</strong>
              </a>
            `
          )
          .join("")}
      </section>

      <section class="content-grid">
        <div class="section-block">
          <p class="eyebrow">Recommended</p>
          <h4>重点阅读</h4>
          <div class="search-results">
            ${featuredDocs
              .map(
                (document) => `
                  <a class="result-card" href="#doc=${encodeURIComponent(document.id)}">
                    <strong>${document.title}</strong>
                    <span>${document.summary}</span>
                  </a>
                `
              )
              .join("")}
          </div>
        </div>

        <div class="section-block compact-block">
          <p class="eyebrow">Operating Rhythm</p>
          <h4>维护节奏</h4>
          <div class="roadmap-list">
            <div class="roadmap-item">
              <strong>每周</strong>
              <span>更新销售、运营、客服问题库和一线反馈。</span>
            </div>
            <div class="roadmap-item">
              <strong>每月</strong>
              <span>刷新产品方案、客户案例和经营指标看板。</span>
            </div>
            <div class="roadmap-item">
              <strong>每季度</strong>
              <span>做全库归档、去重和跨部门复盘。</span>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block">
        <p class="eyebrow">Domains</p>
        <h4>业务主题总览</h4>
        <div class="category-grid">
          ${categories
            .map((category) => {
              const firstDoc = category.documents[0];
              return `
                <a class="category-tile" href="#doc=${encodeURIComponent(firstDoc.id)}">
                  <strong>${category.title}</strong>
                  <span>${category.documents.length} 篇文档，覆盖 ${firstDoc.title} 等主题。</span>
                </a>
              `;
            })
            .join("")}
        </div>
      </section>
    `;
  }

  function renderDocument(document) {
    homeView.classList.add("hidden");
    documentView.classList.remove("hidden");

    pageTitle.textContent = document.title;
    documentPath.textContent = `${categoryTitleById.get(document.category) || document.category} / ${document.path}`;
    documentTitle.textContent = document.title;
    documentSummary.textContent = document.summary;
    documentSource.href = `../${document.path}`;
    documentBody.innerHTML = document.html;

    const outlineItems = document.sections.filter((section) => section.level >= 2);
    documentOutline.innerHTML = outlineItems.length
      ? `
        <h4>目录</h4>
        ${outlineItems
          .map(
            (section) => `
              <a class="outline-link level-${section.level}" href="#${section.id}">
                ${section.text}
              </a>
            `
          )
          .join("")}
      `
      : `
        <h4>目录</h4>
        <div class="empty-state">这篇文档暂时没有二级目录。</div>
      `;
  }

  function renderCurrentView() {
    renderSidebar();

    if (!state.activeDocId) {
      pageTitle.textContent = state.query ? "搜索结果" : "知识中台首页";
      documentView.classList.add("hidden");
      homeView.classList.remove("hidden");
      renderHome();
      return;
    }

    const currentDocument = getDocumentById(state.activeDocId);
    if (!currentDocument) {
      state.activeDocId = "";
      renderCurrentView();
      return;
    }

    renderDocument(currentDocument);
  }

  function syncStateWithHash() {
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const nextDocId = params.get("doc") || "";

    state.activeDocId = nextDocId;
    renderCurrentView();
  }

  function closeMobileMenu() {
    sidebarPanel.classList.remove("open");
    mobileToggle.setAttribute("aria-expanded", "false");
  }

  searchInput.addEventListener("input", (event) => {
    state.query = event.target.value;
    if (state.activeDocId && !getFilteredDocuments().some((document) => document.id === state.activeDocId)) {
      state.activeDocId = "";
      window.location.hash = "";
      return;
    }
    renderCurrentView();
  });

  goHomeButton.addEventListener("click", () => {
    state.activeDocId = "";
    window.location.hash = "";
  });

  mobileToggle.addEventListener("click", () => {
    const isOpen = sidebarPanel.classList.toggle("open");
    mobileToggle.setAttribute("aria-expanded", String(isOpen));
  });

  categoryList.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) {
      return;
    }
    closeMobileMenu();
  });

  documentOutline.addEventListener("click", (event) => {
    const link = event.target.closest(".outline-link");
    if (!link) {
      return;
    }

    event.preventDefault();
    const targetId = link.getAttribute("href").slice(1);
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  window.addEventListener("hashchange", syncStateWithHash);

  searchInput.value = state.query;
  syncStateWithHash();
})();

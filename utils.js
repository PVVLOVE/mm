/* ============================================================
   TrafegoMV - Controle de Estoque
   utils.js - Funções auxiliares reutilizáveis
   ============================================================ */

/**
 * Namespace de utilitários TrafegoMV
 */
const Utils = (function () {
  'use strict';

  /* ==========================================================
     FORMATAÇÃO
     ========================================================== */

  /**
   * Formata valor numérico como moeda brasileira (R$)
   * @param {number} valor
   * @returns {string}
   */
  function formatCurrency(valor) {
    const num = parseFloat(valor) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  /**
   * Formata data ISO ou YYYY-MM-DD para DD/MM/YYYY
   * @param {string} data
   * @returns {string}
   */
  function formatDate(data) {
    if (!data) return '-';
    const d = new Date(data.includes('T') ? data : data + 'T00:00:00');
    if (isNaN(d.getTime())) return data;
    return d.toLocaleDateString('pt-BR');
  }

  /**
   * Formata data e hora completas
   * @param {string} data - YYYY-MM-DD
   * @param {string} hora - HH:MM:SS
   * @returns {string}
   */
  function formatDateTime(data, hora) {
    if (!data) return '-';
    const dt = data + (hora ? 'T' + hora : 'T00:00:00');
    const d = new Date(dt);
    if (isNaN(d.getTime())) return data + (hora ? ' ' + hora : '');
    return d.toLocaleString('pt-BR');
  }

  /**
   * Formata hora HH:MM:SS para HH:MM
   * @param {string} hora
   * @returns {string}
   */
  function formatTime(hora) {
    if (!hora) return '-';
    return hora.substring(0, 5);
  }

  /**
   * Formata número com separador de milhar
   * @param {number} num
   * @returns {string}
   */
  function formatNumber(num) {
    return (parseInt(num) || 0).toLocaleString('pt-BR');
  }

  /**
   * Formata percentual
   * @param {number} valor
   * @returns {string}
   */
  function formatPercent(valor) {
    return (parseFloat(valor) || 0).toFixed(1) + '%';
  }

  /* ==========================================================
     TOAST (Notificações)
     ========================================================== */

  let toastContainer = null;

  /**
   * Obtém ou cria container de toasts
   * @returns {HTMLElement}
   */
  function _getToastContainer() {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-container';
      document.body.appendChild(toastContainer);
    }
    return toastContainer;
  }

  /**
   * Exibe notificação toast
   * @param {string} message - Mensagem
   * @param {string} type - success|error|warning|info
   * @param {number} duration - Duração em ms
   */
  function showToast(message, type, duration) {
    type = type || 'info';
    duration = duration || 3500;

    const icons = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };

    const container = _getToastContainer();
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.innerHTML =
      '<span class="toast-icon">' + (icons[type] || icons.info) + '</span>' +
      '<span class="toast-message">' + escapeHtml(message) + '</span>' +
      '<button class="toast-close" aria-label="Fechar">&times;</button>';

    container.appendChild(toast);

    const close = function () {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    };

    toast.querySelector('.toast-close').addEventListener('click', close);
    setTimeout(close, duration);
  }

  /* ==========================================================
     LOADER
     ========================================================== */

  let loaderOverlay = null;

  /**
   * Exibe loader de carregamento
   * @param {string} text - Texto opcional
   */
  function showLoader(text) {
    if (!loaderOverlay) {
      loaderOverlay = document.createElement('div');
      loaderOverlay.className = 'loader-overlay';
      loaderOverlay.innerHTML =
        '<div class="loader-content">' +
        '<div class="loader-spinner"></div>' +
        '<div class="loader-text"></div>' +
        '</div>';
      document.body.appendChild(loaderOverlay);
    }
    loaderOverlay.querySelector('.loader-text').textContent = text || 'Carregando...';
    loaderOverlay.classList.add('active');
  }

  /**
   * Oculta loader de carregamento
   */
  function hideLoader() {
    if (loaderOverlay) {
      loaderOverlay.classList.remove('active');
    }
  }

  /* ==========================================================
     MODAL
     ========================================================== */

  /**
   * Exibe modal genérico
   * @param {Object} options - Opções do modal
   * @returns {Promise<boolean>} Resolve true se confirmado
   */
  function showModal(options) {
    return new Promise(function (resolve) {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';

      const sizeClass = options.size === 'lg' ? ' modal-lg' : '';
      const footerButtons = options.footerButtons || [
        { label: 'Cancelar', class: 'btn-secondary', action: 'cancel' },
        { label: options.confirmText || 'Confirmar', class: options.confirmClass || 'btn-primary', action: 'confirm' }
      ];

      let footerHtml = '';
      footerButtons.forEach(function (btn) {
        footerHtml += '<button class="btn ' + btn.class + '" data-action="' + btn.action + '">' + escapeHtml(btn.label) + '</button>';
      });

      overlay.innerHTML =
        '<div class="modal' + sizeClass + '">' +
        '<div class="modal-header">' +
        '<h3 class="modal-title">' + escapeHtml(options.title || '') + '</h3>' +
        '<button class="modal-close" aria-label="Fechar">&times;</button>' +
        '</div>' +
        '<div class="modal-body">' + (options.body || '') + '</div>' +
        (options.hideFooter ? '' : '<div class="modal-footer">' + footerHtml + '</div>') +
        '</div>';

      document.body.appendChild(overlay);
      requestAnimationFrame(function () { overlay.classList.add('active'); });

      function close(result) {
        overlay.classList.remove('active');
        setTimeout(function () {
          if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }, 200);
        resolve(result);
      }

      overlay.querySelector('.modal-close').addEventListener('click', function () { close(false); });
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) close(false);
      });

      overlay.querySelectorAll('[data-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const action = btn.getAttribute('data-action');
          if (action === 'confirm') {
            if (options.onConfirm) {
              const result = options.onConfirm();
              if (result === false) return;
            }
            close(true);
          } else {
            close(false);
          }
        });
      });
    });
  }

  /**
   * Exibe modal de confirmação
   * @param {string} message - Mensagem
   * @param {string} title - Título
   * @returns {Promise<boolean>}
   */
  function confirm(message, title) {
    return showModal({
      title: title || 'Confirmação',
      body: '<p style="font-size:1rem;line-height:1.6;">' + escapeHtml(message) + '</p>',
      confirmText: 'Sim, confirmar',
      confirmClass: 'btn-danger'
    });
  }

  /* ==========================================================
     VALIDAÇÃO
     ========================================================== */

  /**
   * Valida campos obrigatórios de um formulário
   * @param {HTMLFormElement} form
   * @param {Array<string>} fields - Nomes dos campos obrigatórios
   * @returns {boolean}
   */
  function validateForm(form, fields) {
    let valid = true;
    fields.forEach(function (name) {
      const el = form.querySelector('[name="' + name + '"]');
      if (!el) return;
      const value = el.value.trim();
      const group = el.closest('.form-group');
      const existingError = group ? group.querySelector('.form-error') : null;

      if (existingError) existingError.remove();
      el.classList.remove('error');

      if (!value) {
        valid = false;
        el.classList.add('error');
        if (group) {
          const err = document.createElement('div');
          err.className = 'form-error';
          err.textContent = 'Campo obrigatório';
          group.appendChild(err);
        }
      }
    });
    return valid;
  }

  /**
   * Valida se valor é numérico positivo
   * @param {*} value
   * @returns {boolean}
   */
  function isPositiveNumber(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
  }

  /**
   * Valida se valor é numérico não negativo
   * @param {*} value
   * @returns {boolean}
   */
  function isNonNegativeNumber(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0;
  }

  /* ==========================================================
     MÁSCARAS
     ========================================================== */

  /**
   * Aplica máscara de moeda em input
   * @param {HTMLInputElement} input
   */
  function maskCurrency(input) {
    input.addEventListener('input', function () {
      let value = input.value.replace(/\D/g, '');
      value = (parseInt(value) / 100).toFixed(2);
      if (isNaN(value) || value === 'NaN') value = '0.00';
      input.value = value;
    });
  }

  /**
   * Aplica máscara de número inteiro
   * @param {HTMLInputElement} input
   */
  function maskInteger(input) {
    input.addEventListener('input', function () {
      input.value = input.value.replace(/\D/g, '');
    });
  }

  /**
   * Converte valor mascarado de moeda para número
   * @param {string} value
   * @returns {number}
   */
  function parseCurrency(value) {
    if (typeof value === 'number') return value;
    return parseFloat(String(value).replace(',', '.')) || 0;
  }

  /* ==========================================================
     DOWNLOAD / UPLOAD
     ========================================================== */

  /**
   * Faz download de arquivo
   * @param {string} content - Conteúdo do arquivo
   * @param {string} filename - Nome do arquivo
   * @param {string} type - MIME type
   */
  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type: type || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Abre seletor de arquivo e retorna conteúdo
   * @param {string} accept - Tipos aceitos
   * @returns {Promise<string>}
   */
  function uploadFile(accept) {
    return new Promise(function (resolve, reject) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept || '.json,application/json';
      input.addEventListener('change', function () {
        const file = input.files[0];
        if (!file) { reject(new Error('Nenhum arquivo selecionado.')); return; }
        const reader = new FileReader();
        reader.onload = function (e) { resolve(e.target.result); };
        reader.onerror = function () { reject(new Error('Erro ao ler arquivo.')); };
        reader.readAsText(file);
      });
      input.click();
    });
  }

  /**
   * Converte arquivo de imagem para Base64
   * @param {File} file
   * @returns {Promise<string>}
   */
  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('Arquivo não informado.')); return; }
      if (!file.type.startsWith('image/')) {
        reject(new Error('Selecione um arquivo de imagem.'));
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error('Imagem muito grande. Máximo 2MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = function (e) { resolve(e.target.result); };
      reader.onerror = function () { reject(new Error('Erro ao ler imagem.')); };
      reader.readAsDataURL(file);
    });
  }

  /* ==========================================================
     PESQUISA
     ========================================================== */

  /**
   * Filtra array por termo de busca em múltiplos campos
   * @param {Array} items
   * @param {string} termo
   * @param {Array<string>} campos
   * @returns {Array}
   */
  function searchItems(items, termo, campos) {
    if (!termo || !termo.trim()) return items;
    const t = termo.toLowerCase().trim();
    return items.filter(function (item) {
      return campos.some(function (campo) {
        const val = item[campo];
        return val && String(val).toLowerCase().includes(t);
      });
    });
  }

  /**
   * Configura pesquisa instantânea em input
   * @param {HTMLInputElement} input
   * @param {Function} callback - Função chamada com o termo
   */
  function setupInstantSearch(input, callback) {
    let timeout;
    input.addEventListener('input', function () {
      clearTimeout(timeout);
      timeout = setTimeout(function () {
        callback(input.value);
      }, 200);
    });
  }

  /* ==========================================================
     IMPRESSÃO
     ========================================================== */

  /**
   * Imprime a página ou elemento específico
   * @param {string} selector - Seletor CSS opcional
   */
  function printPage(selector) {
    if (selector) {
      const el = document.querySelector(selector);
      if (!el) { window.print(); return; }
      const printWindow = window.open('', '_blank');
      printWindow.document.write('<html><head><title>Impressão</title>');
      printWindow.document.write('<link rel="stylesheet" href="style.css">');
      printWindow.document.write('</head><body>');
      printWindow.document.write(el.innerHTML);
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.onload = function () {
        printWindow.print();
        printWindow.close();
      };
    } else {
      window.print();
    }
  }

  /**
   * Salva conteúdo como PDF (via impressão do navegador)
   * @param {string} title - Título do documento
   */
  function savePDF(title) {
    const originalTitle = document.title;
    document.title = title || 'TrafegoMV - Relatório';
    window.print();
    document.title = originalTitle;
    showToast('Selecione "Salvar como PDF" na janela de impressão.', 'info', 5000);
  }

  /* ==========================================================
     TEMA
     ========================================================== */

  /**
   * Aplica tema claro ou escuro
   * @param {string} tema - 'light' ou 'dark'
   */
  function applyTheme(tema) {
    document.documentElement.setAttribute('data-theme', tema);
    DB.saveConfig({ tema: tema });

    const toggleBtn = document.querySelector('.theme-toggle');
    if (toggleBtn) {
      toggleBtn.textContent = tema === 'dark' ? '☀️' : '🌙';
      toggleBtn.title = tema === 'dark' ? 'Tema Claro' : 'Tema Escuro';
    }
  }

  /**
   * Alterna entre tema claro e escuro
   */
  function toggleTheme() {
    const config = DB.getConfig();
    const novoTema = config.tema === 'dark' ? 'light' : 'dark';
    applyTheme(novoTema);
  }

  /**
   * Inicializa tema salvo
   */
  function initTheme() {
    const config = DB.getConfig();
    applyTheme(config.tema || 'light');
  }

  /* ==========================================================
     HTML / SEGURANÇA
     ========================================================== */

  /**
   * Escapa HTML para prevenir XSS
   * @param {string} str
   * @returns {string}
   */
  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ==========================================================
     BADGES / STATUS
     ========================================================== */

  /**
   * Retorna badge HTML de status de estoque
   * @param {Object} produto
   * @returns {string}
   */
  function getEstoqueBadge(produto) {
    if (produto.quantidade <= 0) {
      return '<span class="badge badge-danger">Sem estoque</span>';
    }
    if (DB.isEstoqueBaixo(produto)) {
      return '<span class="badge badge-warning">Estoque baixo</span>';
    }
    return '<span class="badge badge-success">OK</span>';
  }

  /**
   * Retorna badge HTML de tipo de movimentação
   * @param {string} tipo
   * @returns {string}
   */
  function getMovimentacaoBadge(tipo) {
    const map = {
      entrada: '<span class="badge badge-success">Entrada</span>',
      saida: '<span class="badge badge-warning">Saída</span>',
      ajuste: '<span class="badge badge-info">Ajuste</span>',
      venda: '<span class="badge badge-primary">Venda</span>'
    };
    return map[tipo] || '<span class="badge badge-secondary">' + escapeHtml(tipo) + '</span>';
  }

  /**
   * Retorna label de forma de pagamento
   * @param {string} forma
   * @returns {string}
   */
  function getFormaPagamentoLabel(forma) {
    const map = {
      dinheiro: '💵 Dinheiro',
      pix: '📱 PIX',
      debito: '💳 Débito',
      credito: '💳 Crédito',
      outro: '🔄 Outro'
    };
    return map[forma] || forma;
  }

  /**
   * Retorna placeholder de foto do produto
   * @param {Object} produto
   * @param {string} className
   * @returns {string}
   */
  function getProductPhoto(produto, className) {
    className = className || 'product-thumb';
    if (produto && produto.foto) {
      return '<img src="' + produto.foto + '" alt="' + escapeHtml(produto.nome) + '" class="' + className + '">';
    }
    return '<div class="' + className + '" style="display:flex;align-items:center;justify-content:center;font-size:1.2rem;color:var(--text-muted);">📦</div>';
  }

  /* ==========================================================
     LAYOUT / NAVEGAÇÃO
     ========================================================== */

  /**
   * Renderiza sidebar com navegação
   * @param {string} activePage - Página ativa
   * @returns {string} HTML da sidebar
   */
  function renderSidebar(activePage) {
    const links = [
      { href: 'index.html', icon: '🏠', label: 'Início', page: 'dashboard' },
      { href: 'produtos.html', icon: '➕', label: 'Produtos', page: 'produtos' },
      { href: 'vender.html', icon: '🛒', label: 'Vender', page: 'vender' },
      { href: 'resumo.html', icon: '📊', label: 'Resumo', page: 'resumo' }
    ];

    let navHtml = '';
    links.forEach(function (link) {
      const active = link.page === activePage ? ' active' : '';
      navHtml += '<a href="' + link.href + '" class="nav-link' + active + '">' +
        '<span class="nav-icon">' + link.icon + '</span>' +
        '<span>' + link.label + '</span></a>';
    });

    return '<aside class="sidebar" id="sidebar">' +
      '<div class="sidebar-header">' +
      '<div class="sidebar-logo">' +
      '<div class="sidebar-logo-icon">🏪</div>' +
      '<div class="sidebar-logo-text">' +
      '<h1>TrafegoMV</h1>' +
      '<span>Controle de Estoque</span>' +
      '</div></div></div>' +
      '<nav class="sidebar-nav">' +
      '<div class="nav-section-title">Menu Principal</div>' +
      navHtml +
      '</nav>' +
      '<div class="sidebar-footer">' +
      '<small style="color:var(--text-sidebar-muted);">Versão 1.0 • Offline</small>' +
      '</div></aside>' +
      '<div class="sidebar-overlay" id="sidebarOverlay"></div>';
  }

  /**
   * Renderiza topbar
   * @param {string} title - Título da página
   * @param {string} subtitle - Subtítulo opcional
   * @returns {string} HTML da topbar
   */
  function renderTopbar(title, subtitle) {
    return '<header class="topbar">' +
      '<div class="topbar-left">' +
      '<button class="menu-toggle" id="menuToggle" aria-label="Menu">☰</button>' +
      '<div>' +
      '<h2 class="page-title">' + escapeHtml(title) + '</h2>' +
      (subtitle ? '<p class="page-subtitle">' + escapeHtml(subtitle) + '</p>' : '') +
      '</div></div>' +
      '<div class="topbar-right">' +
      '<button class="theme-toggle" id="themeToggle" title="Alternar Tema">🌙</button>' +
      '</div></header>';
  }

  /**
   * Inicializa layout comum (sidebar, topbar, tema, menu mobile)
   * @param {string} activePage
   * @param {string} title
   * @param {string} subtitle
   */
  function initLayout(activePage, title, subtitle) {
    const layoutEl = document.getElementById('app');
    if (!layoutEl) return;

    layoutEl.innerHTML =
      renderSidebar(activePage) +
      '<div class="main-content">' +
      renderTopbar(title, subtitle) +
      '<div class="page-content" id="pageContent"></div>' +
      '</div>';

    initTheme();

    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', function () {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
      });
    }

    if (overlay) {
      overlay.addEventListener('click', function () {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
      });
    }

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', toggleTheme);
    }
  }

  /* ==========================================================
     GRÁFICOS (Canvas puro)
     ========================================================== */

  /**
   * Desenha gráfico de barras no canvas
   * @param {HTMLCanvasElement} canvas
   * @param {Object} data - { labels, values }
   * @param {Object} options - Opções visuais
   */
  function drawBarChart(canvas, data, options) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 20, bottom: 50, left: 50 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    ctx.clearRect(0, 0, w, h);

    const labels = data.labels || [];
    const values = data.values || [];
    if (labels.length === 0) {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#94a3b8';
      ctx.font = '14px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sem dados para exibir', w / 2, h / 2);
      return;
    }

    const maxVal = Math.max(...values, 1);
    const barWidth = chartW / labels.length * 0.6;
    const gap = chartW / labels.length;
    const color = options.color || '#2563eb';

    // Eixo Y
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, padding.top + chartH);
    ctx.lineTo(padding.left + chartW, padding.top + chartH);
    ctx.stroke();

    // Barras
    labels.forEach(function (label, i) {
      const barH = (values[i] / maxVal) * chartH;
      const x = padding.left + gap * i + (gap - barWidth) / 2;
      const y = padding.top + chartH - barH;

      ctx.fillStyle = color;
      ctx.beginPath();
      const radius = 4;
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barWidth - radius, y);
      ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + radius);
      ctx.lineTo(x + barWidth, y + barH);
      ctx.lineTo(x, y + barH);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.fill();

      // Label
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim() || '#64748b';
      ctx.font = '11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(x + barWidth / 2, padding.top + chartH + 14);
      ctx.rotate(-0.4);
      const shortLabel = label.length > 10 ? label.substr(0, 10) + '..' : label;
      ctx.fillText(shortLabel, 0, 0);
      ctx.restore();
    });
  }

  /**
   * Desenha gráfico de linhas no canvas
   * @param {HTMLCanvasElement} canvas
   * @param {Object} data - { labels, values }
   * @param {Object} options
   */
  function drawLineChart(canvas, data, options) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    ctx.clearRect(0, 0, w, h);

    const labels = data.labels || [];
    const values = data.values || [];
    if (labels.length === 0) {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#94a3b8';
      ctx.font = '14px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sem dados para exibir', w / 2, h / 2);
      return;
    }

    const maxVal = Math.max(...values, 1);
    const color = options.color || '#16a34a';
    const stepX = chartW / (labels.length - 1 || 1);

    // Grid
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartW, y);
      ctx.stroke();
    }

    // Linha
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    values.forEach(function (val, i) {
      const x = padding.left + stepX * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Pontos
    values.forEach(function (val, i) {
      const x = padding.left + stepX * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Labels
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim() || '#64748b';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    labels.forEach(function (label, i) {
      const x = padding.left + stepX * i;
      ctx.fillText(label, x, padding.top + chartH + 20);
    });
  }

  /**
   * Desenha gráfico de pizza no canvas
   * @param {HTMLCanvasElement} canvas
   * @param {Object} data - { labels, values }
   */
  function drawPieChart(canvas, data) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    const labels = data.labels || [];
    const values = data.values || [];
    if (labels.length === 0) {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#94a3b8';
      ctx.font = '14px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sem dados para exibir', w / 2, h / 2);
      return;
    }

    const total = values.reduce(function (a, b) { return a + b; }, 0);
    if (total === 0) return;

    const colors = ['#2563eb', '#16a34a', '#ca8a04', '#dc2626', '#0891b2', '#7c3aed', '#db2777', '#ea580c'];
    const cx = w * 0.35;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.3;
    let startAngle = -Math.PI / 2;

    values.forEach(function (val, i) {
      const sliceAngle = (val / total) * Math.PI * 2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fill();
      startAngle += sliceAngle;
    });

    // Legenda
    let legendY = 20;
    labels.forEach(function (label, i) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(w * 0.62, legendY, 12, 12);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim() || '#0f172a';
      ctx.font = '12px Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      const shortLabel = label.length > 14 ? label.substr(0, 14) + '..' : label;
      ctx.fillText(shortLabel + ' (' + values[i] + ')', w * 0.62 + 18, legendY + 10);
      legendY += 22;
    });
  }

  /* ==========================================================
     ORDENAÇÃO
     ========================================================== */

  /**
   * Ordena array por campo
   * @param {Array} items
   * @param {string} field
   * @param {string} direction - 'asc' ou 'desc'
   * @returns {Array}
   */
  function sortItems(items, field, direction) {
    const sorted = [...items];
    sorted.sort(function (a, b) {
      let valA = a[field];
      let valB = b[field];

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return direction === 'asc' ? -1 : 1;
      if (valA > valB) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }

  /**
   * Obtém data de hoje formatada YYYY-MM-DD
   * @returns {string}
   */
  function getToday() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  /* ==========================================================
     API PÚBLICA
     ========================================================== */
  return {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatTime,
    formatNumber,
    formatPercent,
    showToast,
    showLoader,
    hideLoader,
    showModal,
    confirm,
    validateForm,
    isPositiveNumber,
    isNonNegativeNumber,
    maskCurrency,
    maskInteger,
    parseCurrency,
    downloadFile,
    uploadFile,
    fileToBase64,
    searchItems,
    setupInstantSearch,
    printPage,
    savePDF,
    applyTheme,
    toggleTheme,
    initTheme,
    escapeHtml,
    getEstoqueBadge,
    getMovimentacaoBadge,
    getFormaPagamentoLabel,
    getProductPhoto,
    renderSidebar,
    renderTopbar,
    initLayout,
    drawBarChart,
    drawLineChart,
    drawPieChart,
    sortItems,
    getToday
  };
})();

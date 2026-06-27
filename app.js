/* ============================================================
   TrafegoMV - Controle de Estoque
   app.js - Dashboard simplificado
   ============================================================ */

(function () {
  'use strict';

  let eventsBound = false;

  document.addEventListener('DOMContentLoaded', function () {
    Utils.initLayout('dashboard', 'Início', 'O que você precisa fazer?');
    renderDashboard();
    setupEventListeners();
  });

  function renderDashboard() {
    const content = document.getElementById('pageContent');
    if (!content) return;

    const stats = DB.getDashboardStats();

    content.innerHTML =
      buildQuickActions() +
      buildStatsCards(stats) +
      buildEstoqueBaixo() +
      '<div class="filters-bar mt-2 no-print" style="justify-content:flex-end;">' +
      '<button class="btn btn-secondary btn-sm" id="btnExportBackup">💾 Backup</button>' +
      '<button class="btn btn-secondary btn-sm" id="btnImportBackup">📂 Restaurar</button>' +
      '</div>';

    content.classList.add('fade-in');
  }

  function buildQuickActions() {
    return '<div class="quick-actions">' +
      '<a href="produtos.html" class="quick-action-btn">' +
      '<span class="qa-icon">➕</span><span>Novo Produto</span></a>' +
      '<a href="vender.html" class="quick-action-btn">' +
      '<span class="qa-icon">🛒</span><span>Vender</span></a>' +
      '<a href="resumo.html" class="quick-action-btn">' +
      '<span class="qa-icon">📊</span><span>Resumo do Dia</span></a>' +
      '</div>';
  }

  function buildStatsCards(stats) {
    const cards = [
      { icon: '📦', label: 'Produtos', value: stats.totalProdutos, css: 'primary' },
      { icon: '💵', label: 'Vendas Hoje', value: Utils.formatCurrency(stats.faturamentoDia), css: 'success' },
      { icon: '🛍️', label: 'Itens Vendidos', value: stats.qtdVendidaHoje, css: 'info' },
      { icon: '⚠️', label: 'Estoque Baixo', value: stats.estoqueBaixo, css: stats.estoqueBaixo > 0 ? 'warning' : 'success' }
    ];

    let html = '<div class="stats-grid">';
    cards.forEach(function (card) {
      html += '<div class="stat-card">' +
        '<div class="stat-card-header">' +
        '<div class="stat-card-icon ' + card.css + '">' + card.icon + '</div></div>' +
        '<div class="stat-card-value">' + card.value + '</div>' +
        '<div class="stat-card-label">' + card.label + '</div></div>';
    });
    html += '</div>';
    return html;
  }

  function buildEstoqueBaixo() {
    const produtos = DB.getProdutosEstoqueBaixo();
    if (produtos.length === 0) return '';

    let rows = '';
    produtos.slice(0, 5).forEach(function (p) {
      rows += '<tr>' +
        '<td><strong>' + Utils.escapeHtml(p.nome) + '</strong></td>' +
        '<td class="text-danger font-bold">' + p.quantidade + ' un</td>' +
        '<td><a href="produtos.html" class="btn btn-sm btn-primary">Repor</a></td>' +
        '</tr>';
    });

    return '<div class="card">' +
      '<div class="card-header">' +
      '<h3 class="card-title">⚠️ Precisa Repor Estoque</h3>' +
      '<a href="produtos.html" class="btn btn-sm btn-outline">Ver produtos</a>' +
      '</div>' +
      '<div class="card-body no-padding">' +
      '<div class="table-wrapper"><table class="data-table">' +
      '<thead><tr><th>Produto</th><th>Restam</th><th></th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></div></div>';
  }

  function setupEventListeners() {
    if (eventsBound) return;
    eventsBound = true;

    document.addEventListener('click', function (e) {
      if (e.target.closest('#btnExportBackup')) exportBackup();
      if (e.target.closest('#btnImportBackup')) {
        document.getElementById('backupInput').click();
      }
    });

    const backupInput = document.getElementById('backupInput');
    if (backupInput) {
      backupInput.addEventListener('change', function () { importBackup(this); });
    }
  }

  function exportBackup() {
    try {
      const backup = DB.exportBackup();
      Utils.downloadFile(JSON.stringify(backup, null, 2), 'trafegomv_backup_' + Utils.getToday() + '.json');
      Utils.showToast('Backup salvo!', 'success');
    } catch (e) {
      Utils.showToast('Erro: ' + e.message, 'error');
    }
  }

  function importBackup(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async function (e) {
      try {
        const ok = await Utils.confirm('Substituir todos os dados?', 'Restaurar Backup');
        if (!ok) return;
        Utils.showLoader('Restaurando...');
        DB.importBackup(JSON.parse(e.target.result));
        Utils.hideLoader();
        Utils.showToast('Restaurado!', 'success');
        renderDashboard();
      } catch (err) {
        Utils.hideLoader();
        Utils.showToast('Erro: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
    input.value = '';
  }

})();

/* ============================================================
   TrafegoMV - Controle de Estoque
   resumo.js - Resumo diário simplificado
   ============================================================ */

(function () {
  'use strict';

  let dataSelecionada = Utils.getToday();
  let eventsBound = false;

  document.addEventListener('DOMContentLoaded', function () {
    Utils.initLayout('resumo', 'Resumo do Dia', 'Quanto vendeu hoje?');
    renderPage();
    setupEventListeners();
  });

  function renderPage() {
    const content = document.getElementById('pageContent');
    if (!content) return;

    const resumo = DB.getResumoDia(dataSelecionada);

    content.innerHTML =
      buildToolbar() +
      '<div id="printArea">' +
      buildPrintHeader(resumo) +
      buildStatsCards(resumo) +
      buildTabelaVendas(resumo) +
      '</div>';

    content.classList.add('fade-in');
  }

  function buildToolbar() {
    return '<div class="filters-bar no-print">' +
      '<div class="form-group" style="margin:0;">' +
      '<input type="date" class="form-input" id="inputData" value="' + dataSelecionada + '">' +
      '</div>' +
      '<div class="btn-group" style="margin-left:auto;">' +
      '<button class="btn btn-secondary" id="btnImprimir">🖨️ Imprimir</button>' +
      '</div></div>';
  }

  function buildPrintHeader(resumo) {
    return '<div class="print-header">' +
      '<h1>TrafegoMV - Vendas</h1>' +
      '<p>' + Utils.formatDate(resumo.data) + '</p></div>';
  }

  function buildStatsCards(resumo) {
    const cards = [
      { icon: '🧾', label: 'Vendas', value: resumo.qtdVendas, css: 'primary' },
      { icon: '📦', label: 'Itens Vendidos', value: resumo.qtdItens, css: 'info' },
      { icon: '💵', label: 'Total do Dia', value: Utils.formatCurrency(resumo.faturamento), css: 'success' }
    ];

    let html = '<div class="stats-grid">';
    cards.forEach(function (card) {
      html += '<div class="stat-card">' +
        '<div class="stat-card-icon ' + card.css + '">' + card.icon + '</div>' +
        '<div class="stat-card-value">' + card.value + '</div>' +
        '<div class="stat-card-label">' + card.label + '</div></div>';
    });
    html += '</div>';

    if (resumo.maisVendidos.length > 0) {
      html += '<div class="card mb-2"><div class="card-header"><h3 class="card-title">🏆 Mais Vendidos</h3></div><div class="card-body"><ul class="top-products-list">';
      resumo.maisVendidos.slice(0, 5).forEach(function (p, i) {
        html += '<li><div class="flex items-center">' +
          '<span class="top-rank">' + (i + 1) + '</span>' +
          '<strong>' + Utils.escapeHtml(p.nome) + '</strong></div>' +
          '<span class="font-bold">' + p.quantidade + ' un</span></li>';
      });
      html += '</ul></div></div>';
    }

    return html;
  }

  function buildTabelaVendas(resumo) {
    const vendas = resumo.vendas;
    let rows = '';

    if (vendas.length === 0) {
      rows = '<tr><td colspan="4" class="text-center text-muted">Nenhuma venda neste dia</td></tr>';
    } else {
      vendas.forEach(function (v) {
        const itens = v.itens.map(function (i) { return i.quantidade + 'x ' + i.nome; }).join(', ');
        rows += '<tr>' +
          '<td>' + Utils.formatTime(v.hora) + '</td>' +
          '<td><small>' + Utils.escapeHtml(itens) + '</small></td>' +
          '<td>' + Utils.getFormaPagamentoLabel(v.formaPagamento) + '</td>' +
          '<td class="font-bold">' + Utils.formatCurrency(v.total) + '</td></tr>';
      });
    }

    return '<div class="card">' +
      '<div class="card-header"><h3 class="card-title">🧾 Vendas (' + vendas.length + ')</h3></div>' +
      '<div class="card-body no-padding">' +
      '<div class="table-wrapper"><table class="data-table">' +
      '<thead><tr><th>Hora</th><th>Itens</th><th>Pagamento</th><th>Total</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></div></div>';
  }

  function setupEventListeners() {
    const inputData = document.getElementById('inputData');
    if (inputData && !inputData.dataset.bound) {
      inputData.dataset.bound = '1';
      inputData.addEventListener('change', function () {
        dataSelecionada = this.value;
        renderPage();
        setupEventListeners();
      });
    }

    if (eventsBound) return;
    eventsBound = true;

    document.addEventListener('click', function (e) {
      if (e.target.closest('#btnImprimir')) Utils.printPage('#printArea');
    });
  }

})();

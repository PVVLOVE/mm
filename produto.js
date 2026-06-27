/* ============================================================
   TrafegoMV - Controle de Estoque
   produto.js - Detalhe simplificado do produto
   ============================================================ */

(function () {
  'use strict';

  let produtoId = null;
  let produto = null;
  let eventsBound = false;

  document.addEventListener('DOMContentLoaded', function () {
    produtoId = new URLSearchParams(window.location.search).get('id');
    if (!produtoId) { window.location.href = 'produtos.html'; return; }

    produto = DB.getProdutoById(produtoId);
    if (!produto) {
      Utils.showToast('Produto não encontrado.', 'error');
      setTimeout(function () { window.location.href = 'produtos.html'; }, 1500);
      return;
    }

    Utils.initLayout('produtos', produto.nome, '');
    renderPage();
    setupEventListeners();
  });

  function renderPage() {
    produto = DB.getProdutoById(produtoId);
    const content = document.getElementById('pageContent');
    if (!content || !produto) return;

    const estoqueClass = produto.quantidade <= 0 ? 'danger' : (DB.isEstoqueBaixo(produto) ? 'warning' : 'success');

    content.innerHTML =
      '<div class="card mb-2">' +
      '<div class="card-body text-center" style="padding:32px;">' +
      '<div style="font-size:3rem;margin-bottom:12px;">📦</div>' +
      '<h2 style="font-size:1.6rem;margin-bottom:8px;">' + Utils.escapeHtml(produto.nome) + '</h2>' +
      '<div class="detail-value highlight" style="font-size:2rem;margin:12px 0;">' + Utils.formatCurrency(produto.precoVenda) + '</div>' +
      '<div class="detail-value ' + estoqueClass + '" style="font-size:1.3rem;">' + produto.quantidade + ' em estoque</div>' +
      Utils.getEstoqueBadge(produto) +
      '</div></div>' +
      '<div class="btn-group mb-2" style="flex-wrap:wrap;">' +
      '<a href="vender.html?add=' + produto.id + '" class="btn btn-success btn-lg">🛒 Vender</a>' +
      '<button class="btn btn-primary btn-lg" id="btnEntrada">➕ Entrada</button>' +
      '<button class="btn btn-warning btn-lg" id="btnSaida">➖ Saída</button>' +
      '<button class="btn btn-secondary btn-lg" id="btnEditar">✏️ Editar</button>' +
      '<button class="btn btn-danger btn-lg" id="btnExcluir">🗑️ Excluir</button>' +
      '<a href="produtos.html" class="btn btn-secondary btn-lg">← Voltar</a>' +
      '</div>';

    content.classList.add('fade-in');
  }

  async function openEntradaModal() {
    const body =
      '<form id="movForm">' +
      '<p>Estoque atual: <strong>' + produto.quantidade + '</strong></p>' +
      '<div class="form-group"><label class="form-label">Quantas unidades entraram?</label>' +
      '<input type="number" class="form-input" name="quantidade" min="1" value="1" style="font-size:1.2rem;padding:14px;"></div>' +
      '</form>';

    const ok = await Utils.showModal({
      title: '➕ Entrada de Estoque',
      body: body,
      confirmText: 'Confirmar',
      confirmClass: 'btn-success',
      onConfirm: function () {
        const qtd = parseInt(document.getElementById('movForm').quantidade.value);
        if (!qtd || qtd <= 0) { Utils.showToast('Quantidade inválida', 'warning'); return false; }
        try {
          DB.entradaEstoque(produtoId, qtd, 'Entrada manual');
          Utils.showToast('+' + qtd + ' unidades!', 'success');
          return true;
        } catch (e) { Utils.showToast(e.message, 'error'); return false; }
      }
    });
    if (ok) renderPage();
  }

  async function openSaidaModal() {
    const body =
      '<form id="movForm">' +
      '<p>Estoque atual: <strong>' + produto.quantidade + '</strong></p>' +
      '<div class="form-group"><label class="form-label">Quantas unidades saíram?</label>' +
      '<input type="number" class="form-input" name="quantidade" min="1" max="' + produto.quantidade + '" value="1" style="font-size:1.2rem;padding:14px;"></div>' +
      '</form>';

    const ok = await Utils.showModal({
      title: '➖ Saída de Estoque',
      body: body,
      confirmText: 'Confirmar',
      confirmClass: 'btn-warning',
      onConfirm: function () {
        const qtd = parseInt(document.getElementById('movForm').quantidade.value);
        if (!qtd || qtd <= 0) { Utils.showToast('Quantidade inválida', 'warning'); return false; }
        try {
          DB.saidaEstoque(produtoId, qtd, 'Saída manual');
          Utils.showToast('-' + qtd + ' unidades!', 'success');
          return true;
        } catch (e) { Utils.showToast(e.message, 'error'); return false; }
      }
    });
    if (ok) renderPage();
  }

  async function openEditarModal() {
    const formHtml =
      '<form id="produtoForm">' +
      '<input type="hidden" name="id" value="' + produto.id + '">' +
      '<input type="hidden" name="codigo" value="' + Utils.escapeHtml(produto.codigo) + '">' +
      '<input type="hidden" name="foto" value="' + (produto.foto || '') + '">' +
      '<div class="form-group"><label class="form-label">Nome</label>' +
      '<input type="text" class="form-input" name="nome" value="' + Utils.escapeHtml(produto.nome) + '" style="font-size:1.1rem;padding:14px;"></div>' +
      '<div class="form-row">' +
      '<div class="form-group"><label class="form-label">Preço (R$)</label>' +
      '<input type="number" class="form-input" name="precoVenda" step="0.01" min="0" value="' + produto.precoVenda + '" style="font-size:1.1rem;padding:14px;"></div>' +
      '<div class="form-group"><label class="form-label">Estoque</label>' +
      '<input type="number" class="form-input" name="quantidade" min="0" value="' + produto.quantidade + '" style="font-size:1.1rem;padding:14px;"></div>' +
      '</div></form>';

    const ok = await Utils.showModal({
      title: '✏️ Editar',
      body: formHtml,
      confirmText: '💾 Salvar',
      confirmClass: 'btn-success',
      onConfirm: function () {
        const form = document.getElementById('produtoForm');
        if (!Utils.validateForm(form, ['nome', 'precoVenda', 'quantidade'])) return false;
        const dados = {};
        new FormData(form).forEach(function (v, k) { dados[k] = v; });
        dados.precoCompra = produto.precoCompra || 0;
        dados.categoria = produto.categoria || 'Geral';
        try {
          DB.saveProduto(dados);
          Utils.showToast('Salvo!', 'success');
          return true;
        } catch (e) { Utils.showToast(e.message, 'error'); return false; }
      }
    });

    if (ok) {
      produto = DB.getProdutoById(produtoId);
      document.querySelector('.page-title').textContent = produto.nome;
      renderPage();
    }
  }

  async function excluirProduto() {
    const ok = await Utils.confirm('Excluir "' + produto.nome + '"?', 'Excluir');
    if (ok) {
      DB.deleteProduto(produtoId);
      Utils.showToast('Excluído!', 'success');
      setTimeout(function () { window.location.href = 'produtos.html'; }, 800);
    }
  }

  function setupEventListeners() {
    if (eventsBound) return;
    eventsBound = true;

    document.addEventListener('click', function (e) {
      if (e.target.closest('#btnEntrada')) openEntradaModal();
      if (e.target.closest('#btnSaida')) openSaidaModal();
      if (e.target.closest('#btnEditar')) openEditarModal();
      if (e.target.closest('#btnExcluir')) excluirProduto();
    });
  }

})();

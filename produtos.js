/* ============================================================
   TrafegoMV - Controle de Estoque
   produtos.js - Cadastro simplificado de produtos
   ============================================================ */

(function () {
  'use strict';

  let state = {
    produtos: [],
    termoBusca: '',
    ordenacao: { campo: 'nome', direcao: 'asc' }
  };

  let eventsBound = false;

  document.addEventListener('DOMContentLoaded', function () {
    Utils.initLayout('produtos', 'Produtos', 'Cadastro rápido — ao salvar, vai direto para venda');
    renderPage();
    setupEventListeners();
  });

  function renderPage() {
    const content = document.getElementById('pageContent');
    if (!content) return;

    state.produtos = getFilteredProdutos();

    content.innerHTML = buildToolbar() + buildTable();
    content.classList.add('fade-in');
  }

  function getFilteredProdutos() {
    let produtos = DB.getProdutos();

    if (state.termoBusca) {
      produtos = Utils.searchItems(produtos, state.termoBusca, ['nome', 'codigo']);
    }

    return Utils.sortItems(produtos, state.ordenacao.campo, state.ordenacao.direcao);
  }

  function buildToolbar() {
    return '<div class="filters-bar">' +
      '<div class="search-box">' +
      '<span class="search-icon">🔍</span>' +
      '<input type="text" class="form-input" id="searchInput" placeholder="Buscar produto..." value="' + Utils.escapeHtml(state.termoBusca) + '">' +
      '</div>' +
      '<button class="btn btn-success btn-lg" id="btnNovoProduto">➕ Novo Produto</button>' +
      '</div>';
  }

  function buildTable() {
    const produtos = state.produtos;

    if (produtos.length === 0) {
      return '<div class="card"><div class="empty-state">' +
        '<div class="empty-state-icon">📦</div>' +
        '<h3 class="empty-state-title">Nenhum produto ainda</h3>' +
        '<p class="empty-state-text">Cadastre um produto e ele já aparece na tela de venda.</p>' +
        '<button class="btn btn-success btn-lg" id="btnNovoProdutoEmpty">➕ Cadastrar Produto</button>' +
        '</div></div>';
    }

    let rows = '';
    produtos.forEach(function (p) {
      const estoqueClass = p.quantidade <= 0 ? 'text-danger' : (DB.isEstoqueBaixo(p) ? 'text-warning' : '');
      rows += '<tr>' +
        '<td><strong>' + Utils.escapeHtml(p.nome) + '</strong></td>' +
        '<td class="font-bold">' + Utils.formatCurrency(p.precoVenda) + '</td>' +
        '<td class="font-bold ' + estoqueClass + '">' + p.quantidade + ' un</td>' +
        '<td class="actions-cell">' +
        '<div class="btn-group">' +
        '<button class="btn btn-sm btn-success btn-vender" data-id="' + p.id + '" title="Vender">🛒 Vender</button>' +
        '<button class="btn btn-sm btn-primary btn-editar" data-id="' + p.id + '" title="Editar">✏️</button>' +
        '<button class="btn btn-sm btn-danger btn-excluir" data-id="' + p.id + '" title="Excluir">🗑️</button>' +
        '</div></td></tr>';
    });

    return '<div class="card">' +
      '<div class="card-header">' +
      '<h3 class="card-title">📦 Seus Produtos (' + produtos.length + ')</h3>' +
      '<a href="vender.html" class="btn btn-success">🛒 Ir para Venda</a>' +
      '</div>' +
      '<div class="card-body no-padding">' +
      '<div class="table-wrapper"><table class="data-table">' +
      '<thead><tr><th>Nome</th><th>Preço</th><th>Estoque</th><th>Ações</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></div></div>';
  }

  async function openProdutoModal(produtoId) {
    const produto = produtoId ? DB.getProdutoById(produtoId) : null;
    const isEdit = !!produto;

    const formHtml =
      '<form id="produtoForm">' +
      (isEdit ? '<input type="hidden" name="id" value="' + produto.id + '">' : '') +
      (isEdit ? '<input type="hidden" name="codigo" value="' + Utils.escapeHtml(produto.codigo) + '">' : '') +
      (isEdit ? '<input type="hidden" name="quantidade" value="' + produto.quantidade + '">' : '') +
      (isEdit ? '<input type="hidden" name="foto" value="' + (produto.foto || '') + '">' : '') +
      '<div class="form-group">' +
      '<label class="form-label required">Nome do Produto</label>' +
      '<input type="text" class="form-input" name="nome" value="' + Utils.escapeHtml(produto ? produto.nome : '') + '" placeholder="Ex: Coca-Cola 2L" autofocus style="font-size:1.1rem;padding:14px;">' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="form-group">' +
      '<label class="form-label required">Preço (R$)</label>' +
      '<input type="number" class="form-input" name="precoVenda" step="0.01" min="0" value="' + (produto ? produto.precoVenda : '') + '" placeholder="0,00" style="font-size:1.1rem;padding:14px;">' +
      '</div>' +
      (isEdit ? '' :
        '<div class="form-group">' +
        '<label class="form-label required">Quantidade</label>' +
        '<input type="number" class="form-input" name="quantidade" min="0" value="1" style="font-size:1.1rem;padding:14px;">' +
        '</div>') +
      '</div>' +
      (isEdit ?
        '<div class="form-group">' +
        '<label class="form-label">Quantidade em Estoque</label>' +
        '<input type="number" class="form-input" name="quantidade" min="0" value="' + produto.quantidade + '" style="font-size:1.1rem;padding:14px;">' +
        '</div>' : '') +
      '</form>';

    const confirmed = await Utils.showModal({
      title: isEdit ? '✏️ Editar Produto' : '➕ Novo Produto',
      body: formHtml,
      confirmText: isEdit ? '💾 Salvar' : '🛒 Cadastrar e Vender',
      confirmClass: 'btn-success',
      onConfirm: function () { return saveProduto(isEdit); }
    });

    if (confirmed && isEdit) {
      renderPage();
      setupEventListeners();
    }
  }

  function saveProduto(isEdit) {
    const form = document.getElementById('produtoForm');
    if (!form) return false;

    const fields = isEdit ? ['nome', 'precoVenda', 'quantidade'] : ['nome', 'precoVenda', 'quantidade'];
    if (!Utils.validateForm(form, fields)) {
      Utils.showToast('Preencha nome, preço e quantidade.', 'warning');
      return false;
    }

    const formData = new FormData(form);
    const dados = {};
    formData.forEach(function (value, key) { dados[key] = value; });

    dados.precoCompra = 0;
    dados.categoria = 'Geral';

    try {
      const saved = DB.saveProduto(dados);

      if (!isEdit) {
        Utils.showToast('Produto cadastrado! Indo para venda...', 'success');
        setTimeout(function () {
          window.location.href = 'vender.html?add=' + saved.id;
        }, 400);
        return true;
      }

      Utils.showToast('Produto atualizado!', 'success');
      return true;
    } catch (e) {
      Utils.showToast('Erro ao salvar: ' + e.message, 'error');
      return false;
    }
  }

  function setupEventListeners() {
    bindFilterEvents();

    if (eventsBound) return;
    eventsBound = true;

    document.addEventListener('click', function (e) {
      if (e.target.closest('#btnNovoProduto') || e.target.closest('#btnNovoProdutoEmpty')) {
        openProdutoModal(null);
      }

      const btnEditar = e.target.closest('.btn-editar');
      if (btnEditar) openProdutoModal(btnEditar.getAttribute('data-id'));

      const btnVender = e.target.closest('.btn-vender');
      if (btnVender) {
        window.location.href = 'vender.html?add=' + btnVender.getAttribute('data-id');
      }

      const btnExcluir = e.target.closest('.btn-excluir');
      if (btnExcluir) excluirProduto(btnExcluir.getAttribute('data-id'));
    });
  }

  function bindFilterEvents() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput && !searchInput.dataset.bound) {
      searchInput.dataset.bound = '1';
      Utils.setupInstantSearch(searchInput, function (termo) {
        state.termoBusca = termo;
        updateTable();
      });
    }
  }

  function updateTable() {
    state.produtos = getFilteredProdutos();
    const content = document.getElementById('pageContent');
    const oldCard = content.querySelector('.card');
    if (oldCard) oldCard.outerHTML = buildTable();
  }

  async function excluirProduto(id) {
    const produto = DB.getProdutoById(id);
    if (!produto) return;

    const confirmed = await Utils.confirm(
      'Excluir "' + produto.nome + '"?',
      'Excluir Produto'
    );

    if (confirmed) {
      DB.deleteProduto(id);
      Utils.showToast('Produto excluído!', 'success');
      renderPage();
      setupEventListeners();
    }
  }

})();

/* ============================================================
   TrafegoMV - Controle de Estoque
   vender.js - Venda simplificada com lista de produtos
   ============================================================ */

(function () {
  'use strict';

  let state = {
    itens: [],
    filtroGrid: '',
    formaPagamento: 'dinheiro'
  };

  let eventsBound = false;

  document.addEventListener('DOMContentLoaded', function () {
    Utils.initLayout('vender', 'Vender', 'Toque no produto para adicionar');
    renderPage();
    setupEventListeners();
    autoAddFromUrl();
  });

  function autoAddFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const addId = params.get('add');
    if (addId) {
      addItem(addId);
      history.replaceState(null, '', 'vender.html');
    }
  }

  function renderPage() {
    const content = document.getElementById('pageContent');
    if (!content) return;

    content.innerHTML =
      buildProdutosGrid() +
      buildCarrinho() +
      buildFinalizar();

    content.classList.add('fade-in');
    updateResumo();
  }

  /* --- Grade de produtos para vender --- */
  function buildProdutosGrid() {
    let produtos = DB.getProdutosParaVenda();

    if (state.filtroGrid) {
      produtos = Utils.searchItems(produtos, state.filtroGrid, ['nome', 'codigo']);
    }

    let cardsHtml = '';
    if (produtos.length === 0) {
      cardsHtml = '<div class="empty-state" style="padding:32px;">' +
        '<div class="empty-state-icon">📦</div>' +
        '<p class="empty-state-text">Nenhum produto com estoque.</p>' +
        '<a href="produtos.html" class="btn btn-success btn-lg">➕ Cadastrar Produto</a></div>';
    } else {
      produtos.forEach(function (p) {
        const inCart = state.itens.some(function (i) { return i.produtoId === p.id; });
        cardsHtml += '<div class="product-sell-card' + (inCart ? ' in-cart' : '') + '" data-id="' + p.id + '">' +
          '<div class="product-sell-name">' + Utils.escapeHtml(p.nome) + '</div>' +
          '<div class="product-sell-price">' + Utils.formatCurrency(p.precoVenda) + '</div>' +
          '<div class="product-sell-stock">' + p.quantidade + ' em estoque</div>' +
          '</div>';
      });
    }

    return '<div class="card mb-2">' +
      '<div class="card-header">' +
      '<h3 class="card-title">🛍️ Produtos para Vender</h3>' +
      '<a href="produtos.html" class="btn btn-sm btn-outline no-print">➕ Novo</a>' +
      '</div>' +
      '<div class="card-body">' +
      '<div class="search-box mb-2">' +
      '<span class="search-icon">🔍</span>' +
      '<input type="text" class="form-input" id="filtroGrid" placeholder="Filtrar produtos..." value="' + Utils.escapeHtml(state.filtroGrid) + '">' +
      '</div>' +
      '<div class="products-to-sell-grid" id="productsGrid">' + cardsHtml + '</div>' +
      '</div></div>';
  }

  /* --- Carrinho --- */
  function buildCarrinho() {
    return '<div class="card mb-2">' +
      '<div class="card-header">' +
      '<h3 class="card-title">🛒 Carrinho (' + state.itens.length + ')</h3>' +
      (state.itens.length > 0 ? '<button class="btn btn-sm btn-secondary" id="btnLimpar">🔄 Limpar</button>' : '') +
      '</div>' +
      '<div class="card-body" id="itensList">' + buildItensList() + '</div></div>';
  }

  function buildItensList() {
    if (state.itens.length === 0) {
      return '<p class="text-muted text-center" style="padding:24px;">Toque em um produto acima para começar</p>';
    }

    let html = '';
    state.itens.forEach(function (item, index) {
      html += '<div class="sale-item-row" data-index="' + index + '">' +
        '<div><strong>' + Utils.escapeHtml(item.nome) + '</strong><br>' +
        '<small class="text-muted">' + Utils.formatCurrency(item.precoVenda) + ' cada</small></div>' +
        '<div class="sale-qty-control">' +
        '<button class="btn-qty-minus" data-index="' + index + '">−</button>' +
        '<span>' + item.quantidade + '</span>' +
        '<button class="btn-qty-plus" data-index="' + index + '">+</button>' +
        '</div>' +
        '<div class="font-bold">' + Utils.formatCurrency(item.precoVenda * item.quantidade) + '</div>' +
        '<button class="btn btn-sm btn-danger btn-remove-item" data-index="' + index + '">🗑️</button>' +
        '</div>';
    });
    return html;
  }

  /* --- Finalizar venda --- */
  function buildFinalizar() {
    return '<div class="card">' +
      '<div class="card-body">' +
      '<div class="sale-summary-row total" style="border:none;margin:0;padding:0 0 16px;">' +
      '<span style="font-size:1.2rem;">Total</span>' +
      '<span id="totalVal" style="font-size:1.8rem;color:var(--primary);">' + Utils.formatCurrency(calcTotal()) + '</span>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label">Como vai pagar?</label>' +
      '<select class="form-select" id="inputPagamento" style="font-size:1.05rem;padding:12px;">' +
      buildPagamentoOptions() +
      '</select></div>' +
      '<button class="btn btn-success btn-lg" style="width:100%;margin-top:12px;font-size:1.15rem;padding:16px;" id="btnFinalizar"' +
      (state.itens.length === 0 ? ' disabled' : '') + '>✅ Finalizar Venda</button>' +
      '</div></div>';
  }

  function buildPagamentoOptions() {
    const formas = [
      { value: 'dinheiro', label: '💵 Dinheiro' },
      { value: 'pix', label: '📱 PIX' },
      { value: 'debito', label: '💳 Débito' },
      { value: 'credito', label: '💳 Crédito' },
      { value: 'outro', label: '🔄 Outro' }
    ];
    return formas.map(function (f) {
      return '<option value="' + f.value + '"' + (state.formaPagamento === f.value ? ' selected' : '') + '>' + f.label + '</option>';
    }).join('');
  }

  function calcTotal() {
    return state.itens.reduce(function (sum, i) {
      return sum + (i.precoVenda * i.quantidade);
    }, 0);
  }

  function updateResumo() {
    const totalEl = document.getElementById('totalVal');
    const btnFinalizar = document.getElementById('btnFinalizar');
    if (totalEl) totalEl.textContent = Utils.formatCurrency(calcTotal());
    if (btnFinalizar) btnFinalizar.disabled = state.itens.length === 0;
  }

  function addItem(produtoId) {
    const produto = DB.getProdutoById(produtoId);
    if (!produto) return;

    if (produto.quantidade <= 0) {
      Utils.showToast('Sem estoque!', 'error');
      return;
    }

    const existente = state.itens.find(function (i) { return i.produtoId === produtoId; });

    if (existente) {
      if (existente.quantidade + 1 > produto.quantidade) {
        Utils.showToast('Só tem ' + produto.quantidade + ' em estoque', 'warning');
        return;
      }
      existente.quantidade += 1;
    } else {
      state.itens.push({
        produtoId: produto.id,
        nome: produto.nome,
        codigo: produto.codigo,
        precoVenda: produto.precoVenda,
        precoCompra: produto.precoCompra || 0,
        quantidade: 1
      });
    }

    refreshAll();
    Utils.showToast('+1 ' + produto.nome, 'success', 1500);
  }

  function changeQty(index, delta) {
    const item = state.itens[index];
    if (!item) return;

    const novaQtd = item.quantidade + delta;
    if (novaQtd <= 0) {
      removeItem(index);
      return;
    }

    const produto = DB.getProdutoById(item.produtoId);
    if (produto && novaQtd > produto.quantidade) {
      Utils.showToast('Só tem ' + produto.quantidade + ' em estoque', 'warning');
      return;
    }

    item.quantidade = novaQtd;
    refreshAll();
  }

  function removeItem(index) {
    state.itens.splice(index, 1);
    refreshAll();
  }

  function refreshAll() {
    const grid = document.getElementById('productsGrid');
    const itensList = document.getElementById('itensList');
    const cartTitle = document.querySelector('.card-title');

    if (grid) {
      let produtos = DB.getProdutosParaVenda();
      if (state.filtroGrid) {
        produtos = Utils.searchItems(produtos, state.filtroGrid, ['nome', 'codigo']);
      }
      let cardsHtml = '';
      produtos.forEach(function (p) {
        const inCart = state.itens.some(function (i) { return i.produtoId === p.id; });
        cardsHtml += '<div class="product-sell-card' + (inCart ? ' in-cart' : '') + '" data-id="' + p.id + '">' +
          '<div class="product-sell-name">' + Utils.escapeHtml(p.nome) + '</div>' +
          '<div class="product-sell-price">' + Utils.formatCurrency(p.precoVenda) + '</div>' +
          '<div class="product-sell-stock">' + p.quantidade + ' em estoque</div></div>';
      });
      grid.innerHTML = cardsHtml || '<p class="text-muted text-center">Nenhum produto encontrado</p>';
    }

    if (itensList) itensList.innerHTML = buildItensList();
    if (cartTitle && cartTitle.textContent.includes('Carrinho')) {
      cartTitle.textContent = '🛒 Carrinho (' + state.itens.length + ')';
    }

    updateResumo();
  }

  async function finalizarVenda() {
    if (state.itens.length === 0) {
      Utils.showToast('Adicione produtos primeiro.', 'warning');
      return;
    }

    const total = calcTotal();
    const confirmed = await Utils.confirm(
      'Confirmar venda de ' + Utils.formatCurrency(total) + '?',
      'Finalizar Venda'
    );

    if (!confirmed) return;

    try {
      Utils.showLoader('Salvando...');
      const venda = DB.finalizarVenda({
        itens: state.itens,
        desconto: 0,
        acrescimo: 0,
        cliente: 'Consumidor',
        formaPagamento: state.formaPagamento
      });
      Utils.hideLoader();
      Utils.showToast('Venda feita! ' + Utils.formatCurrency(venda.total), 'success');

      state.itens = [];
      state.formaPagamento = 'dinheiro';
      renderPage();
      setupEventListeners();
    } catch (e) {
      Utils.hideLoader();
      Utils.showToast(e.message, 'error');
    }
  }

  function setupEventListeners() {
    bindFormEvents();

    if (eventsBound) return;
    eventsBound = true;

    document.addEventListener('click', function (e) {
      const card = e.target.closest('.product-sell-card[data-id]');
      if (card) addItem(card.getAttribute('data-id'));

      const btnMinus = e.target.closest('.btn-qty-minus');
      if (btnMinus) changeQty(parseInt(btnMinus.getAttribute('data-index')), -1);

      const btnPlus = e.target.closest('.btn-qty-plus');
      if (btnPlus) changeQty(parseInt(btnPlus.getAttribute('data-index')), 1);

      const btnRemove = e.target.closest('.btn-remove-item');
      if (btnRemove) removeItem(parseInt(btnRemove.getAttribute('data-index')));

      if (e.target.closest('#btnFinalizar')) finalizarVenda();

      if (e.target.closest('#btnLimpar')) {
        Utils.confirm('Limpar carrinho?', 'Limpar').then(function (ok) {
          if (ok) {
            state.itens = [];
            refreshAll();
          }
        });
      }
    });
  }

  function bindFormEvents() {
    const filtroGrid = document.getElementById('filtroGrid');
    if (filtroGrid && !filtroGrid.dataset.bound) {
      filtroGrid.dataset.bound = '1';
      Utils.setupInstantSearch(filtroGrid, function (termo) {
        state.filtroGrid = termo;
        refreshAll();
      });
    }

    const inputPagamento = document.getElementById('inputPagamento');
    if (inputPagamento && !inputPagamento.dataset.bound) {
      inputPagamento.dataset.bound = '1';
      inputPagamento.addEventListener('change', function () {
        state.formaPagamento = this.value;
      });
    }
  }

})();

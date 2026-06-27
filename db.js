/* ============================================================
   TrafegoMV - Controle de Estoque
   db.js - Camada de dados (localStorage)
   ============================================================ */

/**
 * Namespace do banco de dados TrafegoMV
 * Centraliza todo acesso ao localStorage
 */
const DB = (function () {
  'use strict';

  /* --- Chaves do localStorage --- */
  const KEYS = {
    PRODUTOS: 'trafegomv_produtos',
    VENDAS: 'trafegomv_vendas',
    MOVIMENTACOES: 'trafegomv_movimentacoes',
    CONFIG: 'trafegomv_config'
  };

  /* --- Estrutura padrão da configuração --- */
  const DEFAULT_CONFIG = {
    tema: 'light',
    usuario: 'Operador'
  };

  /* ==========================================================
     FUNÇÕES INTERNAS (Helpers)
     ========================================================== */

  /**
   * Lê e parseia dados do localStorage
   * @param {string} key - Chave do localStorage
   * @param {*} defaultValue - Valor padrão se não existir
   * @returns {*} Dados parseados
   */
  function _get(key, defaultValue) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw);
    } catch (e) {
      console.error('Erro ao ler localStorage:', key, e);
      return defaultValue;
    }
  }

  /**
   * Salva dados no localStorage
   * @param {string} key - Chave do localStorage
   * @param {*} data - Dados a salvar
   */
  function _set(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('Erro ao salvar localStorage:', key, e);
      throw new Error('Erro ao salvar dados. O armazenamento pode estar cheio.');
    }
  }

  /**
   * Gera ID único baseado em timestamp + random
   * @returns {string} ID único
   */
  function _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Retorna data atual no formato YYYY-MM-DD
   * @returns {string}
   */
  function _getDataHoje() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  /**
   * Retorna hora atual no formato HH:MM:SS
   * @returns {string}
   */
  function _getHoraAtual() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' +
      String(d.getMinutes()).padStart(2, '0') + ':' +
      String(d.getSeconds()).padStart(2, '0');
  }

  /**
   * Obtém o usuário logado da configuração
   * @returns {string}
   */
  function _getUsuario() {
    return getConfig().usuario || 'Operador';
  }

  /* ==========================================================
     INICIALIZAÇÃO
     ========================================================== */

  /**
   * Inicializa o banco de dados com valores padrão
   */
  function initDB() {
    if (localStorage.getItem(KEYS.PRODUTOS) === null) {
      _set(KEYS.PRODUTOS, []);
    }
    if (localStorage.getItem(KEYS.VENDAS) === null) {
      _set(KEYS.VENDAS, []);
    }
    if (localStorage.getItem(KEYS.MOVIMENTACOES) === null) {
      _set(KEYS.MOVIMENTACOES, []);
    }
    if (localStorage.getItem(KEYS.CONFIG) === null) {
      _set(KEYS.CONFIG, { ...DEFAULT_CONFIG });
    }
  }

  /* ==========================================================
     CONFIGURAÇÕES
     ========================================================== */

  /**
   * Obtém configurações do sistema
   * @returns {Object}
   */
  function getConfig() {
    return _get(KEYS.CONFIG, { ...DEFAULT_CONFIG });
  }

  /**
   * Salva configurações do sistema
   * @param {Object} config - Configurações parciais ou completas
   */
  function saveConfig(config) {
    const atual = getConfig();
    _set(KEYS.CONFIG, { ...atual, ...config });
  }

  /* ==========================================================
     PRODUTOS
     ========================================================== */

  /**
   * Retorna todos os produtos
   * @returns {Array}
   */
  function getProdutos() {
    return _get(KEYS.PRODUTOS, []);
  }

  /**
   * Busca produto por ID
   * @param {string} id
   * @returns {Object|null}
   */
  function getProdutoById(id) {
    return getProdutos().find(p => p.id === id) || null;
  }

  /**
   * Busca produto por código
   * @param {string} codigo
   * @returns {Object|null}
   */
  function getProdutoByCodigo(codigo) {
    return getProdutos().find(p => p.codigo === codigo) || null;
  }

  /**
   * Salva produto (criar ou atualizar)
   * @param {Object} produto - Dados do produto
   * @returns {Object} Produto salvo
   */
  function saveProduto(produto) {
    const produtos = getProdutos();
    const agora = new Date().toISOString();

    if (produto.id) {
      // Atualizar produto existente
      const index = produtos.findIndex(p => p.id === produto.id);
      if (index === -1) throw new Error('Produto não encontrado.');

      produtos[index] = {
        ...produtos[index],
        ...produto,
        dataAtualizacao: agora
      };
      _set(KEYS.PRODUTOS, produtos);
      return produtos[index];
    }

    // Gera código automático se não informado
    const codigoAuto = 'P' + String(getProdutos().length + 1).padStart(3, '0');

    // Criar novo produto
    const precoVenda = parseFloat(produto.precoVenda) || 0;
    const novoProduto = {
      id: _generateId(),
      codigo: produto.codigo || codigoAuto,
      nome: produto.nome || '',
      categoria: produto.categoria || 'Geral',
      fornecedor: produto.fornecedor || '',
      precoCompra: parseFloat(produto.precoCompra) || 0,
      precoVenda: precoVenda,
      quantidade: parseInt(produto.quantidade) || 0,
      estoqueMinimo: parseInt(produto.estoqueMinimo) || 5,
      foto: produto.foto || '',
      observacoes: produto.observacoes || '',
      dataCriacao: agora,
      dataAtualizacao: agora
    };

    produtos.push(novoProduto);
    _set(KEYS.PRODUTOS, produtos);
    return novoProduto;
  }

  /**
   * Exclui produto por ID
   * @param {string} id
   * @returns {boolean}
   */
  function deleteProduto(id) {
    const produtos = getProdutos();
    const index = produtos.findIndex(p => p.id === id);
    if (index === -1) return false;
    produtos.splice(index, 1);
    _set(KEYS.PRODUTOS, produtos);
    return true;
  }

  /**
   * Retorna produtos disponíveis para venda (com estoque)
   * @returns {Array}
   */
  function getProdutosParaVenda() {
    return getProdutos()
      .filter(function (p) { return p.quantidade > 0; })
      .sort(function (a, b) { return a.nome.localeCompare(b.nome); });
  }

  /**
   * Retorna categorias únicas dos produtos
   * @returns {Array<string>}
   */
  function getCategorias() {
    const cats = getProdutos().map(p => p.categoria).filter(Boolean);
    return [...new Set(cats)].sort();
  }

  /**
   * Verifica se produto está com estoque baixo
   * @param {Object} produto
   * @returns {boolean}
   */
  function isEstoqueBaixo(produto) {
    return produto.quantidade > 0 && produto.quantidade <= produto.estoqueMinimo;
  }

  /**
   * Verifica se produto está sem estoque
   * @param {Object} produto
   * @returns {boolean}
   */
  function isSemEstoque(produto) {
    return produto.quantidade <= 0;
  }

  /**
   * Calcula margem de lucro percentual
   * @param {Object} produto
   * @returns {number}
   */
  function calcularMargem(produto) {
    if (!produto.precoCompra || produto.precoCompra <= 0) return 0;
    return ((produto.precoVenda - produto.precoCompra) / produto.precoCompra) * 100;
  }

  /* ==========================================================
     MOVIMENTAÇÕES DE ESTOQUE
     ========================================================== */

  /**
   * Retorna todas as movimentações
   * @returns {Array}
   */
  function getMovimentacoes() {
    return _get(KEYS.MOVIMENTACOES, []);
  }

  /**
   * Retorna movimentações de um produto específico
   * @param {string} produtoId
   * @returns {Array}
   */
  function getMovimentacoesByProduto(produtoId) {
    return getMovimentacoes()
      .filter(m => m.produtoId === produtoId)
      .sort((a, b) => new Date(b.data + 'T' + b.hora) - new Date(a.data + 'T' + a.hora));
  }

  /**
   * Registra uma movimentação de estoque
   * @param {Object} dados - Dados da movimentação
   * @returns {Object} Movimentação registrada
   */
  function registrarMovimentacao(dados) {
    const movimentacoes = getMovimentacoes();
    const mov = {
      id: _generateId(),
      produtoId: dados.produtoId,
      produtoNome: dados.produtoNome || '',
      produtoCodigo: dados.produtoCodigo || '',
      tipo: dados.tipo,
      quantidade: parseInt(dados.quantidade) || 0,
      quantidadeAnterior: parseInt(dados.quantidadeAnterior) || 0,
      quantidadeNova: parseInt(dados.quantidadeNova) || 0,
      data: dados.data || _getDataHoje(),
      hora: dados.hora || _getHoraAtual(),
      usuario: dados.usuario || _getUsuario(),
      observacao: dados.observacao || ''
    };
    movimentacoes.unshift(mov);
    _set(KEYS.MOVIMENTACOES, movimentacoes);
    return mov;
  }

  /**
   * Executa entrada de estoque
   * @param {string} produtoId
   * @param {number} quantidade
   * @param {string} observacao
   * @returns {Object} Produto atualizado
   */
  function entradaEstoque(produtoId, quantidade, observacao) {
    const produto = getProdutoById(produtoId);
    if (!produto) throw new Error('Produto não encontrado.');
    if (quantidade <= 0) throw new Error('Quantidade deve ser maior que zero.');

    const qtdAnterior = produto.quantidade;
    const qtdNova = qtdAnterior + quantidade;

    saveProduto({ id: produtoId, quantidade: qtdNova });

    registrarMovimentacao({
      produtoId,
      produtoNome: produto.nome,
      produtoCodigo: produto.codigo,
      tipo: 'entrada',
      quantidade,
      quantidadeAnterior: qtdAnterior,
      quantidadeNova: qtdNova,
      observacao: observacao || 'Entrada de estoque'
    });

    return getProdutoById(produtoId);
  }

  /**
   * Executa saída de estoque
   * @param {string} produtoId
   * @param {number} quantidade
   * @param {string} observacao
   * @returns {Object} Produto atualizado
   */
  function saidaEstoque(produtoId, quantidade, observacao) {
    const produto = getProdutoById(produtoId);
    if (!produto) throw new Error('Produto não encontrado.');
    if (quantidade <= 0) throw new Error('Quantidade deve ser maior que zero.');
    if (produto.quantidade - quantidade < 0) {
      throw new Error('Estoque insuficiente. Disponível: ' + produto.quantidade);
    }

    const qtdAnterior = produto.quantidade;
    const qtdNova = qtdAnterior - quantidade;

    saveProduto({ id: produtoId, quantidade: qtdNova });

    registrarMovimentacao({
      produtoId,
      produtoNome: produto.nome,
      produtoCodigo: produto.codigo,
      tipo: 'saida',
      quantidade,
      quantidadeAnterior: qtdAnterior,
      quantidadeNova: qtdNova,
      observacao: observacao || 'Saída de estoque'
    });

    return getProdutoById(produtoId);
  }

  /**
   * Executa ajuste manual de estoque
   * @param {string} produtoId
   * @param {number} novaQuantidade
   * @param {string} observacao
   * @returns {Object} Produto atualizado
   */
  function ajusteEstoque(produtoId, novaQuantidade, observacao) {
    const produto = getProdutoById(produtoId);
    if (!produto) throw new Error('Produto não encontrado.');
    if (novaQuantidade < 0) throw new Error('Estoque não pode ser negativo.');

    const qtdAnterior = produto.quantidade;
    const diferenca = Math.abs(novaQuantidade - qtdAnterior);

    saveProduto({ id: produtoId, quantidade: novaQuantidade });

    registrarMovimentacao({
      produtoId,
      produtoNome: produto.nome,
      produtoCodigo: produto.codigo,
      tipo: 'ajuste',
      quantidade: diferenca,
      quantidadeAnterior: qtdAnterior,
      quantidadeNova: novaQuantidade,
      observacao: observacao || 'Ajuste manual de estoque'
    });

    return getProdutoById(produtoId);
  }

  /* ==========================================================
     VENDAS
     ========================================================== */

  /**
   * Retorna todas as vendas
   * @returns {Array}
   */
  function getVendas() {
    return _get(KEYS.VENDAS, []);
  }

  /**
   * Retorna vendas de uma data específica
   * @param {string} data - Formato YYYY-MM-DD
   * @returns {Array}
   */
  function getVendasByData(data) {
    return getVendas().filter(v => v.data === data);
  }

  /**
   * Retorna vendas do dia atual
   * @returns {Array}
   */
  function getVendasHoje() {
    return getVendasByData(_getDataHoje());
  }

  /**
   * Finaliza uma venda
   * @param {Object} vendaData - Dados da venda
   * @returns {Object} Venda salva
   */
  function finalizarVenda(vendaData) {
    const itens = vendaData.itens || [];
    if (itens.length === 0) throw new Error('Adicione pelo menos um produto à venda.');

    // Validar estoque de todos os itens antes de processar
    for (const item of itens) {
      const produto = getProdutoById(item.produtoId);
      if (!produto) throw new Error('Produto "' + item.nome + '" não encontrado.');
      if (produto.quantidade < item.quantidade) {
        throw new Error('Estoque insuficiente para "' + produto.nome + '". Disponível: ' + produto.quantidade);
      }
    }

    const subtotal = itens.reduce((sum, i) => sum + (i.precoVenda * i.quantidade), 0);
    const desconto = parseFloat(vendaData.desconto) || 0;
    const acrescimo = parseFloat(vendaData.acrescimo) || 0;
    const total = subtotal - desconto + acrescimo;
    const lucro = itens.reduce((sum, i) => sum + ((i.precoVenda - i.precoCompra) * i.quantidade), 0) - desconto;

    const venda = {
      id: _generateId(),
      data: _getDataHoje(),
      hora: _getHoraAtual(),
      cliente: vendaData.cliente || 'Consumidor',
      formaPagamento: vendaData.formaPagamento || 'dinheiro',
      itens: itens.map(i => ({
        produtoId: i.produtoId,
        nome: i.nome,
        codigo: i.codigo,
        quantidade: i.quantidade,
        precoVenda: i.precoVenda,
        precoCompra: i.precoCompra,
        subtotal: i.precoVenda * i.quantidade
      })),
      subtotal,
      desconto,
      acrescimo,
      total,
      lucro,
      usuario: _getUsuario()
    };

    // Atualizar estoque e registrar movimentações
    for (const item of itens) {
      const produto = getProdutoById(item.produtoId);
      const qtdAnterior = produto.quantidade;
      const qtdNova = qtdAnterior - item.quantidade;

      saveProduto({ id: item.produtoId, quantidade: qtdNova });

      registrarMovimentacao({
        produtoId: item.produtoId,
        produtoNome: item.nome,
        produtoCodigo: item.codigo,
        tipo: 'venda',
        quantidade: item.quantidade,
        quantidadeAnterior: qtdAnterior,
        quantidadeNova: qtdNova,
        observacao: 'Venda #' + venda.id.substr(-6).toUpperCase()
      });
    }

    const vendas = getVendas();
    vendas.unshift(venda);
    _set(KEYS.VENDAS, vendas);

    return venda;
  }

  /* ==========================================================
     DASHBOARD
     ========================================================== */

  /**
   * Calcula estatísticas para o dashboard
   * @returns {Object}
   */
  function getDashboardStats() {
    const produtos = getProdutos();
    const vendasHoje = getVendasHoje();

    const totalProdutos = produtos.length;
    const estoqueTotal = produtos.reduce((sum, p) => sum + p.quantidade, 0);
    const valorEstoque = produtos.reduce((sum, p) => sum + (p.precoVenda * p.quantidade), 0);
    const estoqueBaixo = produtos.filter(p => isEstoqueBaixo(p)).length;
    const semEstoque = produtos.filter(p => isSemEstoque(p)).length;

    const faturamentoDia = vendasHoje.reduce((sum, v) => sum + v.total, 0);
    const lucroDia = vendasHoje.reduce((sum, v) => sum + v.lucro, 0);
    const qtdVendidaHoje = vendasHoje.reduce((sum, v) => {
      return sum + v.itens.reduce((s, i) => s + i.quantidade, 0);
    }, 0);

    return {
      totalProdutos,
      estoqueTotal,
      valorEstoque,
      estoqueBaixo,
      semEstoque,
      faturamentoDia,
      lucroDia,
      qtdVendidaHoje,
      qtdVendasHoje: vendasHoje.length
    };
  }

  /**
   * Retorna últimos produtos cadastrados
   * @param {number} limit
   * @returns {Array}
   */
  function getUltimosProdutos(limit) {
    return [...getProdutos()]
      .sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao))
      .slice(0, limit || 5);
  }

  /**
   * Retorna últimas movimentações
   * @param {number} limit
   * @returns {Array}
   */
  function getUltimasMovimentacoes(limit) {
    return getMovimentacoes().slice(0, limit || 10);
  }

  /**
   * Retorna produtos com estoque baixo
   * @returns {Array}
   */
  function getProdutosEstoqueBaixo() {
    return getProdutos()
      .filter(p => isEstoqueBaixo(p) || isSemEstoque(p))
      .sort((a, b) => a.quantidade - b.quantidade);
  }

  /**
   * Dados para gráfico de produtos por categoria
   * @returns {Object} { labels, values }
   */
  function getGraficoCategorias() {
    const produtos = getProdutos();
    const map = {};
    produtos.forEach(p => {
      const cat = p.categoria || 'Sem categoria';
      map[cat] = (map[cat] || 0) + 1;
    });
    return {
      labels: Object.keys(map),
      values: Object.values(map)
    };
  }

  /**
   * Dados para gráfico de vendas por dia (últimos 7 dias)
   * @returns {Object} { labels, values }
   */
  function getGraficoVendasDia() {
    const vendas = getVendas();
    const dias = [];
    const map = {};

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
      const label = String(d.getDate()).padStart(2, '0') + '/' +
        String(d.getMonth() + 1).padStart(2, '0');
      dias.push({ key, label });
      map[key] = 0;
    }

    vendas.forEach(v => {
      if (map.hasOwnProperty(v.data)) {
        map[v.data] += v.total;
      }
    });

    return {
      labels: dias.map(d => d.label),
      values: dias.map(d => map[d.key])
    };
  }

  /**
   * Dados para gráfico de estoque (top 8 produtos)
   * @returns {Object} { labels, values }
   */
  function getGraficoEstoque() {
    const produtos = [...getProdutos()]
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 8);
    return {
      labels: produtos.map(p => p.nome.length > 15 ? p.nome.substr(0, 15) + '...' : p.nome),
      values: produtos.map(p => p.quantidade)
    };
  }

  /**
   * Dados para gráfico de lucro (últimos 7 dias)
   * @returns {Object} { labels, values }
   */
  function getGraficoLucro() {
    const vendas = getVendas();
    const dias = [];
    const map = {};

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
      const label = String(d.getDate()).padStart(2, '0') + '/' +
        String(d.getMonth() + 1).padStart(2, '0');
      dias.push({ key, label });
      map[key] = 0;
    }

    vendas.forEach(v => {
      if (map.hasOwnProperty(v.data)) {
        map[v.data] += v.lucro;
      }
    });

    return {
      labels: dias.map(d => d.label),
      values: dias.map(d => map[d.key])
    };
  }

  /* ==========================================================
     RESUMO DIÁRIO
     ========================================================== */

  /**
   * Calcula resumo de vendas de uma data
   * @param {string} data - Formato YYYY-MM-DD (padrão: hoje)
   * @returns {Object}
   */
  function getResumoDia(data) {
    const dataRef = data || _getDataHoje();
    const vendas = getVendasByData(dataRef);

    const qtdVendas = vendas.length;
    let qtdItens = 0;
    let faturamento = 0;
    let lucro = 0;
    const produtosVendidos = {};
    const formasPagamento = {
      dinheiro: 0,
      pix: 0,
      debito: 0,
      credito: 0,
      outro: 0
    };

    vendas.forEach(v => {
      faturamento += v.total;
      lucro += v.lucro;
      qtdItens += v.itens.reduce((s, i) => s + i.quantidade, 0);

      const fp = v.formaPagamento || 'outro';
      if (formasPagamento.hasOwnProperty(fp)) {
        formasPagamento[fp] += v.total;
      } else {
        formasPagamento.outro += v.total;
      }

      v.itens.forEach(i => {
        if (!produtosVendidos[i.produtoId]) {
          produtosVendidos[i.produtoId] = {
            nome: i.nome,
            codigo: i.codigo,
            quantidade: 0,
            faturamento: 0
          };
        }
        produtosVendidos[i.produtoId].quantidade += i.quantidade;
        produtosVendidos[i.produtoId].faturamento += i.subtotal;
      });
    });

    const maisVendidos = Object.values(produtosVendidos)
      .sort((a, b) => b.quantidade - a.quantidade);

    return {
      data: dataRef,
      qtdVendas,
      qtdItens,
      faturamento,
      lucro,
      produtosVendidos: Object.values(produtosVendidos),
      maisVendidos,
      formasPagamento,
      vendas
    };
  }

  /* ==========================================================
     BACKUP / IMPORTAÇÃO / EXPORTAÇÃO
     ========================================================== */

  /**
   * Exporta todos os dados para objeto JSON
   * @returns {Object}
   */
  function exportBackup() {
    return {
      versao: '1.0',
      exportadoEm: new Date().toISOString(),
      produtos: getProdutos(),
      vendas: getVendas(),
      movimentacoes: getMovimentacoes(),
      config: getConfig()
    };
  }

  /**
   * Importa backup e restaura todos os dados
   * @param {Object} backup - Dados do backup
   */
  function importBackup(backup) {
    if (!backup || typeof backup !== 'object') {
      throw new Error('Arquivo de backup inválido.');
    }

    if (backup.produtos) _set(KEYS.PRODUTOS, backup.produtos);
    if (backup.vendas) _set(KEYS.VENDAS, backup.vendas);
    if (backup.movimentacoes) _set(KEYS.MOVIMENTACOES, backup.movimentacoes);
    if (backup.config) _set(KEYS.CONFIG, backup.config);
  }

  /**
   * Limpa todos os dados (usado internamente se necessário)
   */
  function clearAll() {
    localStorage.removeItem(KEYS.PRODUTOS);
    localStorage.removeItem(KEYS.VENDAS);
    localStorage.removeItem(KEYS.MOVIMENTACOES);
    localStorage.removeItem(KEYS.CONFIG);
    initDB();
  }

  /* ==========================================================
     API PÚBLICA
     ========================================================== */
  return {
    initDB,
    getConfig,
    saveConfig,
    getProdutos,
    getProdutoById,
    getProdutoByCodigo,
    saveProduto,
    deleteProduto,
    getProdutosParaVenda,
    getCategorias,
    isEstoqueBaixo,
    isSemEstoque,
    calcularMargem,
    getMovimentacoes,
    getMovimentacoesByProduto,
    registrarMovimentacao,
    entradaEstoque,
    saidaEstoque,
    ajusteEstoque,
    getVendas,
    getVendasByData,
    getVendasHoje,
    finalizarVenda,
    getDashboardStats,
    getUltimosProdutos,
    getUltimasMovimentacoes,
    getProdutosEstoqueBaixo,
    getGraficoCategorias,
    getGraficoVendasDia,
    getGraficoEstoque,
    getGraficoLucro,
    getResumoDia,
    exportBackup,
    importBackup,
    clearAll
  };
})();

/* Inicializa o banco ao carregar o script */
DB.initDB();

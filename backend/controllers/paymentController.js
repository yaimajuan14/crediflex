const db = require("../config/db");

exports.registrarPagamentoPix = async (req, res) => {
  const clienteId = req.user.id;
  const { parcela_id, cnpj_pagador, chave_pix } = req.body;

  try {
    if (!parcela_id || !cnpj_pagador) {
      return res.status(400).json({ erro: "Parcela e CNPJ do pagador são obrigatórios." });
    }

    // Buscar parcela e validar se pertence ao cliente logado
    const parcelaResult = await db.query(
      `
      SELECT 
        p.id,
        p.valor,
        p.pago,
        e.cliente_id
      FROM parcelas p
      INNER JOIN emprestimos e ON e.id = p.emprestimo_id
      WHERE p.id = $1
      `,
      [parcela_id]
    );

    if (parcelaResult.rows.length === 0) {
      return res.status(404).json({ erro: "Parcela não encontrada." });
    }

    const parcela = parcelaResult.rows[0];

    if (parcela.cliente_id !== clienteId) {
      return res.status(403).json({ erro: "Você não tem permissão para pagar esta parcela." });
    }

    if (parcela.pago) {
      return res.status(400).json({ erro: "Esta parcela já está paga." });
    }

    // Verificar se já existe pagamento pendente para esta parcela
    const pagamentoExistente = await db.query(
      `
      SELECT id, status
      FROM pagamentos_pix
      WHERE parcela_id = $1 AND status = 'pendente'
      `,
      [parcela_id]
    );

    if (pagamentoExistente.rows.length > 0) {
      return res.status(400).json({
        erro: "Já existe um pagamento pendente para esta parcela."
      });
    }

    // Registrar pagamento PIX
    const pagamentoResult = await db.query(
      `
      INSERT INTO pagamentos_pix (
        cliente_id,
        parcela_id,
        valor,
        cnpj_pagador,
        chave_pix,
        status,
        data_pagamento
      )
      VALUES ($1, $2, $3, $4, $5, 'pendente', NOW())
      RETURNING *
      `,
      [clienteId, parcela_id, parcela.valor, cnpj_pagador, chave_pix || null]
    );

    res.status(201).json({
      mensagem: "Pagamento PIX registrado com sucesso. Aguardando confirmação.",
      pagamento: pagamentoResult.rows[0]
    });

  } catch (error) {
    console.error("Erro ao registrar pagamento PIX:", error);
    res.status(500).json({ erro: "Erro interno ao registrar pagamento PIX." });
  }
};

exports.listarPagamentosCliente = async (req, res) => {
  const clienteId = req.user.id;

  try {
    const result = await db.query(
      `SELECT p.*, par.numero_parcela, par.valor as valor_parcela, e.id as emprestimo_id
       FROM pagamentos_pix p
       LEFT JOIN parcelas par ON par.id = p.parcela_id
       LEFT JOIN emprestimos e ON e.id = par.emprestimo_id
       WHERE p.cliente_id = $1
       ORDER BY p.created_at DESC`,
      [clienteId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Erro ao listar pagamentos do cliente:", error);
    res.status(500).json({ erro: "Erro interno ao listar pagamentos do cliente." });
  }
};

exports.listarPagamentosPendentes = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT p.*, u.nome AS cliente_nome, par.numero_parcela, par.valor as valor_parcela
       FROM pagamentos_pix p
       LEFT JOIN users u ON u.id = p.cliente_id
       LEFT JOIN parcelas par ON par.id = p.parcela_id
       WHERE p.status = 'pendente'
       ORDER BY p.data_pagamento ASC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Erro ao listar pagamentos pendentes:", error);
    res.status(500).json({ erro: "Erro interno ao listar pagamentos pendentes." });
  }
};

exports.confirmarPagamentoPix = async (req, res) => {
  const pagamentoId = req.params.id;

  try {
    const pagamento = await db.query(`SELECT * FROM pagamentos_pix WHERE id = $1`, [pagamentoId]);

    if (pagamento.rows.length === 0) {
      return res.status(404).json({ erro: "Pagamento PIX não encontrado." });
    }

    if (pagamento.rows[0].status !== 'pendente') {
      return res.status(400).json({ erro: "Pagamento já processado." });
    }

    await db.query("BEGIN");

    await db.query(
      `UPDATE pagamentos_pix SET status = 'confirmado' WHERE id = $1`,
      [pagamentoId]
    );

    await db.query(
      `UPDATE parcelas SET pago = true, data_pagamento = CURRENT_DATE WHERE id = $1`,
      [pagamento.rows[0].parcela_id]
    );

    await db.query("COMMIT");

    res.json({ mensagem: "Pagamento PIX confirmado com sucesso." });
  } catch (error) {
    await db.query("ROLLBACK");
    console.error("Erro ao confirmar pagamento PIX:", error);
    res.status(500).json({ erro: "Erro interno ao confirmar pagamento PIX." });
  }
};

exports.recusarPagamentoPix = async (req, res) => {
  const pagamentoId = req.params.id;

  try {
    const pagamento = await db.query(`SELECT * FROM pagamentos_pix WHERE id = $1`, [pagamentoId]);

    if (pagamento.rows.length === 0) {
      return res.status(404).json({ erro: "Pagamento PIX não encontrado." });
    }

    if (pagamento.rows[0].status !== 'pendente') {
      return res.status(400).json({ erro: "Pagamento já processado." });
    }

    await db.query(
      `UPDATE pagamentos_pix SET status = 'recusado' WHERE id = $1`,
      [pagamentoId]
    );

    res.json({ mensagem: "Pagamento PIX recusado." });
  } catch (error) {
    console.error("Erro ao recusar pagamento PIX:", error);
    res.status(500).json({ erro: "Erro interno ao recusar pagamento PIX." });
  }
};
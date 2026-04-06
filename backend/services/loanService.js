const db = require("../config/db");

exports.gerarParcelas = async (emprestimo) => {
  for (let i = 1; i <= emprestimo.quantidade_parcelas; i++) {
    const dataVencimento = new Date();
    dataVencimento.setMonth(dataVencimento.getMonth() + i);

    await db.query(
      `INSERT INTO parcelas
      (emprestimo_id, numero_parcela, valor, data_vencimento, pago)
      VALUES ($1, $2, $3, $4, $5)`,
      [
        emprestimo.id,
        i,
        emprestimo.valor_parcela,
        dataVencimento,
        false
      ]
    );
  }
};
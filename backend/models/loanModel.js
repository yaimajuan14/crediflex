const db = require("../config/db");

exports.criarEmprestimo = async (dados) => {

const {
cliente_id,
valor_total,
quantidade_parcelas,
juros,
valor_total_com_juros,
valor_parcela,
data_inicio
} = dados;

const result = await db.query(
`INSERT INTO emprestimos
(cliente_id, valor_total, quantidade_parcelas, juros, valor_total_com_juros, valor_parcela, data_inicio)
VALUES ($1,$2,$3,$4,$5,$6,$7)
RETURNING *`,
[cliente_id, valor_total, quantidade_parcelas, juros, valor_total_com_juros, valor_parcela, data_inicio]
);

return result.rows[0];

};
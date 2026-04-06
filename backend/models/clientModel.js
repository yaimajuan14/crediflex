const db = require("../config/db");

exports.getAllClients = async () => {

const result = await db.query(
`SELECT id,nome,cpf,telefone
FROM users
WHERE role = 'cliente'
ORDER BY id`
);

return result.rows;

};

exports.getClientByCPF = async (cpf) => {

const result = await db.query(
`SELECT id,nome,cpf,telefone
FROM users
WHERE cpf = $1`,
[cpf]
);

return result.rows[0];

};

exports.updateClient = async (id,nome,telefone) => {

const result = await db.query(
`UPDATE users
SET nome=$1, telefone=$2
WHERE id=$3
RETURNING *`,
[nome,telefone,id]
);

return result.rows[0];

};
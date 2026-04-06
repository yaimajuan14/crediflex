const pool = require("../config/db");

const createUser = async (nome, cpf, cnpj, email, telefone, password, role) => {

    const result = await pool.query(
        "INSERT INTO users (nome, cpf, cnpj, email, telefone, password, role) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *",
        [nome, cpf, cnpj, email, telefone, password, role]
    );

    return result.rows[0];
};

const findUserByCPF = async (cpf) => {

    const result = await pool.query(
        `SELECT * FROM users WHERE regexp_replace(cpf, '\\D', '', 'g') = $1`,
        [cpf]
    );

    return result.rows[0];
};

const findUserByCNPJ = async (cnpj) => {

    const result = await pool.query(
        `SELECT * FROM users WHERE regexp_replace(cnpj, '\\D', '', 'g') = $1`,
        [cnpj]
    );

    return result.rows[0];
};

const updateUser = async (id, updates) => {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(updates).forEach(key => {
        if (updates[key] !== undefined) {
            fields.push(`${key} = $${paramIndex}`);
            values.push(updates[key]);
            paramIndex++;
        }
    });

    if (fields.length === 0) return null;

    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    values.push(id);

    const result = await pool.query(query, values);
    return result.rows[0];
};

module.exports = {
    createUser,
    findUserByCPF,
    findUserByCNPJ,
    updateUser
};
const bcrypt = require("bcrypt");
const userModel = require("../models/userModel");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

function normalizeDocumento(doc) {
    return doc.replace(/\D/g, '');
}

exports.register = async (req, res) => {

    try {

        let { nome, cpf, cnpj, email, telefone, role } = req.body;

        // Asegurar roles estandar: admin / funcionario / cliente
        if (!role) {
            return res.status(400).json({ error: "Role é obrigatório: admin, funcionario ou cliente" });
        }

        // Normalizar alias
        if (role === "employed" || role === "employee") {
            role = "funcionario";
        }

        if (role === "client") {
            role = "cliente";
        }

        if (!["admin", "funcionario", "cliente"].includes(role)) {
            return res.status(400).json({ error: "Role inválido. Use admin, funcionario ou cliente" });
        }

        if (role === "cliente" && !cnpj) {
            return res.status(400).json({ error: "CNPJ obrigatório para cliente" });
        }

        if ((role === "admin" || role === "funcionario") && !cpf) {
            return res.status(400).json({ error: "CPF obrigatório para admin/funcionario" });
        }

        const normalizedCpf = cpf ? normalizeDocumento(cpf) : null;
        const normalizedCnpj = cnpj ? normalizeDocumento(cnpj) : null;

        let identifier;
        let existingUser;

        if (role === "cliente") {
            identifier = normalizedCnpj;
            existingUser = await userModel.findUserByCNPJ(identifier);
        } else {
            identifier = normalizedCpf;
            existingUser = await userModel.findUserByCPF(identifier);
        }

        if (existingUser) {
            return res.status(400).json({ message: role === "cliente" ? "CNPJ já cadastrado" : "CPF já cadastrado" });
        }

        const hashedPassword = await bcrypt.hash(identifier, 10);

        const user = await userModel.createUser(
            nome,
            normalizedCpf,
            normalizedCnpj,
            email,
            telefone,
            hashedPassword,
            role
        );

        res.json(user);

    } catch (error) {

        res.status(500).json({ error: error.message });

    }

};
exports.login = async (req, res) => {

  const { documento, cnpj, cpf, password } = req.body;

  const rawDocumento = documento || cnpj || cpf;

  if (!rawDocumento || !password) {
    return res.status(400).json({ error: "Documento e senha são obrigatórios" });
  }

  try {

    const normalizedDoc = normalizeDocumento(rawDocumento);
    const normalizedPass = normalizeDocumento(password);

    const result = await db.query(
      `SELECT * FROM users
       WHERE regexp_replace(cpf, '\\D', '', 'g') = $1
          OR regexp_replace(cnpj, '\\D', '', 'g') = $1`,
      [normalizedDoc]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: "Usuário não encontrado" });
    }

    const user = result.rows[0];

    let validPassword = false;

    if (user.password && (user.password.startsWith("$2a$") || user.password.startsWith("$2b$") || user.password.startsWith("$2y$"))) {
      validPassword = await bcrypt.compare(normalizedPass, user.password);
    } else {
      validPassword = normalizeDocumento(user.password || "") === normalizedPass;
    }

    if (!validPassword) {
      return res.status(400).json({ error: "Senha inválida" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      "crediflex_secret",
      { expiresIn: "8h" }
    );

    res.json({
      message: "Login realizado com sucesso",
      token,
      user: {
        id: user.id,
        nome: user.nome,
        cpf: user.cpf,
        cnpj: user.cnpj,
        email: user.email,
        telefone: user.telefone,
        role: user.role
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }

};

exports.alterarSenha = async (req, res) => {
  try {
    const { senhaAtual, novaSenha } = req.body;
    const userId = parseInt(req.user.id);

    if(!senhaAtual || !novaSenha){
      return res.status(400).json({
        error: "Senha atual e nova senha são obrigatórias"
      });
    }

    const result = await db.query(
      "SELECT * FROM users WHERE id = $1",
      [userId]
    );

    if(result.rows.length === 0){
      return res.status(404).json({
        error: "Usuário não encontrado"
      });
    }

    const user = result.rows[0];

    const senhaValida = await bcrypt.compare(senhaAtual, user.password);

    if(!senhaValida){
      return res.status(400).json({
        error: "Senha atual inválida"
      });
    }

    const novaSenhaHash = await bcrypt.hash(novaSenha, 10);

    await db.query(
      "UPDATE users SET password = $1 WHERE id = $2",
      [novaSenhaHash, userId]
    );

    res.json({
      message: "Senha alterada com sucesso"
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.me = async (req, res) => {
  try {
    const userId = parseInt(req.user.id);

    const result = await db.query(
      `SELECT id, nome, cpf, cnpj, email, telefone, role
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        error: "Usuário não encontrado"
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
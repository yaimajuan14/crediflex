const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { verificarToken, somenteFuncionario } = require("../middleware/authMiddleware");
const userModel = require("../models/userModel");
const bcrypt = require("bcrypt");

/* criar usuário */
router.post("/", verificarToken, somenteFuncionario, async (req,res)=>{
  try{
    const { nome, cpf, cnpj, email, telefone, password, role } = req.body;

    if(!nome || !email || !telefone || !password || !role){
      return res.status(400).json({ error:"Preencha todos os campos obrigatórios" });
    }

    const normalizedCpf = cpf && cpf.trim() !== "" ? cpf.trim() : null;
    const normalizedCnpj = cnpj && cnpj.trim() !== "" ? cnpj.trim() : null;

    if(role === "cliente" && !normalizedCnpj){
      return res.status(400).json({ error:"CNPJ é obrigatório para clientes" });
    }

    if((role === "admin" || role === "funcionario") && !normalizedCpf){
      return res.status(400).json({ error:"CPF é obrigatório para administradores e funcionários" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.query(
      `INSERT INTO users (nome, cpf, cnpj, email, telefone, password, role)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [nome, normalizedCpf, normalizedCnpj, email, telefone, hashedPassword, role]
    );

    res.json({
      message:"Usuário criado com sucesso",
      user: result.rows[0]
    });

  }catch(error){
    if(error.code === '23505'){
      if(error.constraint === 'users_cpf_key'){
        return res.status(400).json({ error: "CPF já cadastrado" });
      }
      if(error.constraint === 'users_cnpj_key'){
        return res.status(400).json({ error: "CNPJ já cadastrado" });
      }
    }
    res.status(500).json({ error:error.message });
  }
});

/* atualizar perfil do usuário logado */
router.put("/profile", verificarToken, async (req, res) => {
  try {
    const userId = req.user.id; // assuming middleware sets req.user
    const { email, telefone } = req.body;

    const updates = {};
    if (email !== undefined) updates.email = email;
    if (telefone !== undefined) updates.telefone = telefone;

    const updatedUser = await userModel.updateUser(userId, updates);

    if (!updatedUser) {
      return res.status(400).json({ error: "Nenhuma atualização realizada" });
    }

    res.json({
      message: "Perfil atualizado com sucesso",
      user: updatedUser
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
const clientModel = require("../models/clientModel");
const db = require("../config/db");

exports.getClients = async (req,res)=>{

try{

const clients = await clientModel.getAllClients();

res.json(clients);

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.getClientCPF = async (req,res)=>{

try{

const { cpf } = req.params;

const client = await clientModel.getClientByCPF(cpf);

res.json(client);

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.updateClient = async (req,res)=>{

try{

const { id } = req.params;

const { nome,telefone } = req.body;

const client = await clientModel.updateClient(id,nome,telefone);

res.json(client);

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.getPerfilCliente = async (req,res)=>{
  try{
    const { cliente_id } = req.params;

    const cliente = await db.query(
      `SELECT id, nome, cpf, cnpj, email, telefone
       FROM users
       WHERE id = $1`,
      [cliente_id]
    );

    const emprestimos = await db.query(
      `SELECT *
       FROM emprestimos
       WHERE cliente_id = $1
       ORDER BY id DESC`,
      [cliente_id]
    );

    const totalEmprestado = await db.query(
      `SELECT COALESCE(SUM(valor_total_com_juros),0) as total
       FROM emprestimos
       WHERE cliente_id = $1`,
      [cliente_id]
    );

    const totalPago = await db.query(
      `SELECT COALESCE(SUM(valor),0) as total
       FROM parcelas
       WHERE pago = true
       AND emprestimo_id IN (
         SELECT id FROM emprestimos WHERE cliente_id = $1
       )`,
      [cliente_id]
    );

    res.json({
      cliente: cliente.rows[0],
      emprestimos: emprestimos.rows,
      totalEmprestado: totalEmprestado.rows[0].total,
      totalPago: totalPago.rows[0].total
    });

  }catch(error){
    res.status(500).json({ error:error.message });
  }
};

exports.buscarClientes = async (req,res)=>{
  try{
    const { termo } = req.query;

    if(!termo){
      return res.status(400).json({ error:"Informe CPF ou CNPJ" });
    }

    const termoNormalizado = termo
      .toLowerCase()
      .replace(/[\.\-\/\s]/g, "")
      .replace(/[^a-z0-9]/g, "");

    const result = await db.query(
      `SELECT id, nome, cpf, cnpj, email, telefone
       FROM users
       WHERE role = 'cliente'
       AND (
         REPLACE(REPLACE(REPLACE(REPLACE(LOWER(cpf), '.', ''), '-', ''), '/', ''), ' ', '') ILIKE $1
         OR REPLACE(REPLACE(REPLACE(REPLACE(LOWER(cnpj), '.', ''), '-', ''), '/', ''), ' ', '') ILIKE $1
         OR cpf ILIKE $2
         OR cnpj ILIKE $2
       )
       ORDER BY id DESC`,
      [`%${termoNormalizado}%`, `%${termo}%`]
    );

    res.json(result.rows);

  }catch(error){
    res.status(500).json({ error:error.message });
  }
};


exports.getScoreCliente = async (req,res)=>{

try{

const { cliente_id } = req.params;

/* total parcelas */
const totalParcelas = await db.query(
`SELECT COUNT(*) as total
FROM parcelas
WHERE emprestimo_id IN (
SELECT id FROM emprestimos WHERE cliente_id = $1
)`,
[cliente_id]
);

/* parcelas atrasadas */
const atrasadas = await db.query(
`SELECT COUNT(*) as total
FROM parcelas
WHERE pago = false
AND data_vencimento < CURRENT_DATE
AND emprestimo_id IN (
SELECT id FROM emprestimos WHERE cliente_id = $1
)`,
[cliente_id]
);

let score = 100;

score -= atrasadas.rows[0].total * 10;

if(score < 0) score = 0;

let classificacao = "Cliente confiável";

if(score < 70) classificacao = "Cliente médio";

if(score < 40) classificacao = "Cliente arriscado";

res.json({
score,
classificacao
});

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.editarCliente = async (req,res)=>{
  try{
    const { id } = req.params;
    const { nome, email, telefone } = req.body;

    if(!nome || !email || !telefone){
      return res.status(400).json({ error:"Nome, e-mail e telefone são obrigatórios" });
    }

    const result = await db.query(
      `UPDATE users
       SET nome = $1,
           email = $2,
           telefone = $3
       WHERE id = $4
       RETURNING id, nome, cpf, cnpj, email, telefone`,
      [nome, email, telefone, id]
    );

    if(!result.rows.length){
      return res.status(404).json({ error:"Cliente não encontrado" });
    }

    res.json({
      message:"Cliente atualizado com sucesso",
      cliente: result.rows[0]
    });

  }catch(error){
    res.status(500).json({ error:error.message });
  }
};
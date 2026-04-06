const loanModel = require("../models/loanModel");
const loanService = require("../services/loanService");
const db = require("../config/db");
const pdfService = require("../services/pdfService");


exports.criarEmprestimo = async (req,res)=>{

try{

const { cliente_cnpj, valor_total, quantidade_parcelas, juros, valor_total_com_juros, valor_parcela, data_inicio } = req.body;

if(!cliente_cnpj || !valor_total || !quantidade_parcelas){
  return res.status(400).json({ error: "Dados incompletos para criar empréstimo" });
}

// Buscar cliente por CNPJ normalizado
const clienteResult = await db.query(
`SELECT id, nome, cpf, cnpj
 FROM users
 WHERE regexp_replace(cnpj, '\\D', '', 'g') = $1
   AND role IN ('cliente', 'client')`,
[cliente_cnpj]
);

if(clienteResult.rows.length === 0){
  return res.status(404).json({ error: "Cliente não encontrado com o CNPJ informado" });
}

const cliente = clienteResult.rows[0];
const cliente_id = cliente.id;

/* crear préstamo con juros */
const novoEmprestimo = await loanModel.criarEmprestimo({
  cliente_id,
  valor_total,
  quantidade_parcelas,
  juros,
  valor_total_com_juros,
  valor_parcela,
  data_inicio
});

/* generar parcelas */
await loanService.gerarParcelas(novoEmprestimo);

/* buscar cliente novamente para PDF */
const clienteParaPDF = cliente;

/* generar contrato PDF */
const contrato = await pdfService.gerarContrato(clienteParaPDF, novoEmprestimo);

/* guardar contrato en BD */
await db.query(
`UPDATE emprestimos
SET contrato_pdf = $1
WHERE id = $2`,
[contrato, novoEmprestimo.id]
);

res.json({
message:"Empréstimo criado com contrato automático",
emprestimo: novoEmprestimo
});

}catch(error){

res.status(500).json({error:error.message});

}

};



exports.getEmprestimosCliente = async (req,res)=>{

try{

const { cliente_id } = req.params;

const result = await db.query(
`SELECT * FROM emprestimos
WHERE cliente_id = $1`,
[cliente_id]
);

res.json(result.rows);

}catch(error){

res.status(500).json({error:error.message});

}

};



exports.getParcelas = async (req,res)=>{

try{

const { emprestimo_id } = req.params;

const result = await db.query(
`SELECT * FROM parcelas
WHERE emprestimo_id = $1
ORDER BY numero_parcela`,
[emprestimo_id]
);

res.json(result.rows);

}catch(error){

res.status(500).json({error:error.message});

}

};



exports.pagarParcela = async (req,res)=>{

try{

const { parcela_id } = req.params;

await db.query(
`UPDATE parcelas
SET pago = true,
data_pagamento = CURRENT_DATE
WHERE id = $1`,
[parcela_id]
);

res.json({
message:"Parcela paga com sucesso"
});

}catch(error){

res.status(500).json({error:error.message});

}

};



exports.uploadContrato = async (req,res)=>{

try{

if(!req.file){
return res.status(400).json({
error:"Nenhum arquivo enviado"
});
}

const { emprestimo_id } = req.params;

const filePath = req.file.filename;

await db.query(
`UPDATE emprestimos
SET contrato_pdf = $1
WHERE id = $2`,
[filePath, emprestimo_id]
);

res.json({
message:"Contrato enviado com sucesso",
arquivo:filePath
});

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.getEmprestimos = async (req,res)=>{
  try{
    // Primero verificar si hay empréstimos
    const emprestimosCheck = await db.query(`SELECT COUNT(*) as count FROM emprestimos`);
    console.log("Total empréstimos na BD:", emprestimosCheck.rows[0].count);

    const result = await db.query(`
      SELECT e.*, u.cpf as cnpj, u.nome as cliente_nome
      FROM emprestimos e
      LEFT JOIN users u ON e.cliente_id = u.id
      ORDER BY e.id DESC
    `);

    console.log("Empréstimos encontrados:", result.rows.length); // Debug
    if (result.rows.length > 0) {
      console.log("Primeiro empréstimo:", result.rows[0]); // Debug
    }

    res.json(result.rows);

  }catch(error){
    console.error("Erro em getEmprestimos:", error); // Debug
    res.status(500).json({ error:error.message });
  }
};

exports.getDashboard = async (req,res)=>{

try{

const totalEmprestado = await db.query(`
SELECT COALESCE(SUM(valor_total_com_juros),0) as total
FROM emprestimos
`);

const totalRecebido = await db.query(`
SELECT COALESCE(SUM(valor),0) as total
FROM parcelas
WHERE pago = true
`);

const parcelasPendentes = await db.query(`
SELECT COUNT(*) as total
FROM parcelas
WHERE pago = false
`);

res.json({

totalEmprestado: totalEmprestado.rows[0].total,

totalRecebido: totalRecebido.rows[0].total,

parcelasPendentes: parcelasPendentes.rows[0].total

});

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.getCobrancas = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT
        parcelas.id,
        parcelas.emprestimo_id,
        parcelas.numero_parcela,
        parcelas.valor,
        parcelas.data_vencimento,
        parcelas.pago,
        parcelas.data_pagamento,
        users.nome AS cliente_nome,
        users.cnpj AS cliente_cnpj
      FROM parcelas
      INNER JOIN emprestimos ON parcelas.emprestimo_id = emprestimos.id
      INNER JOIN users ON emprestimos.cliente_id = users.id
      ORDER BY parcelas.data_vencimento ASC, parcelas.id ASC
    `);

    const cobrancas = result.rows.map((parcela) => {
      let status = "pendente";

      if (parcela.pago) {
        status = "pago";
      } else if (parcela.data_vencimento) {
        const hoje = new Date();
        const vencimento = new Date(parcela.data_vencimento);
        hoje.setHours(0,0,0,0);
        vencimento.setHours(0,0,0,0);

        if (vencimento < hoje) {
          status = "atrasado";
        }
      }

      return { ...parcela, status };
    });

    res.json(cobrancas);

  } catch (error) {
    console.error("Erro em getCobrancas:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.downloadContrato = async (req,res)=>{

try{

const { emprestimo_id } = req.params;

const result = await db.query(
`SELECT contrato_pdf
FROM emprestimos
WHERE id = $1`,
[emprestimo_id]
);

if(result.rows.length === 0){

return res.status(404).json({
error:"Contrato não encontrado"
});

}

const arquivo = result.rows[0].contrato_pdf;

res.download(`uploads/${arquivo}`);

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.getAllEmprestimos = async (req,res)=>{

try{

const result = await db.query(
`SELECT * FROM emprestimos ORDER BY id DESC`
);

res.json(result.rows);

}catch(error){

res.status(500).json({error:error.message});

}

};

exports.getMeusEmprestimos = async (req, res) => {
  try {
    const userId = parseInt(req.user.id);

    const result = await db.query(
      `SELECT *
       FROM emprestimos
       WHERE cliente_id = $1
       ORDER BY id DESC`,
      [userId]
    );

    res.json(result.rows);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMinhasParcelas = async (req, res) => {
  try {
    const userId = parseInt(req.user.id);

    const result = await db.query(
      `SELECT parcelas.*
       FROM parcelas
       INNER JOIN emprestimos ON parcelas.emprestimo_id = emprestimos.id
       WHERE emprestimos.cliente_id = $1
       ORDER BY parcelas.numero_parcela ASC`,
      [userId]
    );

    res.json(result.rows);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
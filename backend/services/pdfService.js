const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

exports.gerarContrato = (cliente, emprestimo) => {

return new Promise((resolve,reject)=>{

try{

const nomeArquivo = `contrato-${cliente.id}-${Date.now()}.pdf`;

const filePath = path.join(__dirname, "../../uploads", nomeArquivo);

const doc = new PDFDocument({ margin: 50 });

const stream = fs.createWriteStream(filePath);

doc.pipe(stream);

/* ===== HEADER ===== */
doc
.fontSize(20)
.text("CONTRATO DE EMPRÉSTIMO", { align: "center" });

doc.moveDown();

/* ===== CLIENTE ===== */
doc
.fontSize(12)
.text(`Cliente: ${cliente.nome}`)
.text(`CPF: ${cliente.cpf}`);

doc.moveDown();

/* ===== EMPRÉSTIMO ===== */
doc
.text(`Valor total: R$ ${emprestimo.valor_total}`)
.text(`Juros (20%): R$ ${emprestimo.juros}`)
.text(`Total com juros: R$ ${emprestimo.valor_total_com_juros}`)
.text(`Parcelas: ${emprestimo.quantidade_parcelas}`)
.text(`Valor por parcela: R$ ${emprestimo.valor_parcela}`);

doc.moveDown();

/* ===== CLÁUSULAS ===== */
doc
.text("CLÁUSULAS", { underline: true })
.moveDown();

doc.text("1. O cliente se compromete a pagar todas as parcelas nas datas acordadas.");
doc.text("2. Em caso de atraso, poderão ser aplicadas multas.");
doc.text("3. O não pagamento poderá resultar em ações legais.");

doc.moveDown(2);

/* ===== ASSINATURA ===== */
doc.text("______________________________");
doc.text("Assinatura do Cliente");

doc.moveDown();

doc.text(`Data: ${new Date().toLocaleDateString()}`);

/* FINALIZAR */
doc.end();

stream.on("finish", ()=>{
resolve(nomeArquivo);
});

}catch(error){
reject(error);
}

});

};
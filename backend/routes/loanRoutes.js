const express = require("express");
const router = express.Router();
const loanController = require("../controllers/loanController");
const { verificarToken, somenteFuncionario, somenteCliente } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

/* =========================
   ROTAS DO CLIENTE
========================= */
router.get(
  "/me",
  verificarToken,
  somenteCliente,
  loanController.getMeusEmprestimos
);

router.get(
  "/parcelas/me",
  verificarToken,
  somenteCliente,
  loanController.getMinhasParcelas
);

/* =========================
   ROTAS DO FUNCIONÁRIO
========================= */
router.post(
  "/criar",
  verificarToken,
  somenteFuncionario,
  loanController.criarEmprestimo
);

router.get(
  "/listar",
  verificarToken,
  somenteFuncionario,
  loanController.getEmprestimos
);

router.get(
  "/cliente/:cliente_id",
  verificarToken,
  somenteFuncionario,
  loanController.getEmprestimosCliente
);

router.get(
  "/dashboard",
  verificarToken,
  somenteFuncionario,
  loanController.getDashboard
);

router.post(
  "/upload",
  verificarToken,
  somenteFuncionario,
  upload.single("file"),
  loanController.uploadContrato
);

router.get(
  "/cobrancas",
  verificarToken,
  somenteFuncionario,
  loanController.getCobrancas
);

router.put(
  "/cobrancas/pagar/:id",
  verificarToken,
  somenteFuncionario,
  loanController.pagarParcela
);

router.post(
  "/upload-contrato/:emprestimo_id",
  verificarToken,
  somenteFuncionario,
  upload.single("contrato"),
  loanController.uploadContrato
);

/* =========================
   CONTRATO
========================= */
router.get(
  "/contrato/:emprestimo_id",
  verificarToken,
  loanController.downloadContrato
);

/* =========================
   PARCELAS
========================= */
router.get(
  "/:emprestimo_id/parcelas",
  verificarToken,
  somenteFuncionario,
  loanController.getParcelas
);

router.put(
  "/pagar/:parcela_id",
  verificarToken,
  somenteFuncionario,
  loanController.pagarParcela
);

module.exports = router;
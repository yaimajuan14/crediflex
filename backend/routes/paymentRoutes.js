const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const { verificarToken, somenteFuncionario } = require("../middleware/authMiddleware");

router.post("/pix/pagar", verificarToken, paymentController.registrarPagamentoPix);
router.get("/pix/me", verificarToken, paymentController.listarPagamentosCliente);
router.get("/pix/pendentes", verificarToken, somenteFuncionario, paymentController.listarPagamentosPendentes);
router.put("/pix/confirmar/:id", verificarToken, somenteFuncionario, paymentController.confirmarPagamentoPix);
router.put("/pix/recusar/:id", verificarToken, somenteFuncionario, paymentController.recusarPagamentoPix);

module.exports = router;
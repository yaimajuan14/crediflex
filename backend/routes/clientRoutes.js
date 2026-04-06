const express = require("express");
const router = express.Router();
const clientController = require("../controllers/clientController");
const { verificarToken, somenteFuncionario } = require("../middleware/authMiddleware");

router.get("/", verificarToken, somenteFuncionario, clientController.getClients);

router.get("/buscar", verificarToken, somenteFuncionario, clientController.buscarClientes);

router.get("/perfil/:cliente_id", verificarToken, somenteFuncionario, clientController.getPerfilCliente);

router.get("/score/:cliente_id", verificarToken, somenteFuncionario, clientController.getScoreCliente);

router.put("/editar/:id", verificarToken, somenteFuncionario, clientController.editarCliente);

router.get(
"/perfil/:cliente_id",
verificarToken,
somenteFuncionario,
clientController.getPerfilCliente
);

router.get(
"/buscar",
verificarToken,
somenteFuncionario,
clientController.buscarClientes
);

router.get(
"/score/:cliente_id",
verificarToken,
somenteFuncionario,
clientController.getScoreCliente
);

module.exports = router;

const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { verificarToken } = require("../middleware/authMiddleware");

router.post("/register", authController.register);
router.post("/login", authController.login);
router.put("/alterar-senha", verificarToken, authController.alterarSenha);
router.get("/me", verificarToken, authController.me);

module.exports = router;
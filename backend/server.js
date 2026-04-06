const authRoutes = require("./routes/authRoutes");
const pool = require("./config/db");
const express = require("express");
const cors = require("cors");
const loanRoutes = require("./routes/loanRoutes");
const clientRoutes = require("./routes/clientRoutes");
const userRoutes = require("./routes/userRoutes");
const path = require("path");
const paymentRoutes = require("./routes/paymentRoutes");


const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/emprestimos", loanRoutes);
app.use("/api/clientes", clientRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/users", userRoutes);
app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/api/pagamentos", paymentRoutes);

app.get("/", (req, res) => {
    res.send("CrediFlex API funcionando 🚀");
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});

pool.connect()
.then(() => {
    console.log("Banco de dados conectado 🚀");
})
.catch(err => {
    console.error("Erro ao conectar no banco:", err);
});
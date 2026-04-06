CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100),
    cpf VARCHAR(14) UNIQUE,
    cnpj VARCHAR(18) UNIQUE,
    email VARCHAR(100),
    telefone VARCHAR(20),
    password TEXT,
    role VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE emprestimos (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER REFERENCES users(id),
    valor_total NUMERIC,
    quantidade_parcelas INTEGER,
    juros NUMERIC,
    valor_total_com_juros NUMERIC,
    valor_parcela NUMERIC,
    data_inicio DATE,
    contrato_pdf TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parcelas (
    id SERIAL PRIMARY KEY,
    emprestimo_id INTEGER REFERENCES emprestimos(id),
    numero_parcela INTEGER,
    valor NUMERIC,
    data_vencimento DATE,
    pago BOOLEAN DEFAULT FALSE,
    data_pagamento DATE
);

CREATE TABLE loans (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    total_amount NUMERIC,
    installments INTEGER,
    installment_value NUMERIC,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    loan_id INTEGER REFERENCES loans(id),
    installment_number INTEGER,
    amount NUMERIC,
    status VARCHAR(20),
    payment_date TIMESTAMP
);

CREATE TABLE contracts (
    id SERIAL PRIMARY KEY,
    loan_id INTEGER REFERENCES loans(id),
    file_path TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
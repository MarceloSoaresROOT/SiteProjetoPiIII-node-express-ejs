-- =====================================================================
-- GreenGo - Ajustes no banco da versão v7
-- Rodar UMA vez no MySQL Workbench, conectado ao banco PFS1_10442521970,
-- ANTES de subir o código novo.
-- (os WHERE com "id > 0" são por causa do Safe Update do Workbench)
-- =====================================================================

USE PFS1_10442521970;

-- 1) Cliente pessoa jurídica
--    tb_pessoa_juridica agora guarda fornecedor E cliente.
--    Tudo o que já existe é fornecedor.
ALTER TABLE tb_pessoa_juridica
    ADD COLUMN tipo_cadastro VARCHAR(20) NOT NULL DEFAULT 'FORNECEDOR';

-- 2) Aviso para o cliente quando o funcionário aprova o pedido
--    (confirma o pagamento em Contas a receber)
ALTER TABLE tb_pedido
    ADD COLUMN notificado CHAR(1) NOT NULL DEFAULT 'N';

--    pedidos que já estavam pagos não geram aviso
UPDATE tb_pedido SET notificado = 'S'
 WHERE id_pedido > 0 AND status = 'Pago';

-- 3) Compra em duas etapas: REGISTRADA -> LOTE REGISTRADO
--    As compras antigas já criaram lote e estoque,
--    então passam direto para LOTE REGISTRADO.
UPDATE tb_compra SET status = 'LOTE REGISTRADO'
 WHERE id_compra > 0 AND status = 'REGISTRADA';

--    o lote nasce pendente (sem validade) na compra
ALTER TABLE tb_lote
    MODIFY COLUMN data_validade DATE NULL DEFAULT NULL;

-- Conferência
SELECT tipo_cadastro, COUNT(*) AS total
  FROM tb_pessoa_juridica GROUP BY tipo_cadastro;
SELECT status, COUNT(*) AS total FROM tb_compra GROUP BY status;

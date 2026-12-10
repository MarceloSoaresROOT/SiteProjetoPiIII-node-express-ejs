-- =====================================================================
-- GreenGo - Apaga os lotes de TESTE antigos que nunca foram usados
-- Rodar no MySQL Workbench, conectado ao banco PFS1_10442521970.
--
-- Lote de teste = lote que NÃO veio de uma compra (sem tb_item_compra).
-- Só apaga os que não aparecem em nenhum pedido, promoção, descarte
-- ou devolução. Os que já foram usados ficam no histórico (eles só
-- não aparecem mais na tela de Descarte / Devolução).
--
-- O estoque do produto (tb_produto.qnt) é corrigido: a quantidade
-- que estava nesses lotes sai do produto.
--
-- Os lotes de teste já usados têm o estoque zerado (passo 4)
-- e essa quantidade também sai do produto.
--
-- Rode por partes: primeiro o passo 1 e confira a lista.
-- =====================================================================

USE PFS1_10442521970;

-- 1) Lotes que serão apagados (confira antes de seguir)
DROP TEMPORARY TABLE IF EXISTS tmp_lotes_teste;

CREATE TEMPORARY TABLE tmp_lotes_teste AS
SELECT l.id_lote, l.numero_lote, l.id_produto, l.quantidade_atual
  FROM tb_lote l
 WHERE NOT EXISTS (SELECT 1 FROM tb_item_compra ic    WHERE ic.id_lote = l.id_lote)
   AND NOT EXISTS (SELECT 1 FROM tb_item_pedido ip    WHERE ip.id_lote = l.id_lote)
   AND NOT EXISTS (SELECT 1 FROM tb_item_promocao ipr WHERE ipr.id_lote = l.id_lote)
   AND NOT EXISTS (SELECT 1 FROM tb_item_descarte idc WHERE idc.id_lote = l.id_lote)
   AND NOT EXISTS (SELECT 1 FROM tb_item_devolucao idv WHERE idv.id_lote = l.id_lote);

SELECT t.id_lote, t.numero_lote, p.nome AS produto,
       t.quantidade_atual
  FROM tmp_lotes_teste t
 INNER JOIN tb_produto p ON p.id_produto = t.id_produto
 ORDER BY p.nome, t.numero_lote;

-- 2) Tira do estoque do produto e apaga os lotes (tudo ou nada)
SET SQL_SAFE_UPDATES = 0;
START TRANSACTION;

UPDATE tb_produto p
 INNER JOIN (SELECT id_produto, SUM(quantidade_atual) AS qtd
               FROM tmp_lotes_teste
              GROUP BY id_produto) t
    ON t.id_produto = p.id_produto
   SET p.qnt = GREATEST(p.qnt - t.qtd, 0);

DELETE l
  FROM tb_lote l
 INNER JOIN tmp_lotes_teste t ON t.id_lote = l.id_lote;

COMMIT;
SET SQL_SAFE_UPDATES = 1;

-- 3) Conferência: lotes sem compra que sobraram (os já usados)
SELECT l.id_lote, l.numero_lote, p.nome AS produto,
       l.quantidade_atual
  FROM tb_lote l
 INNER JOIN tb_produto p ON p.id_produto = l.id_produto
 WHERE NOT EXISTS (SELECT 1 FROM tb_item_compra ic WHERE ic.id_lote = l.id_lote);

-- 4) Lotes de teste que JÁ foram usados (ficam no histórico):
--    zera o estoque deles e tira essa quantidade do produto,
--    para não serem mais vendidos na loja
DROP TEMPORARY TABLE IF EXISTS tmp_lotes_usados;

CREATE TEMPORARY TABLE tmp_lotes_usados AS
SELECT l.id_lote, l.id_produto, l.quantidade_atual
  FROM tb_lote l
 WHERE l.quantidade_atual > 0
   AND NOT EXISTS (SELECT 1 FROM tb_item_compra ic WHERE ic.id_lote = l.id_lote);

SET SQL_SAFE_UPDATES = 0;
START TRANSACTION;

UPDATE tb_produto p
 INNER JOIN (SELECT id_produto, SUM(quantidade_atual) AS qtd
               FROM tmp_lotes_usados
              GROUP BY id_produto) t
    ON t.id_produto = p.id_produto
   SET p.qnt = GREATEST(p.qnt - t.qtd, 0);

UPDATE tb_lote l
 INNER JOIN tmp_lotes_usados t ON t.id_lote = l.id_lote
   SET l.quantidade_atual = 0;

COMMIT;
SET SQL_SAFE_UPDATES = 1;

-- Conferência: agora todo lote sem compra deve estar com estoque 0
SELECT l.id_lote, l.numero_lote, p.nome AS produto,
       l.quantidade_atual
  FROM tb_lote l
 INNER JOIN tb_produto p ON p.id_produto = l.id_produto
 WHERE NOT EXISTS (SELECT 1 FROM tb_item_compra ic WHERE ic.id_lote = l.id_lote);

DROP TEMPORARY TABLE IF EXISTS tmp_lotes_teste;
DROP TEMPORARY TABLE IF EXISTS tmp_lotes_usados;

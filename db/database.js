const mysql = require('mysql2')

class Database {

    #conexao;

    get conexao() { return this.#conexao;} set conexao(conexao) { this.#conexao = conexao; }

    constructor() {

        this.#conexao = mysql.createPool({
            host: '132.226.245.178', //endereço do nosso banco de dados na nuvem
            database: 'PFS1_10442521970', //a database de cada um de vocês possui a nomenclatura PFS2_(RA)
            user: '10442521970', // usuario e senha de cada um de vocês é o RA
            password: '10442521970',
            idleTimeout: 30000,
            connectionLimit: 50
        });
    }

    ExecutaComando(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results);
            });
        })
    }

    ExecutaComandoNonQuery(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results.affectedRows > 0);
            });
        })
    }

    ExecutaComandoLastInserted(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results.insertId);
            });
        })
    }

    // -------------------------------------------------
    // TRANSAÇÃO EM BANCO DE DADOS
    // (exigida na documentação para Efetuar Compra,
    //  Definir Promoção e Efetuar Descarte)
    //
    // Todos os comandos rodam na MESMA conexão.
    // Se todos derem certo  -> COMMIT (grava tudo)
    // Se qualquer um falhar -> ROLLBACK (desfaz tudo)
    //
    // Como usar no model:
    //
    //   await conexao.ExecutaTransacao(
    //     async function (executar) {
    //       let r = await executar(
    //         "insert into tb_compra (...) values (?)",
    //         [valor]
    //       );
    //       let idCompra = r.insertId;
    //       await executar("update ...", [idCompra]);
    //     }
    //   );
    // -------------------------------------------------
    async ExecutaTransacao(comandos) {

        // pega UMA conexão do pool para a transação
        let cnn = await this.#conexao
            .promise()
            .getConnection();

        try {
            await cnn.beginTransaction();

            // função que o model usa para rodar cada
            // comando dentro desta mesma transação
            let executar = async function (sql, valores) {
                let [resultado] = await cnn.query(
                    sql, valores
                );
                return resultado;
            };

            let retorno = await comandos(executar);

            await cnn.commit();

            return retorno;
        }
        catch (erro) {
            await cnn.rollback();
            throw erro;
        }
        finally {
            // devolve a conexão para o pool
            cnn.release();
        }
    }

}

module.exports = Database;

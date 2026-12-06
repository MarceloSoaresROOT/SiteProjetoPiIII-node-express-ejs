const Pedido = require("../models/pedidoModel");
const PedidoController = require("../controllers/pedidoController");

const DIAS_LIMITE = 3;                 // prazo para o pedido ficar pendente
const INTERVALO = 60 * 60 * 1000;      // verifica a cada 1 hora

async function expirarPedidos()
{
    try {
        let controller = new PedidoController();
        let vencidos = await new Pedido().listarPendentesVencidos(DIAS_LIMITE);

        for (let i = 0; i < vencidos.length; i++)
        {
            let r = await controller.cancelarPedido(vencidos[i].id_pedido, "Expirado");
            console.log("Pedido " + vencidos[i].id_pedido + (r.ok ? " expirado e estoque devolvido." : " não expirado: " + r.msg));
        }
    } catch (erro) {
        console.log("Erro ao expirar pedidos:", erro);
    }
}

function iniciar()
{
    expirarPedidos();                          // roda ao subir o servidor
    setInterval(expirarPedidos, INTERVALO);    // e depois a cada hora
}

module.exports = { iniciar };

const galeria = document.getElementById("galeria-fotos");
const botaoAdicionar = document.getElementById("btn-adicionar");
const inputFoto = document.getElementById("input-foto");

// Carrega as fotos ao abrir a página
document.addEventListener("DOMContentLoaded", carregarFotos);

// Abre o seletor de arquivos
botaoAdicionar.addEventListener("click", function () {
    inputFoto.click();
});

// Quando uma imagem é selecionada
inputFoto.addEventListener("change", cadastrarFoto);

async function chamarPhp(url, opcoes) {

    const resposta = await fetch(url, opcoes);
    const texto = await resposta.text();

    let resultado;

    try {
        resultado = JSON.parse(texto);
    } catch (e) {
        console.error(url, resposta.status, texto);
        throw new Error("Resposta inválida do servidor.");
    }

    if (!resultado.sucesso) {
        throw new Error(resultado.mensagem);
    }

    return resultado;
}

// Busca as imagens no banco
async function carregarFotos() {

    try {

        const resultado = await chamarPhp("listar_fotos.php");

        galeria.replaceChildren();

        resultado.fotos.forEach(function (foto) {

            const card = document.createElement("div");
            card.className = "card-foto";

            const imagem = document.createElement("img");
            imagem.src = foto.caminho_arquivo;
            imagem.alt = foto.nome_arquivo;

            const botaoExcluir = document.createElement("button");
            botaoExcluir.textContent = "Excluir";

            botaoExcluir.addEventListener("click", function () {
                excluirFoto(foto.id_foto);
            });

            card.append(imagem, botaoExcluir);

            galeria.appendChild(card);
        });

        if (resultado.fotos.length === 0) {
            galeria.textContent = "Nenhuma foto cadastrada.";
        }

    } catch (erro) {
        console.error(erro);
        galeria.textContent = erro.message;
    }
}

// Envia uma nova imagem
async function cadastrarFoto() {

    const arquivo = inputFoto.files[0];

    if (!arquivo) return;

    const dados = new FormData();

    dados.append("foto", arquivo);

    try {

        await chamarPhp("cadastrar_foto.php", {
            method: "POST",
            body: dados
        });

        alert("Foto cadastrada com sucesso!");

        inputFoto.value = "";

        carregarFotos();

    } catch (erro) {

        alert(erro.message);

    }
}

// Exclui uma imagem
async function excluirFoto(id) {

    if (!confirm("Deseja realmente excluir esta imagem?")) {
        return;
    }

    try {

        await chamarPhp("excluir_foto.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: id })
        });

        carregarFotos();

    } catch (erro) {

        alert(erro.message);

    }
}
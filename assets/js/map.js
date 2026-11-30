// Região aproximada de Rio do Sul e arredores.
const LIMITES_REGIAO = {
    north: -26.85,
    south: -27.65,
    west: -50.10,
    east: -49.20
};

// Coordenadas aproximadas do centro de Rio do Sul.
const CENTRO_RIO_DO_SUL = {
    lat: -27.2145,
    lng: -49.6430
};

let mapa = null;
let marcadores = [];

// Guarda o marcador de cada ponto pelo id do banco, para achar o marcador ao editar ou excluir.
let marcadoresPorId = {};

// Marcador vermelho temporário: mostra o local escolhido antes de salvar.
let marcadorSelecao = null;

// O Google chama esta função sozinho quando recusa a chave da API
// (chave errada, sem permissão ou com restrição de domínio).
window.gm_authFailure = function () {
    alert("O Google Maps recusou a chave da API. Confira a chave e as restrições dela no Google Cloud Console.");
};

/**
 * Chama um arquivo PHP e devolve o JSON já convertido.
 * Os PHP sempre respondem com "sucesso" (true/false): é ele que decide se deu certo.
 * Se algo der errado, lança um erro com a mensagem que deve aparecer para o usuário.
 */
async function chamarPhp(url, opcoes) {
    let resposta;

    try {
        resposta = await fetch(url, opcoes);
    } catch (e) {
        throw new Error("Não foi possível comunicar com o servidor.");
    }

    const texto = await resposta.text();
    let resultado;

    try {
        resultado = JSON.parse(texto);
    } catch (e) {
        // Não é JSON: arquivo não encontrado (404), erro do PHP, página sendo aberta sem servidor PHP...
        console.error(url, "-> HTTP", resposta.status, "| resposta:", texto.slice(0, 300));
        throw new Error("O servidor não devolveu JSON em " + url + " (HTTP " + resposta.status + "). Veja o console (F12).");
    }

    if (!resultado.sucesso) {
        throw new Error(resultado.mensagem || "Erro ao chamar " + url + ".");
    }

    return resultado;
}

function initMap() {
    const divMapa = document.getElementById("mapa");

    const limites = new google.maps.LatLngBounds(
        {
            lat: LIMITES_REGIAO.south,
            lng: LIMITES_REGIAO.west
        },
        {
            lat: LIMITES_REGIAO.north,
            lng: LIMITES_REGIAO.east
        }
    );

    // Inicialização do mapa.
    mapa = new google.maps.Map(divMapa, {
        mapTypeId: "satellite",
        mapId: "DEMO_MAP_ID",

        // Centraliza o mapa em Rio do Sul.
        center: CENTRO_RIO_DO_SUL,

        // Zoom inicial.
        zoom: 11,

        // Permite arrastar o mapa e dar zoom; a navegação fica limitada
        // à região definida em "restriction" abaixo.
        draggable: true,
        gestureHandling: "greedy",
        keyboardShortcuts: true,
        scrollwheel: true,
        zoomControl: true,
        disableDoubleClickZoom: false,

        // Restringe a navegação à região configurada.
        restriction: {
            latLngBounds: limites,
            strictBounds: true
        }
    });

    configurarFormulario();

    // Clique no mapa: posiciona o marcador vermelho e envia as coordenadas ao formulário.
    mapa.addListener("click", function (evento) {
        if (!evento.latLng) {
            return;
        }

        selecionarLocalizacao(evento.latLng);
    });

    // Ao abrir o site, busca os pontos salvos no banco e mostra na tela.
    carregarPontos();
}

/**
 * Busca os pontos no banco (listar_pontos.php) e desenha marcadores + lista.
 */
async function carregarPontos() {
    const lista = document.getElementById("lista-pontos");

    try {
        const resultado = await chamarPhp("listar_pontos.php");

        limparMarcadores();
        lista.replaceChildren();

        // Os pontos chegam do mais novo para o mais antigo: cada um entra no fim da lista.
        resultado.pontos.forEach(function (ponto) {
            adicionarPonto(ponto, true);
        });

        mostrarListaVaziaSeNecessario();
        atualizarContador();
    } catch (erro) {
        console.error("Erro ao carregar pontos:", erro);
        lista.textContent = erro.message;
    }
}

/**
 * Mostra "N pontos cadastrados" no topo da lista.
 */
function atualizarContador() {
    const total = document.querySelectorAll("#lista-pontos .ponto-item").length;
    const contador = document.getElementById("contador-pontos");

    contador.textContent = total + (total === 1 ? " ponto cadastrado" : " pontos cadastrados");
}

/**
 * Se a lista ficou sem nenhum ponto, mostra uma mensagem no lugar.
 */
function mostrarListaVaziaSeNecessario() {
    const lista = document.getElementById("lista-pontos");

    if (lista.querySelector(".ponto-item")) {
        return;
    }

    const aviso = document.createElement("p");
    aviso.className = "lista-vazia";
    aviso.textContent = "Nenhum ponto turístico cadastrado ainda. Clique no mapa para adicionar o primeiro.";
    lista.replaceChildren(aviso);
}

/**
 * Leva o mapa até o marcador do ponto.
 */
function irParaPonto(id) {
    const marcador = marcadoresPorId[id];

    if (!marcador) {
        return;
    }

    mapa.panTo(marcador.position);
    mapa.setZoom(16);
}

/**
 * Mostra um ponto no mapa (marcador) e na lateral (lista).
 * aoFinal = true coloca o item no fim da lista (usado ao carregar do banco);
 * senão ele entra no topo (ponto recém-cadastrado).
 */
function adicionarPonto(ponto, aoFinal) {
    const marcador = adicionarMarcador(
        ponto.latitude,
        ponto.longitude,
        ponto.nome_ponto
    );

    if (marcador) {
        marcadoresPorId[ponto.id_ponto_turistico] = marcador;
    }

    const lista = document.getElementById("lista-pontos");

    // Remove a mensagem de "nenhum ponto" se ela estiver lá.
    if (!lista.querySelector(".ponto-item")) {
        lista.replaceChildren();
    }

    const item = document.createElement("article");
    item.className = "ponto-item";

    // Clicar no cartão leva o mapa até o ponto (menos nos botões e campos do cartão).
    item.addEventListener("click", function (evento) {
        if (item.classList.contains("editando") || evento.target.closest("button, input, textarea")) {
            return;
        }
        irParaPonto(ponto.id_ponto_turistico);
    });

    desenharItem(item, ponto, "ver");

    if (aoFinal) {
        lista.append(item);
    } else {
        lista.prepend(item);
    }

    atualizarContador();
}

/**
 * Cria um botão pequeno para o cartão.
 */
function criarBotao(texto, classe, aoClicar) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = classe;
    botao.textContent = texto;
    botao.addEventListener("click", aoClicar);
    return botao;
}

/**
 * Cria um botão só com ícone (lápis ou lixeira).
 */
function criarBotaoIcone(classe, rotulo, icone, aoClicar) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "btn-icone " + classe;
    botao.title = rotulo;
    botao.setAttribute("aria-label", rotulo);
    botao.innerHTML = icone;
    botao.addEventListener("click", aoClicar);
    return botao;
}

const ICONE_EDITAR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/></svg>';
const ICONE_EXCLUIR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/></svg>';

/**
 * Desenha o conteúdo do cartão em um dos modos:
 * "ver" (normal), "editar" (formulário) ou "excluir" (pede confirmação).
 */
function desenharItem(item, ponto, modo) {
    item.replaceChildren();
    item.classList.toggle("editando", modo === "editar");

    if (modo === "editar") {
        desenharEdicao(item, ponto);
        return;
    }

    const topo = document.createElement("div");
    topo.className = "ponto-topo";

    const textos = document.createElement("div");
    textos.className = "ponto-textos";

    const titulo = document.createElement("h3");
    titulo.textContent = ponto.nome_ponto;
    textos.appendChild(titulo);

    if (ponto.descricao_ponto) {
        const descricao = document.createElement("p");
        descricao.className = "ponto-descricao";
        descricao.textContent = ponto.descricao_ponto;
        textos.appendChild(descricao);
    }

    const botoes = document.createElement("div");
    botoes.className = "ponto-botoes";
    botoes.appendChild(criarBotaoIcone("btn-editar", "Editar " + ponto.nome_ponto, ICONE_EDITAR, function () {
        desenharItem(item, ponto, "editar");
    }));
    botoes.appendChild(criarBotaoIcone("btn-excluir", "Excluir " + ponto.nome_ponto, ICONE_EXCLUIR, function () {
        desenharItem(item, ponto, "excluir");
    }));

    topo.appendChild(textos);
    topo.appendChild(botoes);
    item.appendChild(topo);

    const coordenadas = document.createElement("p");
    coordenadas.className = "ponto-coordenadas";
    coordenadas.textContent = Number(ponto.latitude).toFixed(5) + ", " + Number(ponto.longitude).toFixed(5);
    item.appendChild(coordenadas);

    if (modo === "excluir") {
        desenharConfirmacao(item, ponto);
    }
}

/**
 * Parte do cartão que pergunta "Excluir este ponto?".
 */
function desenharConfirmacao(item, ponto) {
    const caixa = document.createElement("div");
    caixa.className = "ponto-confirmacao";

    const pergunta = document.createElement("p");
    pergunta.textContent = "Excluir este ponto? Essa ação não pode ser desfeita.";
    caixa.appendChild(pergunta);

    const erro = document.createElement("p");
    erro.className = "ponto-erro";
    caixa.appendChild(erro);

    const acoes = document.createElement("div");
    acoes.className = "ponto-acoes";

    const botaoManter = criarBotao("Manter", "btn-secundario", function () {
        desenharItem(item, ponto, "ver");
    });

    const botaoExcluir = criarBotao("Excluir", "btn-perigo", async function () {
        botaoExcluir.disabled = true;
        botaoManter.disabled = true;
        erro.textContent = "";

        try {
            await chamarPhp("excluir_ponto.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: ponto.id_ponto_turistico })
            });

            removerPonto(item, ponto);
        } catch (e) {
            console.error("Erro ao excluir:", e);
            erro.textContent = e.message;
            botaoExcluir.disabled = false;
            botaoManter.disabled = false;
        }
    });

    acoes.appendChild(botaoManter);
    acoes.appendChild(botaoExcluir);
    caixa.appendChild(acoes);
    item.appendChild(caixa);
}

/**
 * Tira o ponto da tela depois de excluído no banco: cartão, marcador e contagem.
 */
function removerPonto(item, ponto) {
    const marcador = marcadoresPorId[ponto.id_ponto_turistico];

    if (marcador) {
        marcador.map = null;
        marcadores = marcadores.filter(function (m) {
            return m !== marcador;
        });
        delete marcadoresPorId[ponto.id_ponto_turistico];
    }

    item.remove();
    mostrarListaVaziaSeNecessario();
    atualizarContador();
}

/**
 * Formulário de edição dentro do cartão (nome e descrição).
 */
function desenharEdicao(item, ponto) {
    const campoNome = document.createElement("input");
    campoNome.type = "text";
    campoNome.maxLength = 150;
    campoNome.value = ponto.nome_ponto;
    campoNome.setAttribute("aria-label", "Nome do ponto turístico");

    const erro = document.createElement("p");
    erro.className = "ponto-erro";

    const campoDescricao = document.createElement("textarea");
    campoDescricao.value = ponto.descricao_ponto || "";
    campoDescricao.setAttribute("aria-label", "Descrição do ponto turístico");

    const acoes = document.createElement("div");
    acoes.className = "ponto-acoes";

    const botaoCancelar = criarBotao("Cancelar", "btn-secundario", function () {
        desenharItem(item, ponto, "ver");
    });

    const botaoSalvar = criarBotao("Salvar", "btn-principal", salvar);

    async function salvar() {
        const nome = campoNome.value.trim();

        if (nome === "") {
            erro.textContent = "Informe o nome do ponto.";
            campoNome.focus();
            return;
        }

        botaoSalvar.disabled = true;
        botaoCancelar.disabled = true;
        erro.textContent = "";

        try {
            const resultado = await chamarPhp("editar_ponto.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: ponto.id_ponto_turistico,
                    nome: nome,
                    descricao: campoDescricao.value
                })
            });

            // Atualiza os dados em memória e o título do marcador no mapa.
            ponto.nome_ponto = resultado.ponto.nome_ponto;
            ponto.descricao_ponto = resultado.ponto.descricao_ponto;

            const marcador = marcadoresPorId[ponto.id_ponto_turistico];
            if (marcador) {
                marcador.title = ponto.nome_ponto;
            }

            desenharItem(item, ponto, "ver");
        } catch (e) {
            console.error("Erro ao editar:", e);
            erro.textContent = e.message;
            botaoSalvar.disabled = false;
            botaoCancelar.disabled = false;
        }
    }

    // Enter no campo de nome salva; Esc cancela.
    campoNome.addEventListener("keydown", function (evento) {
        if (evento.key === "Enter") {
            evento.preventDefault();
            salvar();
        }
        if (evento.key === "Escape") {
            desenharItem(item, ponto, "ver");
        }
    });

    campoNome.addEventListener("input", function () {
        erro.textContent = "";
    });

    acoes.appendChild(botaoCancelar);
    acoes.appendChild(botaoSalvar);

    item.appendChild(campoNome);
    item.appendChild(erro);
    item.appendChild(campoDescricao);
    item.appendChild(acoes);

    campoNome.focus();
}

/**
 * Cria um marcador vermelho.
 */
function criarPinVermelho() {
    const pin = new google.maps.marker.PinElement({
        background: "#EA4335",
        borderColor: "#B31412",
        glyphColor: "#FFFFFF"
    });

    // Em versões mais recentes o PinElement já é o próprio elemento HTML.
    return pin.element || pin;
}

/**
 * Preenche os campos de latitude/longitude do formulário.
 */
function preencherCoordenadas(lat, lng) {
    document.getElementById("latitude").value = Number(lat).toFixed(7);
    document.getElementById("longitude").value = Number(lng).toFixed(7);
}

/**
 * Lê lat/lng de uma posição, que pode ser LatLng ou literal {lat, lng}.
 */
function lerPosicao(pos) {
    return {
        lat: typeof pos.lat === "function" ? pos.lat() : pos.lat,
        lng: typeof pos.lng === "function" ? pos.lng() : pos.lng
    };
}

/**
 * Coloca (ou move) o marcador vermelho de seleção e atualiza o formulário.
 */
function selecionarLocalizacao(latLng) {
    const { lat, lng } = lerPosicao(latLng);

    if (!marcadorSelecao) {
        marcadorSelecao = new google.maps.marker.AdvancedMarkerElement({
            map: mapa,
            position: { lat: lat, lng: lng },
            title: "Local selecionado (arraste para ajustar)",
            content: criarPinVermelho(),
            gmpDraggable: true
        });

        // Ao arrastar o marcador, as coordenadas do formulário acompanham.
        marcadorSelecao.addListener("dragend", function () {
            const posicao = lerPosicao(marcadorSelecao.position);
            preencherCoordenadas(posicao.lat, posicao.lng);
        });
    } else {
        marcadorSelecao.position = { lat: lat, lng: lng };
    }

    preencherCoordenadas(lat, lng);
}

/**
 * Remove o marcador de seleção e limpa o formulário.
 */
function limparSelecao() {
    if (marcadorSelecao) {
        marcadorSelecao.map = null;
        marcadorSelecao = null;
    }

    document.getElementById("latitude").value = "";
    document.getElementById("longitude").value = "";
}

// Configura o envio do formulário.
function configurarFormulario() {
    const formulario = document.getElementById(
        "form-cadastro-ponto"
    );

    const botaoCancelar = document.getElementById(
        "btn-cancelar-cadastro"
    );

    if (!formulario) {
        console.warn("Formulário de cadastro não encontrado.");
        return;
    }

    if (botaoCancelar) {
        botaoCancelar.addEventListener("click", function () {
            formulario.reset();
            limparSelecao();
        });
    }

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const latitude = document.getElementById("latitude").value;
        const longitude = document.getElementById("longitude").value;

        if (!latitude || !longitude) {
            alert("Selecione uma localização no mapa antes de cadastrar.");
            return;
        }

        const dados = {
            nome: document.getElementById("nome").value,
            descricao: document.getElementById("descricao").value,
            latitude: document.getElementById("latitude").value,
            longitude: document.getElementById("longitude").value
        };

        try {
            const resultado = await chamarPhp("cadastrar_ponto.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)
            });

            // Troca o marcador temporário pelo definitivo e limpa o formulário.
            limparSelecao();
            formulario.reset();

            adicionarPonto(resultado.ponto);

            alert(resultado.mensagem);

        } catch (erro) {
            console.error("Erro ao cadastrar:", erro);
            alert(erro.message);
        }
    });
}

/**
 * Cria um marcador no mapa.
 *
 * @param {number|string} latitude
 * @param {number|string} longitude
 * @param {string} titulo
 */
function adicionarMarcador(latitude, longitude, titulo = "Ponto cadastrado") {
    if (!mapa) {
        console.error("O mapa ainda não foi inicializado.");
        return null;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        console.error("Coordenadas inválidas:", latitude, longitude);
        return null;
    }

    const marcador = new google.maps.marker.AdvancedMarkerElement({
        map: mapa,
        position: {
            lat: lat,
            lng: lng
        },
        title: titulo,
        content: criarPinVermelho()
    });

    marcadores.push(marcador);

    return marcador;
}

/**
 * Remove todos os marcadores adicionados.
 */
function limparMarcadores() {
    marcadores.forEach(function (marcador) {
        marcador.map = null;
    });

    marcadores = [];
    marcadoresPorId = {};
}

/**
 * Retorna os limites da região atualmente visível no mapa.
 */
function getViewPort() {
    if (!mapa) {
        return null;
    }

    const limites = mapa.getBounds();

    if (!limites) {
        return null;
    }

    const northEast = limites.getNorthEast();
    const southWest = limites.getSouthWest();

    return {
        north: northEast.lat(),
        east: northEast.lng(),
        south: southWest.lat(),
        west: southWest.lng()
    };
}

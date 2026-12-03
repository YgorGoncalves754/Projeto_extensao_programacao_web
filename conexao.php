<?php
// Este arquivo é usado por listar_pontos.php e cadastrar_ponto.php.
// Se algo falhar na conexão, ele responde em JSON com o motivo,
// em vez de deixar o PHP quebrar e devolver uma página de erro.

$host = 'localhost';
$port = '5432';
$dbname = 'turismo';


function erro_conexao($mensagem) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['sucesso' => false, 'mensagem' => $mensagem]);
    exit;
}

// 1) O dados.php fica fora do GitHub (.gitignore), então precisa ser criado em cada máquina.
if (!file_exists(__DIR__ . '/dados.php')) {
    erro_conexao('Arquivo dados.php não encontrado. Crie-o copiando o dados.exemplo.php.');
}
require __DIR__ . '/dados.php';

// 2) O PHP precisa da extensão do PostgreSQL ativada.
if (!extension_loaded('pdo_pgsql')) {
    erro_conexao('A extensão pdo_pgsql do PHP não está ativada.');
}

// 3) Conexão com o banco.
try {
    $pdo = new PDO(
        "pgsql:host=$host;port=$port;dbname=$dbname",
        $user,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]
    );
} catch (PDOException $e) {
    error_log($e->getMessage());
    // Mostrar a mensagem real ajuda a achar o problema; remova isso ao publicar o site.
    erro_conexao('Não foi possível conectar ao banco: ' . $e->getMessage());
}

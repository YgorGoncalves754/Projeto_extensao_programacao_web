<?php

header('Content-Type: application/json; charset=utf-8');

require_once 'conexao.php';

try {

    $sql = 'SELECT * FROM tb_fotos ORDER BY id_foto DESC';

    $fotos = $pdo->query($sql)->fetchAll();

    echo json_encode([
        'sucesso' => true,
        'fotos' => $fotos
    ]);

} catch (PDOException $e) {

    error_log($e->getMessage());

    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Erro ao carregar as fotos.'
    ]);
}
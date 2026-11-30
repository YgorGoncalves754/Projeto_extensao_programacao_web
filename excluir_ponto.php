<?php
header('Content-Type: application/json; charset=utf-8');

require_once 'conexao.php';

$dados = json_decode(file_get_contents('php://input'), true);

$id = $dados['id'] ?? '';

if (!is_numeric($id)) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Ponto turístico inválido.']);
    exit;
}

try {
    $sql = 'DELETE FROM tb_pontos_turisticos WHERE id_ponto_turistico = :id';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([':id' => $id]);

    // rowCount() diz quantas linhas foram apagadas: 0 significa que o ponto não existia.
    if ($stmt->rowCount() == 0) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Ponto turístico não encontrado.']);
        exit;
    }

    echo json_encode(['sucesso' => true, 'mensagem' => 'Ponto turístico excluído.']);
} catch (PDOException $e) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Não foi possível excluir o ponto turístico.']);
}

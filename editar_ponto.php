<?php
header('Content-Type: application/json; charset=utf-8');

require_once 'conexao.php';

$dados = json_decode(file_get_contents('php://input'), true);

$id = $dados['id'] ?? '';
$nome = trim($dados['nome'] ?? '');
$descricao = trim($dados['descricao'] ?? '');

if (!is_numeric($id) || $nome == '') {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Informe o nome do ponto turístico.']);
    exit;
}

try {
    $sql = 'UPDATE tb_pontos_turisticos
            SET nome_ponto = :nome, descricao_ponto = :descricao
            WHERE id_ponto_turistico = :id
            RETURNING *';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':nome' => $nome,
        ':descricao' => $descricao,
        ':id' => $id
    ]);

    $ponto = $stmt->fetch();

    // Se nenhuma linha foi alterada, o ponto não existe mais (foi excluído em outra aba, por exemplo).
    if (!$ponto) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Ponto turístico não encontrado.']);
        exit;
    }

    echo json_encode([
        'sucesso' => true,
        'mensagem' => 'Ponto turístico atualizado.',
        'ponto' => $ponto
    ]);
} catch (PDOException $e) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Não foi possível atualizar o ponto turístico.']);
}

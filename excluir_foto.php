<?php

header('Content-Type: application/json; charset=utf-8');

require_once 'conexao.php';

$dados = json_decode(file_get_contents('php://input'), true);

$id = $dados['id'] ?? null;

if (!$id || !filter_var($id, FILTER_VALIDATE_INT)) {
    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'ID inválido.'
    ]);
    exit;
}

try {

    $sql = 'SELECT caminho_arquivo
            FROM tb_fotos
            WHERE id_foto = :id';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([':id' => $id]);

    $foto = $stmt->fetch();

    if (!$foto) {
        throw new RuntimeException('Imagem não encontrada.');
    }

    $caminhoEsperado = 'uploads/galeria/' .
        basename($foto['caminho_arquivo']);

    if ($foto['caminho_arquivo'] !== $caminhoEsperado) {
        throw new RuntimeException('Caminho inválido.');
    }

    $pdo->beginTransaction();

    $sql = 'DELETE FROM tb_fotos WHERE id_foto = :id';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([':id' => $id]);

    $pdo->commit();

    $arquivo = __DIR__ . '/' . $caminhoEsperado;

    if (is_file($arquivo)) {
        unlink($arquivo);
    }

    echo json_encode([
        'sucesso' => true,
        'mensagem' => 'Imagem excluída com sucesso.'
    ]);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Não foi possível excluir a imagem.'
    ]);
}
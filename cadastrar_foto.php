<?php

header('Content-Type: application/json; charset=utf-8');

require_once 'conexao.php';

if (!isset($_FILES['foto'])) {
    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Nenhuma imagem foi enviada.'
    ]);
    exit;
}

$foto = $_FILES['foto'];

if ($foto['error'] !== UPLOAD_ERR_OK) {
    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Erro ao enviar a imagem.'
    ]);
    exit;
}

// Limite de 5 MB
if ($foto['size'] > 5 * 1024 * 1024) {
    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'A imagem deve possuir no máximo 5 MB.'
    ]);
    exit;
}

// Verifica o tipo real do arquivo
$imagem = new finfo(FILEINFO_MIME_TYPE);
$tipo = $imagem->file($foto['tmp_name']);

$tiposPermitidos = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
];

if (!isset($tiposPermitidos[$tipo]) ||
    getimagesize($foto['tmp_name']) === false) {

    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Formato de imagem inválido.'
    ]);
    exit;
}

$pasta = __DIR__ . '/uploads/galeria/';

if (!is_dir($pasta)) {
    mkdir($pasta, 0755, true);
}

// Gera um nome aleatório para evitar conflitos
$nomeArquivo = bin2hex(random_bytes(16)) . '.' . $tiposPermitidos[$tipo];

$caminho = $pasta . $nomeArquivo;
$caminhoBanco = 'uploads/galeria/' . $nomeArquivo;

try {

    if (!move_uploaded_file($foto['tmp_name'], $caminho)) {
        throw new RuntimeException('Não foi possível salvar a imagem.');
    }

    $sql = 'INSERT INTO tb_fotos (nome_arquivo, caminho_arquivo)
            VALUES (:nome, :caminho)';

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ':nome' => basename($foto['name']),
        ':caminho' => $caminhoBanco
    ]);

    echo json_encode([
        'sucesso' => true,
        'mensagem' => 'Imagem cadastrada com sucesso.'
    ]);

} catch (Throwable $e) {

    if (file_exists($caminho)) {
        unlink($caminho);
    }

    error_log($e->getMessage());

    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Não foi possível cadastrar a imagem.'
    ]);
}
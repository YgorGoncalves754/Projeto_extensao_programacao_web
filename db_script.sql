CREATE DATABASE turismo
    WITH
    OWNER = postgres
    ENCODING = 'UTF8'
    LC_COLLATE = 'pt_BR.UTF-8'
    LC_CTYPE = 'pt_BR.UTF-8'
    LOCALE_PROVIDER = 'libc'
    TABLESPACE = pg_default
    CONNECTION LIMIT = -1
    IS_TEMPLATE = False;

CREATE TABLE tb_pontos_turisticos (
	id_ponto_turistico  BIGINT GENERATED ALWAYS AS IDENTITY,
	nome_ponto		    VARCHAR (150) NOT NULL,
	descricao_ponto     TEXT,
	latitude		    DECIMAL(10,7) NOT NULL,
	longitude		    DECIMAL(10,7) NOT NULL,
	dt_criacao			TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

	CONSTRAINT pk_ponto_turistico
		PRIMARY KEY (id_ponto_turistico)
);

CREATE TABLE tb_fotos (
    id_foto         BIGINT GENERATED ALWAYS AS IDENTITY,
    nome_arquivo    VARCHAR(255) NOT NULL,
    caminho_arquivo VARCHAR(500) NOT NULL,
    dt_criacao      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_fotos
        PRIMARY KEY (id_foto)
);

INSERT INTO tb_pontos_turisticos (nome_ponto, descricao_ponto, latitude, longitude)
SELECT v.nome, v.descricao, v.latitude, v.longitude
FROM (VALUES
    ('Catedral São João Batista',
     'Igreja neogótica concluída em 1947 e principal cartão-postal da cidade. Fica no centro, ao lado do Colégio Dom Bosco.',
     -27.2145, -49.6437),

    ('Praça Ermembergo Pellizzetti',
     'Praça pequena a poucos metros da catedral, ponto de encontro dos moradores e palco de eventos. Às sextas recebe a Feira de Produtos Coloniais.',
     -27.2139, -49.6429),

    ('Ponte dos Arcos',
     'Marco histórico inaugurado em 1937, liga a Rua XV de Novembro à Rua Rui Barbosa sobre o rio Itajaí do Sul. Já serviu à antiga ferrovia.',
     -27.2121, -49.6448),

    ('Ponte do Galo',
     'Ponte suspensa de cerca de 100 metros sobre o Itajaí-Açu, entre os bairros Canta Galo e Jardim América. Tem um galo mecânico que canta em horários fixos.',
     -27.2060, -49.6340),

    ('Início do Rio Itajaí-Açu',
     'Local onde o Itajaí do Oeste encontra o Itajaí Mirim e nasce o Itajaí-Açu, perto do centro da cidade.',
     -27.2185, -49.6350),

    ('Museu da Madeira',
     'Dentro do parque universitário da UNIDAVI, tem uma serraria movida a roda d''água e conta a história do ciclo da madeira no Alto Vale. Entrada gratuita.',
     -27.2105, -49.6392),

    ('Museu Histórico Cultural Victor Lucas',
     'Funciona no prédio da antiga estação ferroviária, com exposições sobre imigração, estrada de ferro, fotografias e outros temas.',
     -27.2165, -49.6408)
) AS v(nome, descricao, latitude, longitude)
WHERE NOT EXISTS (
    SELECT 1 FROM tb_pontos_turisticos t WHERE t.nome_ponto = v.nome
);

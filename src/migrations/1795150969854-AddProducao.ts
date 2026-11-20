import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProducao1795150969854 implements MigrationInterface {
    name = 'AddProducao1795150969854'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "silos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "nome" character varying NOT NULL, "descricao" text, "tipo" character varying NOT NULL DEFAULT 'PROPRIEDADE', "arquivado" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_55fc48f20a428aae17963127b89" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "produtos_producao" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "nome" character varying NOT NULL, "cultura" character varying, "unidade" character varying NOT NULL DEFAULT 'kg', "status" character varying NOT NULL DEFAULT 'ativo', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_721010837fb851dcac1dc3098ae" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "movimentacoes_producao" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "acao" character varying NOT NULL, "produtoId" character varying NOT NULL, "safraId" character varying, "safraNome" character varying, "siloOrigemId" character varying, "siloDestinoId" character varying, "quantidade" numeric(16,4) NOT NULL, "valorUnitario" numeric(16,4), "valorTotal" numeric(16,2), "data" date NOT NULL, "notas" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_40ddf965324b53d7a802a9f076b" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "movimentacoes_producao"`);
        await queryRunner.query(`DROP TABLE "produtos_producao"`);
        await queryRunner.query(`DROP TABLE "silos"`);
    }

}

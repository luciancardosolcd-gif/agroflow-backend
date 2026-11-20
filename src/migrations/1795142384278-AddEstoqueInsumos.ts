import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEstoqueInsumos1795142384278 implements MigrationInterface {
    name = 'AddEstoqueInsumos1795142384278'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "movimentacoes_estoque" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "tipo" character varying NOT NULL, "insumoId" character varying NOT NULL, "localOrigemId" character varying, "localDestinoId" character varying, "quantidade" numeric(14,4) NOT NULL, "valorUnitario" numeric(14,4), "valorTotal" numeric(14,2), "data" date NOT NULL, "notas" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6051e7ea0b5fe0e0b22f1a56d33" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "locais_estoque" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "nome" character varying NOT NULL, "descricao" text, "isPadrao" boolean NOT NULL DEFAULT false, "arquivado" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e72922f2d99659f4c5585d0939d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "estoque" ADD "tipo" character varying NOT NULL DEFAULT 'ITEM'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "estoque" DROP COLUMN "tipo"`);
        await queryRunner.query(`DROP TABLE "locais_estoque"`);
        await queryRunner.query(`DROP TABLE "movimentacoes_estoque"`);
    }

}

import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEventosPatrimonio1795153220800 implements MigrationInterface {
    name = 'AddEventosPatrimonio1795153220800'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "manutencoes_patrimonio" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "patrimonioId" character varying NOT NULL, "data" date NOT NULL, "responsavelId" character varying, "responsavelNome" character varying, "horimetro" numeric(12,2), "itens" jsonb NOT NULL DEFAULT '[]', "localEstoqueId" character varying, "rateio" jsonb NOT NULL DEFAULT '[]', "custoTotal" numeric(14,2) NOT NULL DEFAULT '0', "observacoes" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_94fccb904c3b0569056723b0ada" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "alertas_manutencao" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "patrimonioId" character varying NOT NULL, "mensagem" text NOT NULL, "modo" character varying NOT NULL DEFAULT 'HORIMETRO', "recorrente" boolean NOT NULL DEFAULT false, "periodoH" numeric(12,2), "ultimoHorimetro" numeric(12,2), "alvoHorimetro" numeric(12,2), "dataAlvo" date, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0a24ef1cf90ae7646076178b448" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" ADD "manutencaoId" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" DROP COLUMN "manutencaoId"`);
        await queryRunner.query(`DROP TABLE "alertas_manutencao"`);
        await queryRunner.query(`DROP TABLE "manutencoes_patrimonio"`);
    }

}

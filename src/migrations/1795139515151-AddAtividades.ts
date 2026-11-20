import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAtividades1795139515151 implements MigrationInterface {
    name = 'AddAtividades1795139515151'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "atividades" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "safraId" character varying, "safraNome" character varying, "codigo" integer NOT NULL DEFAULT '1', "tipo" character varying NOT NULL, "operacao" character varying, "kind" character varying NOT NULL DEFAULT 'REALIZACAO', "status" character varying NOT NULL DEFAULT 'A_FAZER', "dataInicio" date, "dataFim" date, "talhoes" jsonb NOT NULL DEFAULT '[]', "insumos" jsonb NOT NULL DEFAULT '[]', "maquinarios" jsonb NOT NULL DEFAULT '[]', "equipe" jsonb NOT NULL DEFAULT '[]', "notas" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_a6aaafbd59aa3ed64c5fa2b196b" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "atividades"`);
    }

}

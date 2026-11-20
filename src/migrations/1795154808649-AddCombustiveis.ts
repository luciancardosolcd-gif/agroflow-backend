import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCombustiveis1795154808649 implements MigrationInterface {
    name = 'AddCombustiveis1795154808649'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "combustiveis" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "nome" character varying NOT NULL, "status" character varying NOT NULL DEFAULT 'ativo', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_509dbbe27f9432445c71eba9f96" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "tanques_diesel" ADD "combustivelId" character varying`);
        await queryRunner.query(`ALTER TABLE "tanques_diesel" ADD "combustivelNome" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tanques_diesel" DROP COLUMN "combustivelNome"`);
        await queryRunner.query(`ALTER TABLE "tanques_diesel" DROP COLUMN "combustivelId"`);
        await queryRunner.query(`DROP TABLE "combustiveis"`);
    }

}

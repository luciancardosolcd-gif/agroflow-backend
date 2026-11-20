import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPatrimonio1795152766801 implements MigrationInterface {
    name = 'AddPatrimonio1795152766801'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "patrimonios" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tenantId" character varying, "nome" character varying NOT NULL, "tipo" character varying NOT NULL DEFAULT 'MAQUINA', "tipoMaquina" character varying, "implemento" boolean NOT NULL DEFAULT false, "modelo" character varying, "agrupador" character varying, "fabricante" character varying, "numeroSerie" character varying, "anoFabricacao" character varying, "vidaUtil" numeric(12,2), "dataAquisicao" date, "valorAquisicao" numeric(14,2), "horimetro" numeric(12,2), "odometro" numeric(12,2), "observacoes" text, "arquivado" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_87b394890aa11c2f6595597965c" PRIMARY KEY ("id"))`);

        // Migra os maquinários existentes para patrimônios (tipo MAQUINA),
        // PRESERVANDO o id — assim abastecimentos que referenciam maquinarioId
        // continuam apontando para o mesmo registro (agora patrimônio).
        await queryRunner.query(`
            INSERT INTO "patrimonios"
                ("id", "tenantId", "nome", "modelo", "fabricante", "numeroSerie", "tipo", "tipoMaquina", "arquivado", "createdAt", "updatedAt")
            SELECT
                "id", "tenantId", "nome", "modelo", "marca", "numeroSerie", 'MAQUINA', 'OUTRO',
                (COALESCE("status", 'ativo') <> 'ativo'), "createdAt", "updatedAt"
            FROM "maquinarios"
            ON CONFLICT ("id") DO NOTHING
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "patrimonios"`);
    }

}

import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAtividadeIdToMovimentacao1795144982915 implements MigrationInterface {
    name = 'AddAtividadeIdToMovimentacao1795144982915'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" ADD "atividadeId" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" DROP COLUMN "atividadeId"`);
    }

}

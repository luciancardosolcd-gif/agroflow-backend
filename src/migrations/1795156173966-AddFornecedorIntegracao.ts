import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFornecedorIntegracao1795156173966 implements MigrationInterface {
    name = 'AddFornecedorIntegracao1795156173966'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "tipoPessoa" character varying NOT NULL DEFAULT 'JURIDICA'`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "nomeFiscal" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "inscricaoEstadualIndicador" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "inscricaoEstadual" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "emailsAdicionais" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "pais" character varying DEFAULT 'Brasil'`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "cep" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "estado" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "cidade" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "bairro" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "logradouro" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "numero" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "complemento" character varying`);
        await queryRunner.query(`ALTER TABLE "fornecedores" ADD "observacoes" text`);
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" ADD "fornecedorId" character varying`);
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" ADD "fornecedorNome" character varying`);
        await queryRunner.query(`ALTER TABLE "compras_diesel" ADD "fornecedorId" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "compras_diesel" DROP COLUMN "fornecedorId"`);
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" DROP COLUMN "fornecedorNome"`);
        await queryRunner.query(`ALTER TABLE "movimentacoes_estoque" DROP COLUMN "fornecedorId"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "observacoes"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "complemento"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "numero"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "logradouro"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "bairro"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "cidade"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "estado"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "cep"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "pais"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "emailsAdicionais"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "inscricaoEstadual"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "inscricaoEstadualIndicador"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "nomeFiscal"`);
        await queryRunner.query(`ALTER TABLE "fornecedores" DROP COLUMN "tipoPessoa"`);
    }

}

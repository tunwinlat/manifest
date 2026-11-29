import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGodmode1803200000000 implements MigrationInterface {
  name = 'AddGodmode1803200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "agents" ADD COLUMN "godmode" jsonb');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "agents" DROP COLUMN "godmode"');
  }
}

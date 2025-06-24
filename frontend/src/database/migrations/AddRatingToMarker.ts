import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRatingToMarker implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE map_markers
            ADD COLUMN rating DECIMAL(3,2) DEFAULT 0,
            ADD COLUMN rating_count INTEGER DEFAULT 0
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE map_markers
            DROP COLUMN rating,
            DROP COLUMN rating_count
        `);
    }
} 
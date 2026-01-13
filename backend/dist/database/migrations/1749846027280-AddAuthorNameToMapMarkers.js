"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddAuthorNameToMapMarkers1749846027280 = void 0;
const typeorm_1 = require("typeorm"); // Убедитесь, что TableColumn импортирован
class AddAuthorNameToMapMarkers1749846027280 {
    async up(queryRunner) {
        await queryRunner.addColumn("map_markers", new typeorm_1.TableColumn({
            name: "author_name",
            type: "varchar",
            isNullable: true,
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropColumn("map_markers", "author_name");
    }
}
exports.AddAuthorNameToMapMarkers1749846027280 = AddAuthorNameToMapMarkers1749846027280;
//# sourceMappingURL=1749846027280-AddAuthorNameToMapMarkers.js.map
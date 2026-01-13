"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddSharesCountToMapMarkers1749973898264 = void 0;
const typeorm_1 = require("typeorm");
class AddSharesCountToMapMarkers1749973898264 {
    async up(queryRunner) {
        await queryRunner.addColumn("map_markers", new typeorm_1.TableColumn({
            name: "shares_count",
            type: "integer",
            default: 0,
            isNullable: false
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropColumn("map_markers", "shares_count");
    }
}
exports.AddSharesCountToMapMarkers1749973898264 = AddSharesCountToMapMarkers1749973898264;
//# sourceMappingURL=1749973898264-AddSharesCountToMapMarkers.js.map
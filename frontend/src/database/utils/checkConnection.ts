require("reflect-metadata");
const connection = require("../config/database.config");

const testConnection = async () => {
    try {
        await connection.initialize();
        console.log("✅ Подключение к базе данных установлено");
        
        const queryRunner = connection.createQueryRunner();
        const tables = await queryRunner.getTables();
        console.log(`📊 Количество таблиц: ${tables.length}`);
        
        await queryRunner.release();
        await connection.destroy();
    } catch (error) {
        console.error("❌ Ошибка:", error);
    }
};

testConnection();
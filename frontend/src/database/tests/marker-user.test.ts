import { AppDataSource } from "../config/database.config";
import { User } from "../entities/User.entity";
import { Marker } from "../entities/Marker.entity";
import { MarkerCategory, MarkerVisibility } from "../entities/Marker.entity";

// Добавляем интерфейс для создания маркера
interface CreateMarkerDto {
    title: string;
    latitude: number;
    longitude: number;
    category: MarkerCategory;
    visibility: MarkerVisibility;
    is_active: boolean;
    creatorId: string;
}

export async function testUserMarkerRelation() {
    try {
        await AppDataSource.initialize();
        
        const userRepository = AppDataSource.getRepository(User);
        const markerRepository = AppDataSource.getRepository(Marker);

        // Очищаем тестовые данные
        const testEmail = "test@example.com";
        const existingUser = await userRepository.findOne({
            where: { email: testEmail },
            relations: ['markers']
        });

        if (existingUser) {
            // Сначала удаляем связанные маркеры
            if (existingUser.markers?.length) {
                await markerRepository.remove(existingUser.markers);
            }
            // Затем удаляем пользователя
            await userRepository.remove(existingUser);
            console.log('Удалены старые тестовые данные');
        }
        
        // Создаем тестового пользователя
        const testUser = await userRepository.save(
            userRepository.create({
                email: testEmail,
                username: "testuser",
                password_hash: "test123"
            })
        );
        console.log('Создан тестовый пользователь:', testUser.id);
        
        // Создаем тестовый маркер с правильной типизацией
        const markerData: CreateMarkerDto = {
            title: "Test Marker",
            latitude: 55.7558,
            longitude: 37.6173,
            category: MarkerCategory.ATTRACTION,
            visibility: MarkerVisibility.PUBLIC,
            is_active: true,
            creatorId: testUser.id
        };
        
        const testMarker = await markerRepository.save(
            markerRepository.create(markerData)
        );
        
        console.log('Создан маркер:', {
            id: testMarker?.id,
            title: testMarker?.title,
            category: testMarker?.category,
            creatorId: testMarker?.creatorId
        });
        
        // Проверяем связь через пользователя
        const updatedUser = await userRepository.findOne({
            where: { email: testEmail },
            relations: ['markers']
        });
        
        console.log('Проверка связей:');
        console.log('- Пользователь:', updatedUser?.username);
        console.log('- Количество маркеров:', updatedUser?.markers.length);
        console.log('- Маркеры:', updatedUser?.markers);
        
    } catch (error) {
        console.error('Ошибка:', error);
    } finally {
        await AppDataSource.destroy();
    }
}

// Запускаем тест если файл выполняется напрямую
if (require.main === module) {
    testUserMarkerRelation()
        .then(() => console.log('Тест успешно завершен'))
        .catch(error => console.error('Тест завершился с ошибкой:', error));
}
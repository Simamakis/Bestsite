const axios = require('axios');
const logger = require('../../wayatom-parser/utils/logger');
const databaseService = require('../services/databaseService');

class EventParser {
  constructor() {
    this.eventsPerCity = 3; // Количество событий на город
    this.eventCategories = [
      {
        name: 'Фестиваль',
        keywords: ['фестиваль', 'festival', 'праздник', 'празднование'],
        description: 'Культурный фестиваль или праздничное мероприятие'
      },
      {
        name: 'Концерт',
        keywords: ['концерт', 'concert', 'музыка', 'выступление'],
        description: 'Музыкальный концерт или выступление'
      },
      {
        name: 'Выставка',
        keywords: ['выставка', 'exhibition', 'экспозиция', 'музей'],
        description: 'Художественная или историческая выставка'
      },
      {
        name: 'Спортивное событие',
        keywords: ['спорт', 'sport', 'соревнование', 'турнир'],
        description: 'Спортивное соревнование или турнир'
      },
      {
        name: 'Ярмарка',
        keywords: ['ярмарка', 'fair', 'рынок', 'базар'],
        description: 'Торговая ярмарка или рынок'
      }
    ];
  }

  async parseCityEvents(cityConfig, bbox) {
    logger.info(`🎉 Начинаем парсинг событий для города: ${cityConfig.name}`);
    
    let addedCount = 0;
    
    try {
      // Генерируем события для города
      const events = await this.generateEventsForCity(cityConfig, bbox);
      
      for (const event of events) {
        try {
          const eventId = await databaseService.insertEvent(event);
          if (eventId) {
            addedCount++;
            logger.info(`➕ Добавлено событие: ${event.title}`);
          }
        } catch (error) {
          logger.error(`Ошибка добавления события ${event.title}: ${error.message}`);
        }
      }
      
      logger.info(`✅ Парсинг событий для ${cityConfig.name} завершен. Добавлено: ${addedCount} событий`);
      
    } catch (error) {
      logger.error(`Ошибка парсинга событий для ${cityConfig.name}: ${error.message}`);
    }
    
    return addedCount;
  }

  async generateEventsForCity(cityConfig, bbox) {
    const events = [];

    // Генерируем даты в ближайшие 6 месяцев
    const generateRandomDate = () => {
      const now = new Date();
      const future = new Date(now.getTime() + (180 * 24 * 60 * 60 * 1000)); // +6 месяцев
      const randomTime = now.getTime() + Math.random() * (future.getTime() - now.getTime());
      return new Date(randomTime);
    };

    // Создаем события на основе категорий
    for (let i = 0; i < this.eventsPerCity; i++) {
      const category = this.eventCategories[i % this.eventCategories.length];
      const eventDate = generateRandomDate();
      
      const event = {
        title: this.generateEventTitle(cityConfig.name, category),
        description: this.generateSimpleDescription(cityConfig.name, category),
        start_datetime: eventDate.toISOString(),
        end_datetime: new Date(eventDate.getTime() + (4 * 60 * 60 * 1000)).toISOString(), // +4 часа
        location: `${cityConfig.name}, ${cityConfig.subject}`,
        category: category.name,
        is_public: true,
        creator_id: 'c839a4bb-c268-458f-b3cd-b301e3656bc5', // Системный пользователь
        hashtags: this.generateHashtags(cityConfig.name, category)
      };
      
      events.push(event);
    }
    
    return events;
  }

  generateEventTitle(cityName, category) {
    const templates = {
      'Фестиваль': [
        `Культурный фестиваль`,
        `Фестиваль искусств`,
        `Праздник города`,
        `Традиционный фестиваль`
      ],
      'Концерт': [
        `Музыкальный концерт`,
        `Концерт под открытым небом`,
        `Выступление артистов`,
        `Музыкальный вечер`
      ],
      'Выставка': [
        `Художественная выставка`,
        `Историческая экспозиция`,
        `Музейная выставка`,
        `Выставка ремесел`
      ],
      'Спортивное событие': [
        `Спортивный турнир`,
        `Соревнования`,
        `Спортивный праздник`,
        `Фестиваль спорта`
      ],
      'Ярмарка': [
        `Торговая ярмарка`,
        `Ремесленная ярмарка`,
        `Праздник торговли`,
        `Ярмарка товаров`
      ]
    };
    
    const categoryTemplates = templates[category.name] || templates['Фестиваль'];
    return categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  }

  generateSimpleDescription(cityName, category) {
    const descriptions = {
      'Фестиваль': `Культурный фестиваль в ${cityName}`,
      'Концерт': `Музыкальный концерт в ${cityName}`,
      'Выставка': `Художественная выставка в ${cityName}`,
      'Спортивное событие': `Спортивное мероприятие в ${cityName}`,
      'Ярмарка': `Торговая ярмарка в ${cityName}`
    };
    
    return descriptions[category.name] || descriptions['Фестиваль'];
  }

  generateHashtags(cityName, category) {
    const baseHashtags = [cityName.toLowerCase().replace(/\s+/g, ''), 'события'];
    const categoryHashtags = {
      'Фестиваль': ['фестиваль', 'культура'],
      'Концерт': ['концерт', 'музыка'],
      'Выставка': ['выставка', 'искусство'],
      'Спортивное событие': ['спорт', 'соревнования'],
      'Ярмарка': ['ярмарка', 'торговля']
    };
    
    const categoryTags = categoryHashtags[category.name] || ['мероприятие'];
    return [...baseHashtags, ...categoryTags];
  }
}

module.exports = new EventParser();

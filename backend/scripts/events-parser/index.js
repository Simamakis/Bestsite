#!/usr/bin/env node

const inquirer = require('inquirer');
const chalk = require('chalk');
const fs = require('fs').promises;
const path = require('path');

const citiesConfig = require('../wayatom-parser/config/cities');
const { fetchCityBBox } = require('../wayatom-parser/utils/geocoder');
const eventParser = require('./parsers/eventParser');
const databaseService = require('./services/databaseService');
const logger = require('../wayatom-parser/utils/logger');

class EventsParser {
  constructor() {
    this.progressFile = path.join(__dirname, 'progress', 'events-progress.json');
  }

  async start() {
    );
    );

    try {
      await this.loadProgress();
      await this.showMainMenu();
    } catch (error) {
      logger.error(`Критическая ошибка: ${error.message}`);
      process.exit(1);
    }
  }

  async showMainMenu() {
    const choices = [
      { name: '🏙️  Парсить события для города', value: 'parse_city_events' },
      { name: '📊 Показать прогресс', value: 'show_progress' },
      { name: '📋 Список всех городов', value: 'list_cities' },
      { name: '🔄 Сбросить прогресс', value: 'reset_progress' },
      { name: '❌ Выход', value: 'exit' }
    ];

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'Выберите действие:',
        choices
      }
    ]);

    switch (action) {
      case 'parse_city_events':
        await this.selectCityToParse();
        break;
      case 'show_progress':
        await this.showProgress();
        break;
      case 'list_cities':
        await this.listCities();
        break;
      case 'reset_progress':
        await this.resetProgress();
        break;
      case 'exit':
        );
        process.exit(0);
    }
  }

  async selectCityToParse() {
    const progress = await this.loadProgress();
    const flat = this.flattenCities(citiesConfig);
    
    // Фильтруем города, которые еще не обработаны
    const availableCities = flat.filter(city => !progress.completed.includes(city.key));
    
    if (availableCities.length === 0) {
      );
      await this.showMainMenu();
      return;
    }

    const choices = availableCities.map(city => ({
      name: `${city.name} (${city.subject}) - приоритет: ${city.priority}`,
      value: city.key
    }));

    const { cityKey } = await inquirer.prompt([
      {
        type: 'list',
        name: 'cityKey',
        message: 'Выберите город для парсинга событий:',
        choices
      }
    ]);

    const cityConfig = flat.find(city => city.key === cityKey);
    if (!cityConfig) {
      );
      await this.showMainMenu();
      return;
    }

    await this.parseCityEvents(cityConfig);
  }

  async parseCityEvents(cityConfig) {
    );
    
    try {
      // Получаем bbox для города
      let bbox = cityConfig.bounds;
      if (!bbox) {
        );
        bbox = await fetchCityBBox(cityConfig.name);
        if (!bbox) {
          );
          await this.showMainMenu();
          return;
        }
      }

      // Парсим события
      const eventsCount = await eventParser.parseCityEvents(cityConfig, bbox);
      
      // Обновляем прогресс
      const progress = await this.loadProgress();
      progress.completed.push(cityConfig.key);
      progress.total_events += eventsCount;
      progress.last_updated = new Date().toISOString();
      await this.saveProgress(progress);

      );
      
    } catch (error) {
      logger.error(`Ошибка парсинга событий для ${cityConfig.name}: ${error.message}`);
    }

    await this.showMainMenu();
  }

  async showProgress() {
    const progress = await this.loadProgress();
    const flat = this.flattenCities(citiesConfig);
    
    );
    );
    );
    );
    );
    );
    
    if (progress.completed.length > 0) {
      );
      progress.completed.forEach(cityKey => {
        const city = flat.find(c => c.key === cityKey);
        if (city) {
          );
        }
      });
    }

    await this.showMainMenu();
  }

  async listCities() {
    const progress = await this.loadProgress();
    const flat = this.flattenCities(citiesConfig);
    
    );
    
    flat.forEach(city => {
      const status = progress.completed.includes(city.key) ? '✅' : '⏳';
      `));
    });

    await this.showMainMenu();
  }

  async resetProgress() {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Вы уверены, что хотите сбросить весь прогресс?',
        default: false
      }
    ]);

    if (confirm) {
      const defaultProgress = {
        completed: [],
        total_events: 0,
        last_updated: new Date().toISOString(),
        total_cities: this.flattenCities(citiesConfig).length
      };
      
      await this.saveProgress(defaultProgress);
      );
    }

    await this.showMainMenu();
  }

  flattenCities(citiesConfig) {
    const flat = [];
    
    Object.values(citiesConfig.regions).forEach(region => {
      Object.values(region.subjects).forEach(subject => {
        subject.cities.forEach(city => {
          flat.push({
            key: `${region.name}_${subject.name}_${city.name}`.replace(/\s+/g, '_').toLowerCase(),
            name: city.name,
            subject: subject.name,
            region: region.name,
            priority: city.priority || 5,
            bounds: city.bounds
          });
        });
      });
    });
    
    return flat.sort((a, b) => a.priority - b.priority);
  }

  async loadProgress() {
    try {
      await fs.mkdir(path.dirname(this.progressFile), { recursive: true });
      const data = await fs.readFile(this.progressFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      const defaultProgress = {
        completed: [],
        total_events: 0,
        last_updated: new Date().toISOString(),
        total_cities: this.flattenCities(citiesConfig).length
      };
      await this.saveProgress(defaultProgress);
      return defaultProgress;
    }
  }

  async saveProgress(progress) {
    await fs.mkdir(path.dirname(this.progressFile), { recursive: true });
    await fs.writeFile(this.progressFile, JSON.stringify(progress, null, 2));
  }
}

// Запуск парсера
if (require.main === module) {
  const parser = new EventsParser();
  parser.start().catch(error => {
    , error);
    process.exit(1);
  });
}

module.exports = EventsParser;


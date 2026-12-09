import { Module } from '@nestjs/common';
import { CatalogsService } from './catalogs.service.js';
import { CategoriesController } from './categories.controller.js';
import { LocationsController } from './locations.controller.js';

@Module({
  providers: [CatalogsService],
  controllers: [CategoriesController, LocationsController],
})
export class CatalogsModule {}

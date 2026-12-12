import { Injectable } from '@angular/core';

import { Recipe } from '../classes/recipe/recipe';
import { StorageClass } from '../classes/storageClass';

@Injectable({
  providedIn: 'root',
})
export class UIRecipeStorage extends StorageClass {
  /**
   * Singelton instance
   */
  public static instance: UIRecipeStorage;

  private recipes: Array<Recipe> = [];

  public static getInstance(): UIRecipeStorage {
    if (UIRecipeStorage.instance) {
      return UIRecipeStorage.instance;
    }

    return undefined;
  }

  constructor() {
    super('RECIPE');

    if (UIRecipeStorage.instance === undefined) {
      UIRecipeStorage.instance = this;
    }
    super.attachOnEvent().subscribe(() => {
      this.recipes = [];
    });
  }

  public async initializeStorage() {
    this.recipes = [];
    await super.__initializeStorage();
  }

  public getAllEntries(): Array<Recipe> {
    if (this.recipes.length <= 0) {
      const entries: Array<any> = super.getAllEntries();
      for (const recipe of entries) {
        const recipeObj: Recipe = new Recipe();
        recipeObj.initializeByObject(recipe);
        this.recipes.push(recipeObj);
      }
    }
    return this.recipes;
  }

  public getEntryByUUID(_uuid: string): Recipe {
    const entry = super.getByUUID(_uuid);
    if (entry) {
      const recipeObj: Recipe = new Recipe();
      recipeObj.initializeByObject(entry);
      return recipeObj;
    }
    return null;
  }
}

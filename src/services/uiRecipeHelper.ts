import { inject, Injectable } from '@angular/core';

import { Brew } from '../classes/brew/brew';
import { Recipe } from '../classes/recipe/recipe';
import { createRecipeFromBrew } from '../classes/recipe/recipeBrewMapping';
import { UIBrewStorage } from './uiBrewStorage';
import { UIRecipeStorage } from './uiRecipeStorage';

/**
 * Non-UI recipe helpers. Modal handling (add/edit/detail) is added together
 * with the recipe section pages.
 */
@Injectable({
  providedIn: 'root',
})
export class UIRecipeHelper {
  private readonly uiBrewStorage = inject(UIBrewStorage);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);

  private allStoredBrews: Array<Brew> = [];

  constructor() {
    this.uiBrewStorage.attachOnEvent().subscribe(() => {
      this.allStoredBrews = [];
    });
  }

  public getAllBrewsForThisRecipe(_uuid: string): Array<Brew> {
    if (!_uuid) {
      return [];
    }
    if (this.allStoredBrews.length <= 0) {
      // Load just if needed, performance reasons
      this.allStoredBrews = this.uiBrewStorage.getAllEntries();
    }
    return this.allStoredBrews.filter((b) => b.recipe === _uuid);
  }

  /**
   * Active recipes usable for the given bean and preparation:
   * recipes bound to this bean first, then generic recipes.
   * Recipes bound to another bean are excluded.
   */
  public getRecipesForBrew(
    _beanUUID?: string,
    _preparationUUID?: string,
  ): Array<Recipe> {
    const recipes = this.uiRecipeStorage
      .getAllEntries()
      .filter((r) => !r.finished)
      .filter(
        (r) =>
          !_preparationUUID || r.method_of_preparation === _preparationUUID,
      )
      .filter((r) => r.isGeneric() || !_beanUUID || r.bean === _beanUUID);

    const byName = (a: Recipe, b: Recipe) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    const beanSpecific = recipes.filter((r) => !r.isGeneric()).sort(byName);
    const generic = recipes.filter((r) => r.isGeneric()).sort(byName);
    return [...beanSpecific, ...generic];
  }

  /** Creates a new, unsaved recipe pre-filled from the given brew. */
  public createRecipeFromBrew(_brew: Brew): Recipe {
    return createRecipeFromBrew(_brew);
  }

  /** Deletes a recipe and clears the reference on all brews that used it. */
  public async deleteRecipe(_recipe: Recipe): Promise<void> {
    const uuid = _recipe.config.uuid;
    const brews = this.uiBrewStorage
      .getAllEntries()
      .filter((b) => b.recipe === uuid);
    for (const brew of brews) {
      brew.recipe = '';
      await this.uiBrewStorage.update(brew);
    }
    await this.uiRecipeStorage.removeByObject(_recipe);
  }
}

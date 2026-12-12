import { inject, Injectable } from '@angular/core';

import { ModalController } from '@ionic/angular/standalone';

import { TranslateService } from '@ngx-translate/core';

import { RecipeDetailComponent } from '../app/recipe-section/recipe/recipe-detail/recipe-detail.component';
import { RecipeEditComponent } from '../app/recipe-section/recipe/recipe-edit/recipe-edit.component';
import { Brew } from '../classes/brew/brew';
import { Config } from '../classes/objectConfig/objectConfig';
import { Recipe } from '../classes/recipe/recipe';
import { createRecipeFromBrew } from '../classes/recipe/recipeBrewMapping';
import { BREW_QUANTITY_TYPES_ENUM } from '../enums/brews/brewQuantityTypes';
import { PREPARATION_STYLE_TYPE } from '../enums/preparations/preparationStyleTypes';
import { UIBrewStorage } from './uiBrewStorage';
import { UIHelper } from './uiHelper';
import { UIRecipeStorage } from './uiRecipeStorage';

@Injectable({
  providedIn: 'root',
})
export class UIRecipeHelper {
  private readonly uiBrewStorage = inject(UIBrewStorage);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);
  private readonly modalController = inject(ModalController);
  private readonly uiHelper = inject(UIHelper);
  private readonly translate = inject(TranslateService);

  private allStoredBrews: Brew[] = [];

  constructor() {
    this.uiBrewStorage.attachOnEvent().subscribe(() => {
      this.allStoredBrews = [];
    });
  }

  /**
   * Opens the recipe form for a new recipe.
   * @param _prefill optional, unsaved recipe whose values prefill the form
   */
  public async addRecipe(_prefill?: Recipe): Promise<void> {
    const modal = await this.modalController.create({
      component: RecipeEditComponent,
      id: RecipeEditComponent.COMPONENT_ID,
      componentProps: { recipe: _prefill, isEdit: false },
    });
    await modal.present();
    await modal.onWillDismiss();
  }

  public async addRecipeFromBrew(_brew: Brew): Promise<void> {
    await this.addRecipe(createRecipeFromBrew(_brew));
  }

  public async editRecipe(_recipe: Recipe): Promise<void> {
    const modal = await this.modalController.create({
      component: RecipeEditComponent,
      id: RecipeEditComponent.COMPONENT_ID,
      componentProps: { recipe: _recipe, isEdit: true },
    });
    await modal.present();
    await modal.onWillDismiss();
  }

  public async detailRecipe(_recipe: Recipe): Promise<void> {
    const modal = await this.modalController.create({
      component: RecipeDetailComponent,
      id: RecipeDetailComponent.COMPONENT_ID,
      componentProps: { recipe: _recipe },
    });
    await modal.present();
    await modal.onWillDismiss();
  }

  /** Opens the add form prefilled with a copy of the given recipe. */
  public async duplicateRecipe(_recipe: Recipe): Promise<void> {
    await this.addRecipe(this.createDuplicate(_recipe));
  }

  public createDuplicate(_recipe: Recipe): Recipe {
    const copy = new Recipe();
    copy.initializeByObject(this.uiHelper.cloneData(_recipe));
    copy.config = new Config();
    copy.finished = false;
    copy.favourite = false;
    copy.name = `${_recipe.name} ${this.translate.instant('RECIPE_SECTION.COPY_SUFFIX')}`;
    return copy;
  }

  public getAllBrewsForThisRecipe(_uuid: string): Brew[] {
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
  ): Recipe[] {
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

  /**
   * Output of the recipe: beverage quantity for espresso, water amount
   * otherwise. Returns '-' when not set.
   */
  public formatYield(_recipe: Recipe): string {
    const isEspresso =
      _recipe.getPreparation()?.style_type === PREPARATION_STYLE_TYPE.ESPRESSO;
    const quantity = isEspresso
      ? _recipe.brew_beverage_quantity
      : _recipe.brew_quantity;
    const type = isEspresso
      ? _recipe.brew_beverage_quantity_type
      : _recipe.brew_quantity_type;
    if (!quantity) {
      return '-';
    }
    const unit = BREW_QUANTITY_TYPES_ENUM[type] ?? '';
    return `${quantity} ${unit}`.trim();
  }

  /** Formats seconds as m:ss, '-' when not set. */
  public formatSeconds(_seconds: number): string {
    if (!_seconds) {
      return '-';
    }
    const total = Math.round(_seconds);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}

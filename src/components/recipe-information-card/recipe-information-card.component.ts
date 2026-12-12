import { Component, EventEmitter, inject, Input, Output } from '@angular/core';

import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCol,
  IonGrid,
  IonIcon,
  IonLabel,
  IonRow,
  IonText,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { heart, heartOutline, star } from 'ionicons/icons';

import { TranslatePipe } from '@ngx-translate/core';

import { Recipe } from '../../classes/recipe/recipe';
import RECIPE_TRACKING from '../../data/tracking/recipeTracking';
import { LongPressDirective } from '../../directive/long-press.directive';
import { RECIPE_ACTION } from '../../enums/recipe/recipeActions';
import { UIAlert } from '../../services/uiAlert';
import { UIAnalytics } from '../../services/uiAnalytics';
import { UIBrewHelper } from '../../services/uiBrewHelper';
import { UIRecipeHelper } from '../../services/uiRecipeHelper';
import { UIRecipeStorage } from '../../services/uiRecipeStorage';
import { UIToast } from '../../services/uiToast';
import {
  ActionsPopoverComponent,
  popoverAction,
  PopoverAction,
} from '../actions-popover/actions-popover.component';

@Component({
  selector: 'recipe-information-card',
  templateUrl: './recipe-information-card.component.html',
  styleUrls: ['./recipe-information-card.component.scss'],
  imports: [
    LongPressDirective,
    TranslatePipe,
    IonCard,
    IonCardContent,
    IonGrid,
    IonRow,
    IonCol,
    IonButton,
    IonIcon,
    IonLabel,
    IonText,
  ],
})
export class RecipeInformationCardComponent {
  private readonly modalController = inject(ModalController);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);
  private readonly uiRecipeHelper = inject(UIRecipeHelper);
  private readonly uiBrewHelper = inject(UIBrewHelper);
  private readonly uiToast = inject(UIToast);
  private readonly uiAlert = inject(UIAlert);
  private readonly uiAnalytics = inject(UIAnalytics);

  @Input() public recipe: Recipe;
  @Output() public recipeAction = new EventEmitter<[RECIPE_ACTION, Recipe]>();

  constructor() {
    addIcons({ heart, heartOutline, star });
  }

  public async show() {
    await this.uiRecipeHelper.detailRecipe(this.recipe);
    this.recipeAction.emit([RECIPE_ACTION.DETAIL, this.recipe]);
  }

  public async longPressEdit(event) {
    event.stopPropagation();
    event.stopImmediatePropagation();
    await this.uiRecipeHelper.editRecipe(this.recipe);
    this.recipeAction.emit([RECIPE_ACTION.EDIT, this.recipe]);
  }

  public async showActions(event): Promise<void> {
    event.stopPropagation();
    event.stopImmediatePropagation();
    this.uiAnalytics.trackEvent(
      RECIPE_TRACKING.TITLE,
      RECIPE_TRACKING.ACTIONS.POPOVER_ACTIONS,
    );
    const popover = await ActionsPopoverComponent.create(this.modalController, {
      id: 'recipe-popover-actions',
      items: this.buildActions(),
      breakpoints: [0, 0.75, 1],
      initialBreakpoint: 0.75,
    });
    await popover.present();
    const data = await popover.onWillDismiss();
    if (data.role !== undefined) {
      await this.internalAction(data.role as RECIPE_ACTION);
      this.recipeAction.emit([data.role as RECIPE_ACTION, this.recipe]);
    }
  }

  private buildActions(): PopoverAction[] {
    return [
      popoverAction({
        role: RECIPE_ACTION.BREW,
        translationKey: 'RECIPE_SECTION.BREW_WITH_RECIPE',
        icon: 'beanconqueror-brew',
        visible: this.recipe.finished === false,
      }),
      popoverAction({
        role: RECIPE_ACTION.DETAIL,
        translationKey: 'DETAIL',
        icon: 'beanconqueror-detail',
      }),
      popoverAction({
        role: RECIPE_ACTION.EDIT,
        translationKey: 'EDIT',
        icon: 'beanconqueror-edit',
      }),
      popoverAction({
        role: RECIPE_ACTION.DUPLICATE,
        translationKey: 'RECIPE_SECTION.DUPLICATE',
        icon: 'beanconqueror-add',
      }),
      popoverAction({
        role: RECIPE_ACTION.FAVOURITE,
        translationKey: 'RECIPE_SECTION.ADD_FAVOURITE',
        icon: 'heart-outline',
        visible: this.recipe.favourite === false,
      }),
      popoverAction({
        role: RECIPE_ACTION.UNFAVOURITE,
        translationKey: 'RECIPE_SECTION.REMOVE_FAVOURITE',
        icon: 'heart',
        visible: this.recipe.favourite === true,
      }),
      popoverAction({
        role: RECIPE_ACTION.ARCHIVE,
        translationKey: 'ARCHIVE',
        icon: 'beanconqueror-finished',
        visible: this.recipe.finished === false,
      }),
      popoverAction({
        role: RECIPE_ACTION.UNARCHIVE,
        translationKey: 'UNARCHIVE',
        icon: 'beanconqueror-finished',
        visible: this.recipe.finished === true,
      }),
      popoverAction({
        role: RECIPE_ACTION.SHOW_BREWS,
        translationKey: 'POPOVER_SHOW_BREWS',
        icon: 'beanconqueror-brew',
        visible: this.getUsedTimes() > 0,
      }),
      popoverAction({
        role: RECIPE_ACTION.DELETE,
        translationKey: 'DELETE',
        icon: 'beanconqueror-delete',
      }),
    ];
  }

  private async internalAction(action: RECIPE_ACTION) {
    switch (action) {
      case RECIPE_ACTION.BREW:
        await this.uiBrewHelper.addBrewWithRecipe(this.recipe);
        break;
      case RECIPE_ACTION.DETAIL:
        await this.uiRecipeHelper.detailRecipe(this.recipe);
        break;
      case RECIPE_ACTION.EDIT:
        await this.uiRecipeHelper.editRecipe(this.recipe);
        break;
      case RECIPE_ACTION.DUPLICATE:
        await this.uiRecipeHelper.duplicateRecipe(this.recipe);
        break;
      case RECIPE_ACTION.FAVOURITE:
      case RECIPE_ACTION.UNFAVOURITE:
        this.recipe.favourite = action === RECIPE_ACTION.FAVOURITE;
        await this.uiRecipeStorage.update(this.recipe);
        break;
      case RECIPE_ACTION.ARCHIVE:
      case RECIPE_ACTION.UNARCHIVE:
        await this.toggleArchive(action === RECIPE_ACTION.ARCHIVE);
        break;
      case RECIPE_ACTION.SHOW_BREWS:
        await this.uiBrewHelper.showAssociatedBrews(
          this.recipe.config.uuid,
          'recipe',
        );
        break;
      case RECIPE_ACTION.DELETE:
        await this.delete();
        break;
      default:
        break;
    }
  }

  private async toggleArchive(archive: boolean) {
    this.uiAnalytics.trackEvent(
      RECIPE_TRACKING.TITLE,
      RECIPE_TRACKING.ACTIONS.ARCHIVE,
    );
    this.recipe.finished = archive;
    await this.uiRecipeStorage.update(this.recipe);
    void this.uiToast.showInfoToast(
      archive
        ? 'RECIPE_SECTION.TOAST_ARCHIVED'
        : 'RECIPE_SECTION.TOAST_RESTORED',
    );
  }

  private async delete(): Promise<void> {
    const choice = await this.uiAlert.showConfirm(
      'RECIPE_SECTION.DELETE_QUESTION',
      'SURE_QUESTION',
      true,
    );
    if (choice !== 'YES') {
      return;
    }
    await this.uiAlert.withLoadingSpinner(async () => {
      this.uiAnalytics.trackEvent(
        RECIPE_TRACKING.TITLE,
        RECIPE_TRACKING.ACTIONS.DELETE,
      );
      await this.uiRecipeHelper.deleteRecipe(this.recipe);
      void this.uiToast.showInfoToast('RECIPE_SECTION.TOAST_DELETED');
    });
  }

  public getUsedTimes(): number {
    return this.uiRecipeHelper.getAllBrewsForThisRecipe(this.recipe.config.uuid)
      .length;
  }

  public getPreparationName(): string {
    return this.recipe.getPreparation()?.name ?? '';
  }

  public getBeanName(): string {
    return this.recipe.getBean()?.name ?? '';
  }

  public getYield(): string {
    return this.uiRecipeHelper.formatYield(this.recipe);
  }

  public getBrewTime(): string {
    return this.uiRecipeHelper.formatSeconds(this.recipe.brew_time);
  }
}

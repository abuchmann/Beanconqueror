import { Component, inject, Input, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  IonButton,
  IonCard,
  IonCheckbox,
  IonCol,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonNote,
  IonRow,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeCircleOutline } from 'ionicons/icons';

import { TranslatePipe } from '@ngx-translate/core';

import { Mill } from '../../../../classes/mill/mill';
import { Preparation } from '../../../../classes/preparation/preparation';
import { Recipe } from '../../../../classes/recipe/recipe';
import { Settings } from '../../../../classes/settings/settings';
import { HeaderDismissButtonComponent } from '../../../../components/header/header-dismiss-button.component';
import { HeaderComponent } from '../../../../components/header/header.component';
import { TimerComponent } from '../../../../components/timer/timer.component';
import RECIPE_TRACKING from '../../../../data/tracking/recipeTracking';
import { BeanOverlayDirective } from '../../../../directive/bean-overlay.directive';
import { MillOverlayDirective } from '../../../../directive/mill-overlay.directive';
import { PreparationOverlayDirective } from '../../../../directive/preparation-overlay.directive';
import { PreparationToolOverlayDirective } from '../../../../directive/preparation-tool-overlay.directive';
import { PreventCharacterDirective } from '../../../../directive/prevent-character.directive';
import { RemoveEmptyNumberDirective } from '../../../../directive/remove-empty-number.directive';
import { WaterOverlayDirective } from '../../../../directive/water-overlay.directive';
import { BREW_QUANTITY_TYPES_ENUM } from '../../../../enums/brews/brewQuantityTypes';
import { PREPARATION_STYLE_TYPE } from '../../../../enums/preparations/preparationStyleTypes';
import { IBrewParameter } from '../../../../interfaces/parameter/iBrewParameter';
import { KeysPipe } from '../../../../pipes/keys';
import { UIAnalytics } from '../../../../services/uiAnalytics';
import { UIHelper } from '../../../../services/uiHelper';
import { UIRecipeStorage } from '../../../../services/uiRecipeStorage';
import { UISettingsStorage } from '../../../../services/uiSettingsStorage';
import { UIToast } from '../../../../services/uiToast';

type RecipeTimeField =
  | 'mill_timer'
  | 'brew_temperature_time'
  | 'brew_time'
  | 'coffee_blooming_time'
  | 'coffee_first_drip_time';

/**
 * Add and edit form for recipes.
 * Add mode is used for new recipes, duplicates and "save brew as recipe"
 * (the latter two pass an unsaved, prefilled recipe).
 */
@Component({
  selector: 'app-recipe-edit',
  templateUrl: './recipe-edit.component.html',
  styleUrls: ['./recipe-edit.component.scss'],
  imports: [
    FormsModule,
    TranslatePipe,
    KeysPipe,
    HeaderComponent,
    HeaderDismissButtonComponent,
    TimerComponent,
    PreparationOverlayDirective,
    PreparationToolOverlayDirective,
    BeanOverlayDirective,
    MillOverlayDirective,
    WaterOverlayDirective,
    PreventCharacterDirective,
    RemoveEmptyNumberDirective,
    IonHeader,
    IonContent,
    IonCard,
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonCheckbox,
    IonButton,
    IonIcon,
    IonNote,
    IonFooter,
    IonRow,
    IonCol,
  ],
})
export class RecipeEditComponent {
  private readonly modalController = inject(ModalController);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);
  private readonly uiSettingsStorage = inject(UISettingsStorage);
  private readonly uiHelper = inject(UIHelper);
  private readonly uiToast = inject(UIToast);
  private readonly uiAnalytics = inject(UIAnalytics);

  public static readonly COMPONENT_ID = 'recipe-edit';

  @Input() public recipe: Recipe;
  @Input() public isEdit = false;

  public data: Recipe = new Recipe();
  public settings: Settings;
  public choosenPreparation: Preparation;
  public choosenMill: Mill;

  public readonly brewQuantityTypeEnums = BREW_QUANTITY_TYPES_ENUM;
  public readonly PREPARATION_STYLE_TYPE = PREPARATION_STYLE_TYPE;

  @ViewChild('millTimer') set millTimer(timer: TimerComponent) {
    this.initTimer(timer, 'mill_timer');
  }
  @ViewChild('temperatureTimer') set temperatureTimer(timer: TimerComponent) {
    this.initTimer(timer, 'brew_temperature_time');
  }
  @ViewChild('brewTimer') set brewTimer(timer: TimerComponent) {
    this.initTimer(timer, 'brew_time');
  }
  @ViewChild('bloomingTimer') set bloomingTimer(timer: TimerComponent) {
    this.initTimer(timer, 'coffee_blooming_time');
  }
  @ViewChild('firstDripTimer') set firstDripTimer(timer: TimerComponent) {
    this.initTimer(timer, 'coffee_first_drip_time');
  }

  constructor() {
    addIcons({ closeCircleOutline });
    this.settings = this.uiSettingsStorage.getSettings();
  }

  public ionViewWillEnter(): void {
    this.uiAnalytics.trackEvent(
      RECIPE_TRACKING.TITLE,
      this.isEdit ? RECIPE_TRACKING.ACTIONS.EDIT : RECIPE_TRACKING.ACTIONS.ADD,
    );
    if (this.recipe) {
      const copy = new Recipe();
      copy.initializeByObject(this.uiHelper.cloneData(this.recipe));
      this.data = copy;
    }
    this.preparationChanged();
    this.millChanged();
  }

  public get title(): string {
    return this.isEdit
      ? 'RECIPE_SECTION.EDIT_RECIPE'
      : 'RECIPE_SECTION.ADD_RECIPE';
  }

  public isValid(): boolean {
    return (
      this.data.name.trim() !== '' && this.data.method_of_preparation !== ''
    );
  }

  public preparationChanged(): void {
    this.choosenPreparation = this.data.getPreparation();
    // Tools belong to a preparation; drop the ones that don't fit anymore.
    const toolIds = new Set(
      (this.choosenPreparation?.tools ?? []).map((t) => t.config.uuid),
    );
    this.data.method_of_preparation_tools =
      this.data.method_of_preparation_tools.filter((id) => toolIds.has(id));
  }

  public millChanged(): void {
    this.choosenMill = this.data.getMill();
  }

  public clear(field: 'bean' | 'mill' | 'water', event: Event): void {
    event.stopPropagation();
    this.data[field] = '';
    if (field === 'mill') {
      this.millChanged();
    }
  }

  public isEspresso(): boolean {
    return (
      this.choosenPreparation?.style_type === PREPARATION_STYLE_TYPE.ESPRESSO
    );
  }

  public hasTools(): boolean {
    return (this.choosenPreparation?.tools ?? []).some((t) => !t.archived);
  }

  /**
   * Same visibility rules as the brew form: the preparation's custom
   * parameters win over the global settings. Without a preparation
   * every parameter is shown.
   */
  public isVisible(field: keyof IBrewParameter): boolean {
    const prep = this.choosenPreparation;
    if (!prep) {
      return true;
    }
    return prep.use_custom_parameters
      ? prep.manage_parameters[field]
      : this.settings.manage_parameters[field];
  }

  public isMillSpeedVisible(): boolean {
    return (
      this.isVisible('mill_speed') &&
      this.choosenMill?.has_adjustable_speed !== false
    );
  }

  public isMillTimerVisible(): boolean {
    return (
      this.isVisible('mill_timer') && this.choosenMill?.has_timer !== false
    );
  }

  public isFirstDripVisible(): boolean {
    const prep = this.choosenPreparation;
    if (prep?.use_custom_parameters) {
      return prep.manage_parameters.coffee_first_drip_time;
    }
    return this.isVisible('coffee_first_drip_time') && this.isEspresso();
  }

  public timeChanged(timer: TimerComponent, field: RecipeTimeField): void {
    this.data[field] = timer.getSeconds();
    this.data[`${field}_milliseconds`] = timer.getMilliseconds() ?? 0;
  }

  private initTimer(timer: TimerComponent, field: RecipeTimeField): void {
    if (!timer) {
      return;
    }
    // Defer, so the timer has finished its own initialization.
    void Promise.resolve().then(() => {
      timer.setTime(
        this.data[field] || 0,
        this.data[`${field}_milliseconds`] || 0,
      );
    });
  }

  public async save(): Promise<void> {
    if (!this.isValid()) {
      return;
    }
    this.data.name = this.data.name.trim();
    if (this.isEdit) {
      await this.uiRecipeStorage.update(this.data);
      void this.uiToast.showInfoToast('RECIPE_SECTION.TOAST_EDITED');
      this.uiAnalytics.trackEvent(
        RECIPE_TRACKING.TITLE,
        RECIPE_TRACKING.ACTIONS.EDIT_FINISH,
      );
    } else {
      await this.uiRecipeStorage.add(this.data);
      void this.uiToast.showInfoToast('RECIPE_SECTION.TOAST_ADDED');
      this.uiAnalytics.trackEvent(
        RECIPE_TRACKING.TITLE,
        RECIPE_TRACKING.ACTIONS.ADD_FINISH,
      );
    }
    this.dismiss();
  }

  public dismiss(): void {
    void this.modalController.dismiss(
      { dismissed: true },
      undefined,
      RecipeEditComponent.COMPONENT_ID,
    );
  }
}

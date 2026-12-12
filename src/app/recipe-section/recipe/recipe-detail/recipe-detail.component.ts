import { Component, inject, Input } from '@angular/core';

import {
  IonButton,
  IonCard,
  IonCol,
  IonContent,
  IonFooter,
  IonHeader,
  IonItem,
  IonLabel,
  IonRow,
  ModalController,
} from '@ionic/angular/standalone';

import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import moment from 'moment';

import { Recipe } from '../../../../classes/recipe/recipe';
import { HeaderDismissButtonComponent } from '../../../../components/header/header-dismiss-button.component';
import { HeaderComponent } from '../../../../components/header/header.component';
import RECIPE_TRACKING from '../../../../data/tracking/recipeTracking';
import { UIAnalytics } from '../../../../services/uiAnalytics';
import { UIBrewHelper } from '../../../../services/uiBrewHelper';
import { UIRecipeHelper } from '../../../../services/uiRecipeHelper';
import { UIRecipeStorage } from '../../../../services/uiRecipeStorage';

interface DetailRow {
  label: string;
  value: string;
}

@Component({
  selector: 'app-recipe-detail',
  templateUrl: './recipe-detail.component.html',
  styleUrls: ['./recipe-detail.component.scss'],
  imports: [
    TranslatePipe,
    HeaderComponent,
    HeaderDismissButtonComponent,
    IonHeader,
    IonContent,
    IonCard,
    IonItem,
    IonLabel,
    IonFooter,
    IonRow,
    IonCol,
    IonButton,
  ],
})
export class RecipeDetailComponent {
  private readonly modalController = inject(ModalController);
  private readonly uiAnalytics = inject(UIAnalytics);
  private readonly uiRecipeHelper = inject(UIRecipeHelper);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);
  private readonly uiBrewHelper = inject(UIBrewHelper);
  private readonly translate = inject(TranslateService);

  public static readonly COMPONENT_ID = 'recipe-detail';

  @Input() public recipe: Recipe;

  public data: Recipe = new Recipe();
  public rows: DetailRow[] = [];
  public usedTimes = 0;
  public averageRating = '-';
  public lastUsed = '-';

  public ionViewWillEnter(): void {
    this.uiAnalytics.trackEvent(
      RECIPE_TRACKING.TITLE,
      RECIPE_TRACKING.ACTIONS.DETAIL,
    );
    this.load();
  }

  private load(): void {
    // Reload from storage, the recipe could have been edited meanwhile.
    this.data =
      this.uiRecipeStorage.getEntryByUUID(this.recipe.config.uuid) ??
      this.recipe;
    this.rows = this.buildRows();
    this.buildStatistics();
  }

  private buildRows(): DetailRow[] {
    const r = this.data;
    const t = (key: string): string => this.translate.instant(key) as string;
    const time = (s: number) => this.uiRecipeHelper.formatSeconds(s);
    const tools = (r.getPreparation()?.tools ?? [])
      .filter((tool) =>
        r.method_of_preparation_tools.includes(tool.config.uuid),
      )
      .map((tool) => tool.name)
      .join(', ');
    const quantity = (value: number, type: string) =>
      value ? `${value} ${type ? type.toLowerCase() : ''}`.trim() : '';

    const rows: [string, string | number][] = [
      ['BREW_DATA_PREPARATION_METHOD', r.getPreparation()?.name],
      [
        'BREW_DATA_BEAN_TYPE',
        r.isGeneric() ? t('RECIPE_SECTION.GENERIC') : r.getBean()?.name,
      ],
      ['BREW_DATA_MILL', r.getMill()?.name],
      ['BREW_DATA_GRIND_SIZE', r.grind_size],
      ['BREW_DATA_GRIND_WEIGHT', r.grind_weight],
      ['BREW_DATA_MILL_SPEED', r.mill_speed],
      ['BREW_DATA_MILL_TIMER', r.mill_timer ? time(r.mill_timer) : ''],
      ['BREW_DATA_PRESSURE_PROFILE', r.pressure_profile],
      ['BREW_DATA_BREW_TEMPERATURE', r.brew_temperature],
      ['BREW_DATA_PREPARATION_METHOD_TOOL', tools],
      ['BREW_DATA_WATER', r.getWater()?.name],
      ['BREW_DATA_BEAN_WEIGHT_IN', r.bean_weight_in],
      [
        'BREW_DATA_VESSEL_NAME',
        r.vessel_name
          ? `${r.vessel_name}${r.vessel_weight ? ` (${r.vessel_weight} g)` : ''}`
          : '',
      ],
      [
        'BREW_DATA_TEMPERATURE_TIME',
        r.brew_temperature_time ? time(r.brew_temperature_time) : '',
      ],
      ['BREW_DATA_TIME', r.brew_time ? time(r.brew_time) : ''],
      [
        'BREW_DATA_COFFEE_BLOOMING_TIME',
        r.coffee_blooming_time ? time(r.coffee_blooming_time) : '',
      ],
      [
        'BREW_DATA_COFFEE_FIRST_DRIP_TIME',
        r.coffee_first_drip_time ? time(r.coffee_first_drip_time) : '',
      ],
      [
        'BREW_DATA_BREW_QUANTITY',
        quantity(r.brew_quantity, r.brew_quantity_type),
      ],
      [
        'BREW_DATA_BREW_BEVERAGE_QUANTITY',
        quantity(r.brew_beverage_quantity, r.brew_beverage_quantity_type),
      ],
      ['BREW_INFORMATION_BREW_RATIO', r.getBrewRatio()],
      ['BREW_DATA_COFFEE_TYPE', r.coffee_type],
      ['BREW_DATA_COFFEE_CONCENTRATION', r.coffee_concentration],
    ];

    return rows
      .filter(([, value]) => value !== undefined && value !== null)
      .filter(([, value]) => value !== '' && value !== 0 && value !== '1 / ?')
      .map(([label, value]) => ({ label, value: String(value) }));
  }

  private buildStatistics(): void {
    const brews = this.uiRecipeHelper.getAllBrewsForThisRecipe(
      this.data.config.uuid,
    );
    this.usedTimes = brews.length;
    const rated = brews.filter((b) => b.rating > 0);
    this.averageRating =
      rated.length > 0
        ? (rated.reduce((sum, b) => sum + b.rating, 0) / rated.length).toFixed(
            1,
          )
        : '-';
    const lastTimestamp = Math.max(
      0,
      ...brews.map((b) => b.config.unix_timestamp),
    );
    this.lastUsed =
      lastTimestamp > 0 ? moment.unix(lastTimestamp).format('L') : '-';
  }

  public async edit(): Promise<void> {
    await this.uiRecipeHelper.editRecipe(this.data);
    this.load();
  }

  public async brew(): Promise<void> {
    const recipe = this.data;
    this.dismiss();
    await this.uiBrewHelper.addBrewWithRecipe(recipe);
  }

  public async showBrews(): Promise<void> {
    await this.uiBrewHelper.showAssociatedBrews(
      this.data.config.uuid,
      'recipe',
    );
  }

  public dismiss(): void {
    void this.modalController.dismiss(
      { dismissed: true },
      undefined,
      RecipeDetailComponent.COMPONENT_ID,
    );
  }
}
